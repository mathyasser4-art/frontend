import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { findFreeRoom, joinGameRoom } from '../../../realtime/gameRoom';

/**
 * A race of several players in one room.
 *
 * The host keeps the list of racers and starts the race; every racer reports
 * his own progress. A message is only sent when something of one's own changed,
 * never as an answer to the progress of somebody else.
 *
 *   racer → join { id, name, color }, leave { id }
 *   host  → roster { racers, info }, start { … }, close
 *   all   → progress { id, distance, score, isBoosting, finishedMs }
 */

const COLORS = ['#3b82f6', '#f43f5e', '#8b5cf6', '#10b981', '#fbbf24', '#06b6d4', '#ec4899'];
const HOST_ANSWERS_WITHIN_MS = 5000;
/** One message may be 64 kB. Pictures inside a question can be big. */
const MAX_QUESTIONS_LENGTH = 48 * 1024;

const NO_ROOM = { role: null, code: '', status: 'idle', racers: [], info: {} };

const newRacer = ({ id, name, color, isSpectator = false }, place) => ({
  id: String(id),
  name: String(name || 'Racer').slice(0, 60),
  color: color || COLORS[place % COLORS.length],
  isSpectator,
  isInRace: false, // who joins during a race takes part in the next one
  distance: 0,
  score: 0,
  isBoosting: false,
  finishedMs: null,
});

const atTheStart = (racer) => ({
  ...racer,
  isInRace: true,
  distance: 0,
  score: 0,
  isBoosting: false,
  finishedMs: null,
});

/** The host's list, but with the newest progress that arrived here directly. */
export const mergeRoster = (known, roster) =>
  roster.map((racer) => {
    const here = known.find((item) => item.id === racer.id);
    if (!here || here.distance <= racer.distance) return racer;
    const { distance, score, isBoosting, finishedMs } = here;
    return { ...racer, distance, score, isBoosting, finishedMs };
  });

/** Finished racers by time, then the others by the way they made. */
export const rankRacers = (racers) =>
  racers
    .filter((racer) => racer.isInRace && !racer.isSpectator)
    .sort((a, b) => {
      if (a.finishedMs !== null && b.finishedMs !== null) return a.finishedMs - b.finishedMs;
      if (a.finishedMs !== null) return -1;
      if (b.finishedMs !== null) return 1;
      return b.distance - a.distance;
    });

/** Only what a race needs from the questions, and only as many as fit into one message. */
export const packQuestions = (questions, count) => {
  const packed = [];
  let length = 0;
  for (const question of (questions || []).slice(0, count)) {
    const { _id, question: text, questionPic, typeOfAnswer, answer } = question;
    const { correctAnswer, wrongAnswer, correctPicAnswer, wrongPicAnswer } = question;
    const item = {
      _id,
      question: text,
      questionPic,
      typeOfAnswer,
      answer,
      correctAnswer,
      wrongAnswer,
      correctPicAnswer,
      wrongPicAnswer,
    };
    length += JSON.stringify(item).length;
    if (length > MAX_QUESTIONS_LENGTH) break;
    packed.push(item);
  }
  return packed;
};

