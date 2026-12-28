import { useCallback, useEffect, useRef, useState } from 'react';
import {
  addCompetitionTime,
  finishCompetition,
  getCompetitionDetails,
  removeParticipant,
  startCompetition,
  summonStudents,
} from '../../../api/competition/competition.api';
import { useLive, useLiveStatus } from '../../../realtime/useLive';
import { createServerClock } from '../../../utils/serverClock';
import soundEffects from '../../../utils/soundEffects';
import { countdownStep } from '../shared/countdownStep';

const POLL_MS = { live: 15 * 1000, alone: 4 * 1000 };
const TICK_MS = 200;

const idOf = (player) => String(player.student?._id ?? player._id);

/** Live scores that arrived after the server was asked are newer than its answer. */
export const mergePlayers = (current, fromServer, askedAt) =>
  fromServer.map((player) => {
    const known = current.find((item) => idOf(item) === idOf(player));
    if (!known?.liveAt || known.liveAt <= askedAt) return player;
    const { score, totalAnswered, wrongAnswers, scoredAt, finishedAt, liveAt } = known;
    return {
      ...player,
      score,
      totalAnswered,
      wrongAnswers,
      scoredAt,
      finishedAt: finishedAt || player.finishedAt,
      liveAt,
    };
  });

/** One player with new facts; added when still unknown. */
export const updatePlayer = (players, studentId, facts) => {
  const isKnown = players.some((player) => idOf(player) === String(studentId));
  if (!isKnown && !facts.student) return players;
  if (!isKnown) {
    return [...players, { score: 0, totalAnswered: 0, wrongAnswers: 0, answers: [], ...facts }];
  }
  return players.map((player) =>
    idOf(player) === String(studentId)
      ? { ...player, ...facts, student: { ...facts.student, ...player.student } }
      : player,
  );
};

/**
 * Everything that happens on the host's page, without the looks.
 *
 * phase: loading → lobby → countdown → running → finished, or problem / cancelled
 */
