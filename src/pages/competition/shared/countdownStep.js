const GO_MS = 600;

/** 3, 2, 1 and, for the last moment before the start, 0 ("Go!"). */
export const countdownStep = (msLeft) =>
  msLeft <= GO_MS ? 0 : Math.max(1, Math.ceil((msLeft - GO_MS) / 1000));
