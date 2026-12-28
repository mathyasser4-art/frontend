import API_BASE_URL from '../config/api.config';
import { getToken } from '../utils/session';

/**
 * The live connection to the server: one per open page, shared by everything
 * on it. News arrives the moment it happens instead of being asked for.
 *
 *   const room = live.follow('competition-123', { onEvent: (event, data) => … });
 *   room.publish('hello', { … });   // only in game rooms
 *   room.stop();
 *
 * It connects when the first part of the page needs it, comes back by itself
 * after a lost connection, and disconnects when nobody needs it any more.
 * While it is down the pages ask the server every few seconds, so everything
 * keeps working on networks that block live connections.
 */

const FIRST_RETRY_MS = 500;
const LAST_RETRY_MS = 15 * 1000;
const PING_MS = 25 * 1000;
const PONG_WAIT_MS = 8 * 1000;
const CLOSE_WHEN_UNUSED_MS = 15 * 1000;
const MY_CHANNEL = 'me';
/** The server closes the connection of who sends more than 64 kB at once. */
const MAX_MESSAGE_LENGTH = 60 * 1000;

const liveUrl = () => `${API_BASE_URL.replace(/^http/, 'ws')}/live`;

export class LiveClient {
  constructor({ url = liveUrl, token = getToken } = {}) {
    this.url = url;
    this.token = token;
    this.socket = null;
    this.isReady = false;
    this.followers = new Map(); // channel → Set of handlers
    this.statusListeners = new Set();
    this.roomRequests = [];
    this.retries = 0;
    this.timers = {};
    this.handleWake = this.handleWake.bind(this);
  }

  /** Follows a channel. `onOpen` runs on every (re)connection, so nothing is missed. */
  follow(channel, handler) {
    if (!this.followers.has(channel)) this.followers.set(channel, new Set());
    const isFirst = this.followers.get(channel).size === 0;
    this.followers.get(channel).add(handler);
    this.connect();
    if (this.isReady && channel !== MY_CHANNEL) {
      if (isFirst) this.send({ t: 'sub', ch: channel });
      else if (handler.onOpen) handler.onOpen({});
    }
    return {
      publish: (event, data) => this.send({ t: 'pub', ch: channel, ev: event, data }),
      stop: () => this.unfollow(channel, handler),
    };
  }

  /** Messages sent to this user only, on whatever page. */
  followMe(onEvent) {
    return this.follow(MY_CHANNEL, { onEvent });
  }

  unfollow(channel, handler) {
    const handlers = this.followers.get(channel);
    if (!handlers) return;
    handlers.delete(handler);
    if (handlers.size === 0) {
      this.followers.delete(channel);
      if (channel !== MY_CHANNEL) this.send({ t: 'unsub', ch: channel });
    }
    if (this.followers.size === 0) {
      clearTimeout(this.timers.unused);
      this.timers.unused = setTimeout(() => {
        if (this.followers.size === 0) this.disconnect();
      }, CLOSE_WHEN_UNUSED_MS);
    }
  }

  /** A free room number for a game. Resolves to null when there is no connection. */
  requestRoom(game, timeoutMs = 4000) {
    this.connect();
    return new Promise((resolve) => {
      const request = { game, resolve, isSent: false };
      this.roomRequests.push(request);
      this.sendRoomRequests();
      setTimeout(() => {
        this.roomRequests = this.roomRequests.filter((item) => item !== request);
        resolve(null);
      }, timeoutMs);
    });
  }

  sendRoomRequests() {
    if (!this.isReady) return;
    this.roomRequests
      .filter((request) => !request.isSent)
      .forEach((request) => {
        request.isSent = true;
        this.send({ t: 'room', game: request.game });
      });
  }

  /** Calls back with true or false now and on every change. */
  onStatus(listener) {
    this.statusListeners.add(listener);
    listener(this.isReady);
    return () => this.statusListeners.delete(listener);
  }

  setReady(isReady) {
    if (this.isReady === isReady) return;
    this.isReady = isReady;
    this.statusListeners.forEach((listener) => listener(isReady));
  }

