import live from './liveClient';

/**
 * A room where players of a game talk to each other. Messages go to everybody
 * else in the room, never back to the sender.
 *
 *   const room = joinGameRoom('mathracer-7');
 *   room.on('player-progress', (data) => …);
 *   room.onOpen(({ others }) => …);
 *   room.send('player-progress', { … });
 *   room.leave();
 */
export const joinGameRoom = (name) => {
  const listeners = new Map();
  let openListener = null;
  let isOpen = false;

  const connection = live.follow(name, {
    onEvent: (event, data) => (listeners.get(event) || []).forEach((listener) => listener(data)),
    onOpen: (info) => {
      isOpen = true;
      openListener?.(info);
    },
  });

  return {
    on(event, listener) {
      listeners.set(event, [...(listeners.get(event) || []), listener]);
      return this;
    },
    /** Runs when the room is reached, and again after a lost connection. */
    onOpen(listener) {
      openListener = listener;
      if (isOpen) listener({});
      return this;
    },
    send: connection.publish,
    leave() {
      listeners.clear();
      openListener = null;
      connection.stop();
    },
  };
};

/** A room number nobody uses. One digit when possible, so children can type it. */
export const findFreeRoom = async (game) =>
  (await live.requestRoom(game)) || String(Math.floor(10 + Math.random() * 90));
