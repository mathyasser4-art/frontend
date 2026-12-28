/**
 * Tells the time of the server. Clocks of tablets in schools are often minutes
 * wrong, and everybody in a competition must see the same countdown.
 */
const SUSPICIOUS_JUMP_MS = 5000;

export const createServerClock = (deviceNow = () => Date.now()) => {
  let offset = 0;
  let bestDelay = Number.POSITIVE_INFINITY;

  return {
    now: () => deviceNow() + offset,

    /**
     * Learns from an answer of the server. The one that travelled fastest is the
     * most exact, unless the clock of the device was changed in the meantime.
     */
    learn(serverNow, sentAt, receivedAt = deviceNow()) {
      const serverMs = new Date(serverNow).getTime();
      if (!Number.isFinite(serverMs)) return;
      const delay = Math.max(0, receivedAt - sentAt);
      const measured = serverMs - (sentAt + receivedAt) / 2;
      if (delay <= bestDelay || Math.abs(measured - offset) > SUSPICIOUS_JUMP_MS) {
        bestDelay = delay;
        offset = measured;
      }
    },
  };
};

/** "04:09" */
export const formatClock = (seconds) => {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const two = (value) => String(value).padStart(2, '0');
  return `${two(Math.floor(total / 60))}:${two(total % 60)}`;
};

/** Seconds as minutes with at most one digit behind the point: 90 is 1.5. */
export const toMinutes = (seconds) => Math.round(seconds / 6) / 10;