  connect() {
    clearTimeout(this.timers.unused);
    if (this.socket || typeof WebSocket === 'undefined') return;
    clearTimeout(this.timers.retry);
    window.addEventListener('online', this.handleWake);
    document.addEventListener('visibilitychange', this.handleWake);

    let socket;
    try {
      socket = new WebSocket(this.url());
    } catch (error) {
      this.retryLater();
      return;
    }
    this.socket = socket;
    socket.onopen = () => this.send({ t: 'hello', token: this.token() || undefined });
    socket.onmessage = ({ data }) => {
      if (socket === this.socket) this.receive(data);
    };
    socket.onclose = () => {
      if (socket === this.socket) this.lost();
    };
  }

  disconnect() {
    window.removeEventListener('online', this.handleWake);
    document.removeEventListener('visibilitychange', this.handleWake);
    Object.values(this.timers).forEach(clearTimeout);
    const { socket } = this;
    this.socket = null;
    this.retries = 0;
    this.setReady(false);
    if (socket) socket.close();
  }

  lost() {
    clearTimeout(this.timers.ping);
    clearTimeout(this.timers.pong);
    this.socket = null;
    this.setReady(false);
    this.roomRequests.forEach((request) => {
      request.isSent = false;
    });
    if (this.followers.size > 0 || this.roomRequests.length > 0) this.retryLater();
  }

  retryLater() {
    const longest = Math.min(LAST_RETRY_MS, FIRST_RETRY_MS * 2 ** this.retries);
    this.retries += 1;
    // A little chance in it: a whole school must not come back in the same instant
    const wait = longest / 2 + Math.random() * (longest / 2);
    clearTimeout(this.timers.retry);
    this.timers.retry = setTimeout(() => this.connect(), wait);
  }

  /** The phone was unlocked or is back online: don't wait, find out now. */
  handleWake() {
    if (document.visibilityState === 'hidden') return;
    if (this.socket) {
      this.ping();
    } else {
      this.retries = 0;
      this.connect();
    }
  }

  ping() {
    clearTimeout(this.timers.ping);
    if (!this.isReady) return;
    this.send({ t: 'ping' });
    clearTimeout(this.timers.pong);
    // No answer: the connection is dead although the browser does not know it yet
    this.timers.pong = setTimeout(() => {
      const { socket } = this;
      if (!socket) return;
      this.lost();
      socket.close();
    }, PONG_WAIT_MS);
  }

  schedulePing() {
    clearTimeout(this.timers.ping);
    this.timers.ping = setTimeout(() => this.ping(), PING_MS);
  }

  send(message) {
    if (!this.socket || this.socket.readyState !== 1) return false;
    const text = JSON.stringify(message);
    if (text.length > MAX_MESSAGE_LENGTH) {
      console.warn(`Not sent, the message is too big: ${message.ev || message.t}`);
      return false;
    }
    this.socket.send(text);
    return true;
  }

  receive(text) {
    let message;
    try {
      message = JSON.parse(text);
    } catch (error) {
      return;
    }
    clearTimeout(this.timers.pong);
    this.schedulePing();
    const handlers = [...(this.followers.get(message.ch) || [])];

    switch (message.t) {
      case 'hello':
        this.retries = 0;
        this.setReady(true);
        [...this.followers.keys()]
          .filter((channel) => channel !== MY_CHANNEL)
          .forEach((channel) => this.send({ t: 'sub', ch: channel }));
        this.sendRoomRequests();
        break;
      case 'sub':
        handlers.forEach((handler) => {
          if (message.ok) handler.onOpen?.({ others: message.others });
          else handler.onRefused?.();
        });
        break;
      case 'room': {
        const request = this.roomRequests.find((item) => item.game === message.game);
        this.roomRequests = this.roomRequests.filter((item) => item !== request);
        request?.resolve(message.code);
        break;
      }
      case 'ev':
        handlers.forEach((handler) => handler.onEvent?.(message.ev, message.data));
        break;
      default:
    }
  }
}

const live = new LiveClient();
export default live;
