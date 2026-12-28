/**
 * Order of the players in a competition. The server's modules/competition/ranking.js
 * has the same rules:
 *
 *  1. more correct answers
 *  2. finished earlier (players without a finish time come last)
 *  3. fewer wrong answers
 *  4. more questions answered
 *  5. reached the final score earlier
 *  6. joined the lobby earlier
 *
 * Once a competition is over the ranks from the server are used as they are, so
 * the podium, the table, the certificates and the coins always agree.
 */
const timeOf = (value, fallback) => (value ? new Date(value).getTime() : fallback);
const NEVER = Number.MAX_SAFE_INTEGER;

/** Questions answered so far, whichever of the numbers arrived first. */
export const answeredCount = (player) =>
  Math.max(player?.totalAnswered || 0, player?.answers?.length || 0);

export const comparePlayers = (a, b) => {
  const steps = [
    (b.score || 0) - (a.score || 0),
    timeOf(a.finishedAt, NEVER) - timeOf(b.finishedAt, NEVER),
    (a.wrongAnswers || 0) - (b.wrongAnswers || 0),
    answeredCount(b) - answeredCount(a),
    timeOf(a.scoredAt, NEVER) - timeOf(b.scoredAt, NEVER),
    timeOf(a.joinedAt, 0) - timeOf(b.joinedAt, 0),
  ];
  return steps.find((step) => step !== 0) || 0;
};

const savedRank = (player) =>
  [player?.finalRank, player?.rank].find((rank) => Number.isFinite(rank)) ?? null;

/** The players in order, each with a `displayRank`. */
export const rankPlayers = (players, isOver = false) => {
  const list = (Array.isArray(players) ? players : []).filter(Boolean);
  if (isOver && list.length > 0 && list.every((player) => savedRank(player) !== null)) {
    return [...list]
      .sort((a, b) => savedRank(a) - savedRank(b))
      .map((player) => ({ ...player, displayRank: savedRank(player) }));
  }
  return list
    .map((player, index) => ({ player, index }))
    .sort((x, y) => comparePlayers(x.player, y.player) || x.index - y.index)
    .map(({ player }, index) => ({ ...player, displayRank: index + 1 }));
};

/** Podium, medals and certificates are for players who scored, like the coins. */
export const hasScored = (player) => (player?.score || 0) > 0;

export const podiumOf = (rankedPlayers) => rankedPlayers.filter(hasScored).slice(0, 3);

const CERTIFICATE_PLACES = 10;
export const getsCertificate = (player) =>
  hasScored(player) && player.displayRank <= CERTIFICATE_PLACES;

/** "1:05.320" from the start of the competition to the finish of a player. */
export const formatElapsed = (finishedAt, startedAt) => {
  if (!finishedAt || !startedAt) return '—';
  const ms = new Date(finishedAt) - new Date(startedAt);
  if (!Number.isFinite(ms) || ms < 0) return '—';
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const rest = `${seconds}s ${ms % 1000}ms`;
  return minutes > 0 ? `${minutes}min ${rest}` : rest;
};
