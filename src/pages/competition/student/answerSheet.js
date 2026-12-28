import { safeLocalStorage } from '../../../utils/safeStorage';

const RETRY_MS = [700, 1500, 3000, 5000];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * A player's answers on their way to the server.
 *
 * Every answer is kept here at once and sent in the background, one request at
 * a time and always with everything answered so far. When the connection fails
 * it tries again until it works. A copy stays in the browser, so not even a
 * refresh without internet loses an answer.
 *
 * @param {object} options
 * @param {(sheet: object) => Promise<object>} options.send     delivers to the server
 * @param {string} options.storageKey                          where the copy is kept
 * @param {() => number} options.now                           server time in ms
 * @param {(state: 'saving'|'saved'|'retrying') => void} options.onState
 * @param {(finishedAt: string) => void} options.onHandedIn
 * @param {(code: string) => void} options.onRefused           the server takes no more answers
 */
export const createAnswerSheet = ({
  send,
  storageKey,
  now,
  onState = () => {},
  onHandedIn = () => {},
  onRefused = () => {},
}) => {
  let answers = {};
  let lastAnswerAt = null;
  let version = 0;
  let savedVersion = 0;
  let handIn = null;
  let isDelivering = false;
  let isClosed = false;

  const keepCopy = () =>
    safeLocalStorage.setItem(storageKey, JSON.stringify({ answers, lastAnswerAt }));
  const dropCopy = () => safeLocalStorage.removeItem(storageKey);

  const close = () => {
    isClosed = true;
  };

  const deliverOnce = async () => {
    const sentVersion = version;
    const isLast = handIn;
    const reply = await send({
      answers: Object.entries(answers).map(([question, studentAnswer]) => ({
        question,
        studentAnswer,
      })),
      finished: Boolean(isLast),
      ...(isLast && { finishedAt: new Date(isLast.finishedAt).toISOString() }),
    });
    if (isClosed) return 'stop';

    if (reply?.message === 'success') {
      savedVersion = sentVersion;
      if (isLast || reply.alreadyFinished) {
        close();
        dropCopy();
        onHandedIn(reply.finishedAt);
        return 'stop';
      }
      return 'ok';
    }
    // The clock of this device was a moment ahead
    if (reply?.code === 'NOT_STARTED') return 'retry';
    if (!reply || reply.error) return 'retry';
    close();
    onRefused(reply.code || 'REFUSED');
    return 'stop';
  };

  const isWorkLeft = () => !isClosed && (savedVersion < version || Boolean(handIn));

  const deliver = async () => {
    if (isDelivering) return;
    isDelivering = true;
    let failures = 0;
    while (isWorkLeft()) {
      onState(failures ? 'retrying' : 'saving');
      const outcome = await deliverOnce();
      if (outcome === 'stop') break;
      if (outcome === 'retry') {
        onState('retrying');
        await wait(RETRY_MS[Math.min(failures, RETRY_MS.length - 1)]);
        failures += 1;
      } else {
        failures = 0;
      }
    }
    isDelivering = false;
    if (!isClosed) onState('saved');
  };

  return {
    get answers() {
      return answers;
    },
    get isOpen() {
      return !isClosed && !handIn;
    },

    /** Puts back what the server has, plus anything this browser could not send yet. */
    restore(serverAnswers = []) {
      const saved = Object.fromEntries(
        serverAnswers.map((answer) => [String(answer.question), String(answer.studentAnswer)]),
      );
      let copy = {};
      try {
        copy = JSON.parse(safeLocalStorage.getItem(storageKey)) || {};
      } catch (error) {
        // An unreadable copy is as good as none
      }
      answers = { ...saved, ...copy.answers };
      lastAnswerAt = copy.lastAnswerAt || null;
      if (Object.keys(answers).some((question) => answers[question] !== saved[question])) {
        version += 1;
        deliver();
      }
      return answers;
    },

    answer(question, text) {
      const value = String(text ?? '').trim();
      if (isClosed || handIn || !value || answers[question] === value) return answers;
      answers = { ...answers, [question]: value };
      lastAnswerAt = now();
      version += 1;
      keepCopy();
      deliver();
      return answers;
    },

    /** The last delivery. Without a time, the moment of the last answer counts. */
    handIn(finishedAt) {
      if (isClosed || handIn) return;
      handIn = { finishedAt: finishedAt || lastAnswerAt || now() };
      deliver();
    },

    close,
  };
};
