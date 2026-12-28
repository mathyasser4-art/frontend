import { LiveClient } from './liveClient';

/** Stands in for the browser's WebSocket and remembers what was sent. */
class FakeSocket {
  static all = [];

  constructor(url) {
    this.url = url;
    this.readyState = 0;
    this.sent = [];
    FakeSocket.all.push(this);
  }

  send(text) {
    this.sent.push(JSON.parse(text));
  }

  close() {
    this.readyState = 3;
    this.onclose?.();
  }

  open() {
    this.readyState = 1;
    this.onopen();
  }

  answer(message) {
    this.onmessage({ data: JSON.stringify(message) });
  }

  /** Connected and greeted. */
  welcome() {
    this.open();
    this.answer({ t: 'hello', userId: 'u1', now: Date.now() });
  }
}

const lastSocket = () => FakeSocket.all[FakeSocket.all.length - 1];
const kinds = (socket) => socket.sent.map(({ t, ch }) => (ch ? `${t} ${ch}` : t));

let client;
beforeEach(() => {
  jest.useFakeTimers();
  FakeSocket.all = [];
  global.WebSocket = FakeSocket;
  client = new LiveClient({ url: () => 'ws://test/live', token: () => 'my-token' });
});
afterEach(() => {
  client.disconnect();
  jest.useRealTimers();
});

test('says who it is, then follows everything that was asked for', () => {
  const onOpen = jest.fn();
  client.follow('competition-1', { onOpen });
  client.followMe(() => {});
  lastSocket().open();
  expect(lastSocket().sent).toEqual([{ t: 'hello', token: 'my-token' }]);

  lastSocket().answer({ t: 'hello', userId: 'u1' });
  // The own channel needs no asking
  expect(kinds(lastSocket())).toEqual(['hello', 'sub competition-1']);
  lastSocket().answer({ t: 'sub', ch: 'competition-1', ok: true, others: 2 });
  expect(onOpen).toHaveBeenCalledWith({ others: 2 });
});

test('passes news on to the followers of that channel only', () => {
  const first = jest.fn();
  const second = jest.fn();
  client.follow('a', { onEvent: first });
  client.follow('b', { onEvent: second });
  lastSocket().welcome();
  lastSocket().answer({ t: 'ev', ch: 'a', ev: 'started', data: { at: 5 } });
  expect(first).toHaveBeenCalledWith('started', { at: 5 });
  expect(second).not.toHaveBeenCalled();
});

test('one connection serves the whole page and closes when nobody needs it', () => {
  const one = client.follow('a', {});
  const two = client.follow('a', {});
  lastSocket().welcome();
  one.stop();
  expect(kinds(lastSocket())).not.toContain('unsub a');
  two.stop();
  expect(kinds(lastSocket())).toContain('unsub a');
  jest.advanceTimersByTime(16 * 1000);
  expect(lastSocket().readyState).toBe(3);
  expect(FakeSocket.all).toHaveLength(1);
});

test('comes back by itself and follows everything again', () => {
  const onOpen = jest.fn();
  const statuses = [];
  client.onStatus((isReady) => statuses.push(isReady));
  client.follow('a', { onOpen });
  lastSocket().welcome();
  lastSocket().answer({ t: 'sub', ch: 'a', ok: true });
  lastSocket().close();
  jest.advanceTimersByTime(1000);
  expect(FakeSocket.all).toHaveLength(2);
  lastSocket().welcome();
  lastSocket().answer({ t: 'sub', ch: 'a', ok: true });
  expect(onOpen).toHaveBeenCalledTimes(2);
  expect(statuses).toEqual([false, true, false, true]);
});

test('waits longer after every failure, but never more than 15 seconds', () => {
  client.follow('a', {});
  for (let i = 0; i < 12; i++) {
    lastSocket().close();
    jest.advanceTimersByTime(15 * 1000);
  }
  expect(FakeSocket.all).toHaveLength(13);
});

test('replaces a connection that died without telling', () => {
  client.follow('a', {});
  lastSocket().welcome();
  jest.advanceTimersByTime(25 * 1000);
  expect(kinds(lastSocket())).toContain('ping');
  jest.advanceTimersByTime(8 * 1000 + 1000);
  expect(FakeSocket.all).toHaveLength(2);
});

test('asks for a free room, and does not wait for ever', async () => {
  const code = client.requestRoom('tanks');
  lastSocket().welcome();
  expect(kinds(lastSocket())).toContain('room');
  lastSocket().answer({ t: 'room', game: 'tanks', code: '7' });
  await expect(code).resolves.toBe('7');

  const never = client.requestRoom('tanks');
  jest.advanceTimersByTime(4000);
  await expect(never).resolves.toBeNull();
});

test('keeps a message back that the server would not accept', () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  const room = client.follow('a', {});
  lastSocket().welcome();
  expect(room.publish('small', { text: 'hi' })).toBe(true);
  expect(room.publish('big', { text: 'x'.repeat(70 * 1000) })).toBe(false);
  expect(warn).toHaveBeenCalled();
  warn.mockRestore();
});

test('ignores what it does not understand', () => {
  client.follow('a', {});
  lastSocket().welcome();
  expect(() => lastSocket().onmessage({ data: '{broken' })).not.toThrow();
  expect(() => lastSocket().answer({ t: 'something new', ch: 'a' })).not.toThrow();
});