const useHostBattle = (competitionId) => {
  const [phase, showPhase] = useState('loading');
  const [problem, setProblem] = useState(null);
  const [competition, setCompetition] = useState(null);
  const [players, setPlayers] = useState([]);
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [countdown, setCountdown] = useState(null);
  const isLive = useLiveStatus();

  const phaseRef = useRef('loading');
  const clock = useRef(createServerClock()).current;
  const timing = useRef({ startMs: null, deadlineMs: null }).current;
  const isMounted = useRef(true);
  const actions = useRef({}).current;

  const setPhase = useCallback((next) => {
    phaseRef.current = next;
    showPhase(next);
  }, []);

  actions.applyTiming = ({ startedAt, timer }) => {
    const startMs = new Date(startedAt).getTime();
    if (!startedAt || !Number.isFinite(startMs)) return;
    timing.startMs = startMs;
    timing.deadlineMs = startMs + timer * 1000;
  };

  actions.begin = (start) => {
    actions.applyTiming(start);
    setCompetition((previous) => ({ ...previous, ...start, status: 'active' }));
    if (['loading', 'lobby', 'countdown'].includes(phaseRef.current)) {
      setPhase(clock.now() < timing.startMs ? 'countdown' : 'running');
    }
  };

  actions.load = async () => {
    const askedAt = Date.now();
    const result = await getCompetitionDetails(competitionId);
    if (!isMounted.current || phaseRef.current === 'cancelled') return;
    if (result.message !== 'success') {
      if (result.code === 'NOT_FOUND') setPhase('cancelled');
      else if (phaseRef.current === 'loading') {
        setProblem(result.message);
        setPhase('problem');
      }
      return;
    }
    const details = result.competition;
    clock.learn(details.serverNow, askedAt);
    setPlayers((current) => mergePlayers(current, details.participants, askedAt));
    setCompetition(details);
    if (details.status === 'finished') setPhase('finished');
    else if (details.status === 'lobby') setPhase('lobby');
    else actions.begin(details);
  };

  useEffect(() => {
    isMounted.current = true;
    actions.load();
    return () => {
      isMounted.current = false;
    };
  }, [actions]);

  const isOpen = ['lobby', 'countdown', 'running'].includes(phase);
  useEffect(() => {
    if (!isOpen) return undefined;
    const timer = setInterval(() => actions.load(), isLive ? POLL_MS.live : POLL_MS.alone);
    return () => clearInterval(timer);
  }, [actions, isOpen, isLive]);

  const channel = ['loading', 'problem', 'cancelled'].includes(phase)
    ? null
    : `competition-${competitionId}`;
  useLive(channel, {
    onOpen: () => actions.load(),
    onEvent: (event, data) => {
      if (event === 'start-competition') actions.begin(data);
      if (event === 'time-changed') actions.applyTiming(data);
      if (event === 'competition-finished') actions.load();
      if (event === 'competition-cancelled') setPhase('cancelled');
      if (event === 'student-kicked') {
        setPlayers((list) => list.filter((player) => idOf(player) !== String(data.studentId)));
      }
    },
  });
  useLive(channel && `${channel}-host`, {
    onEvent: (event, data) => {
      const student = { _id: data.studentId, userName: data.userName };
      if (event === 'student-joined') {
        soundEffects.playClick();
        setPlayers((list) => updatePlayer(list, data.studentId, { student }));
      }
      if (event === 'presence') {
        setPlayers((list) => updatePlayer(list, data.studentId, { online: data.online }));
      }
      if (event === 'score-updated') {
        const { score, totalAnswered, wrongAnswers, scoredAt, finishedAt } = data;
        setPlayers((list) =>
          updatePlayer(list, data.studentId, {
            student,
            score,
            totalAnswered,
            wrongAnswers,
            scoredAt,
            finishedAt,
            online: true,
            liveAt: Date.now(),
          }),
        );
      }
    },
  });

  // The same clock as on the students' screens
  const isRunning = phase === 'countdown' || phase === 'running';
  useEffect(() => {
    if (!isRunning) return undefined;
    const tick = () => {
      if (!timing.deadlineMs) return;
      const now = clock.now();
      if (phaseRef.current === 'countdown') {
        if (now >= timing.startMs) setPhase('running');
        else setCountdown(countdownStep(timing.startMs - now));
      }
      setSecondsLeft(
        Math.max(0, Math.ceil((timing.deadlineMs - Math.max(now, timing.startMs)) / 1000)),
      );
    };
    tick();
    const timer = setInterval(tick, TICK_MS);
    return () => clearInterval(timer);
  }, [clock, isRunning, setPhase, timing]);

  // The server ends the competition itself. Without live news, look right after the end.
  const isTimeUp = phase === 'running' && secondsLeft === 0;
  useEffect(() => {
    if (!isTimeUp) return undefined;
    const timer = setInterval(() => actions.load(), 2000);
    return () => clearInterval(timer);
  }, [actions, isTimeUp]);

  return {
    phase,
    problem,
    competition,
    players,
    secondsLeft,
    countdown,

    refresh: () => actions.load(),
    start: async () => {
      const sentAt = Date.now();
      const result = await startCompetition(competitionId);
      if (result.message === 'success') {
        clock.learn(result.competition.serverNow, sentAt);
        actions.begin(result.competition);
      }
      return result;
    },
    finish: async () => {
      const result = await finishCompetition(competitionId);
      if (result.message === 'success') await actions.load();
      return result;
    },
    addTime: async (seconds) => {
      const result = await addCompetitionTime(competitionId, seconds);
      if (result.message === 'success') actions.applyTiming(result.competition);
      return result;
    },
    summon: async (studentIds) => {
      const result = await summonStudents(competitionId, studentIds);
      if (result.message === 'success') await actions.load();
      return result;
    },
    kick: async (player) => {
      const result = await removeParticipant(competitionId, idOf(player));
      await actions.load();
      return result;
    },
  };
};

export default useHostBattle;