const useRaceRoom = ({ me, onStart }) => {
  const [room, show] = useState(NO_ROOM);
  const roomNow = useRef(NO_ROOM);
  const connection = useRef(null);
  const waitTimer = useRef(null);
  const latest = useRef({ me, onStart });
  latest.current = { me, onStart };

  const change = useCallback((patch) => {
    roomNow.current = { ...roomNow.current, ...patch };
    show(roomNow.current);
  }, []);

  const send = useCallback((event, data = {}) => connection.current?.send(event, data), []);

  const disconnect = useCallback(() => {
    clearTimeout(waitTimer.current);
    connection.current?.leave();
    connection.current = null;
  }, []);

  /** Says goodbye and leaves. The host closes the room for everybody. */
  const leave = useCallback(() => {
    if (!connection.current) return;
    if (roomNow.current.role === 'host') send('close');
    else send('leave', { id: latest.current.me.id });
    disconnect();
    change(NO_ROOM);
  }, [change, disconnect, send]);

  useEffect(() => {
    window.addEventListener('pagehide', leave);
    return () => {
      window.removeEventListener('pagehide', leave);
      leave();
    };
  }, [leave]);

  const updateRacer = useCallback(
    (id, facts) =>
      change({
        racers: roomNow.current.racers.map((racer) =>
          racer.id === id ? { ...racer, ...facts } : racer,
        ),
      }),
    [change],
  );

  const sendRoster = useCallback(() => {
    const { racers, info } = roomNow.current;
    send('roster', { racers, info });
  }, [send]);

  /** What happens in every room, for the host and for the others. */
  const listen = useCallback(
    (code) => {
      connection.current = joinGameRoom(`mathracer-${code}`)
        .on('progress', ({ id, distance, score, isBoosting, finishedMs }) =>
          updateRacer(id, { distance, score, isBoosting, finishedMs }),
        )
        .on('leave', ({ id }) => {
          change({ racers: roomNow.current.racers.filter((racer) => racer.id !== id) });
          if (roomNow.current.role === 'host') sendRoster();
        });
      return connection.current;
    },
    [change, sendRoster, updateRacer],
  );

  /** Opens a room with a free number. `info` is shown to everybody in it. */
  const host = useCallback(
    async ({ info, isSpectator }) => {
      disconnect();
      change({ ...NO_ROOM, role: 'host', status: 'connecting', info });
      const code = await findFreeRoom('mathracer');
      if (roomNow.current.role !== 'host') return; // left while waiting for the number
      change({
        code,
        status: 'open',
        racers: [newRacer({ ...latest.current.me, isSpectator }, 0)],
      });
      listen(code)
        .on('join', (data) => {
          if (!data?.id) return;
          const { racers } = roomNow.current;
          if (!racers.some((racer) => racer.id === data.id)) {
            change({ racers: [...racers, newRacer(data, racers.length)] });
          }
          sendRoster();
        })
        .onOpen(sendRoster);
    },
    [change, disconnect, listen, sendRoster],
  );

  const join = useCallback(
    (code) => {
      disconnect();
      change({ ...NO_ROOM, role: 'guest', code, status: 'connecting' });
      const introduce = () => {
        const { id, name, color } = latest.current.me;
        send('join', { id, name, color });
      };
      waitTimer.current = setTimeout(() => {
        if (roomNow.current.status === 'connecting') change({ status: 'notFound' });
      }, HOST_ANSWERS_WITHIN_MS);

      listen(code)
        .on('roster', ({ racers, info }) => {
          if (!Array.isArray(racers)) return;
          change({ status: 'open', info, racers: mergeRoster(roomNow.current.racers, racers) });
          // The host opened the page again and does not know me yet
          if (!racers.some((racer) => racer.id === latest.current.me.id)) introduce();
        })
        .on('start', (race) => {
          change({ racers: roomNow.current.racers.map(atTheStart) });
          latest.current.onStart(race);
        })
        .on('close', () => {
          disconnect();
          change({ ...NO_ROOM, status: 'closed' });
        })
        .onOpen(introduce);
    },
    [change, disconnect, listen, send],
  );

  /** The host changed the questions, the length, or whether he drives himself. */
  const update = useCallback(
    ({ info, isSpectator }) => {
      if (roomNow.current.role !== 'host') return;
      const myId = latest.current.me.id;
      change({
        info: { ...roomNow.current.info, ...info },
        racers: roomNow.current.racers.map((racer) =>
          racer.id === myId ? { ...racer, isSpectator } : racer,
        ),
      });
      sendRoster();
    },
    [change, sendRoster],
  );

  const start = useCallback(
    (race) => {
      change({ racers: roomNow.current.racers.map(atTheStart) });
      send('start', race);
      latest.current.onStart(race);
    },
    [change, send],
  );

  const report = useCallback(
    (progress) => {
      const { id } = latest.current.me;
      updateRacer(id, progress);
      send('progress', { id, ...progress });
    },
    [send, updateRacer],
  );

  return useMemo(
    () => ({ ...room, host, join, update, start, report, leave }),
    [room, host, join, update, start, report, leave],
  );
};

export default useRaceRoom;
