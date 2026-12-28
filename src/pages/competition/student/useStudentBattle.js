import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getCompetitionDetails,
  getCompetitionStatus,
  joinCompetition,
  submitAnswers,
} from '../../../api/competition/competition.api';
import { useLive, useLiveStatus } from '../../../realtime/useLive';
import { createServerClock } from '../../../utils/serverClock';
import { getUserId } from '../../../utils/session';
import { countdownStep } from '../shared/countdownStep';
import { createAnswerSheet } from './answerSheet';

/** How often to ask the server: rarely while live news arrives, often without it. */
const POLL_MS = { live: 20 * 1000, alone: 4 * 1000 };
const TICK_MS = 200;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isMe = (player) => String(player.student?._id) === String(getUserId());

/**
 * Everything that happens on the page of a player, without the looks.
 *
 * phase: loading → lobby → countdown → playing → handedIn → finished,
 *        or problem (then `problem` says what and whether trying again helps)
 */
const useStudentBattle = (competitionId) => {
  const [phase, showPhase] = useState('loading');
  const [problem, setProblem] = useState(null);
  const [competition, setCompetition] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [saveState, setSaveState] = useState('saved');
  const [finishedAt, setFinishedAt] = useState(null);
  const [finishedCount, setFinishedCount] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [countdown, setCountdown] = useState(null);
  const [rematch, setRematch] = useState(null);
  const isLive = useLiveStatus();

  const phaseRef = useRef('loading');
  const clock = useRef(createServerClock()).current;
  const timing = useRef({ startMs: null, deadlineMs: null }).current;
  const draft = useRef(null); // what is typed but not sent yet
  const hasQuestions = useRef(false);
  const isLoadingQuestions = useRef(false);
  const isMounted = useRef(true);

  const setPhase = useCallback((next) => {
    phaseRef.current = next;
    showPhase(next);
  }, []);

  const fail = useCallback(
    (code, message, { canRetry = false } = {}) => {
      setProblem({ code, message, canRetry });
      setPhase('problem');
    },
    [setPhase],
  );

  // Kept in one object, so timers and live events always use the current functions
  const actions = useRef({}).current;

  const sheet = useMemo(
    () =>
      createAnswerSheet({
        storageKey: `battle_sheet_${competitionId}_${getUserId()}`,
        send: (data) => submitAnswers(competitionId, data),
        now: clock.now,
        onState: setSaveState,
        onHandedIn: (time) => {
          setFinishedAt(time);
          setPhase('handedIn');
          actions.checkStatus();
        },
        onRefused: (code) => {
          if (code === 'AUTH') fail('AUTH');
          else if (code === 'NOT_PARTICIPANT') actions.checkStatus();
          else {
            setPhase('handedIn');
            actions.checkStatus();
          }
        },
      }),
    [competitionId, clock, actions, fail, setPhase],
  );

  actions.applyTiming = ({ startedAt, timer }) => {
    const startMs = new Date(startedAt).getTime();
    if (!Number.isFinite(startMs) || !timer) return;
    timing.startMs = startMs;
    timing.deadlineMs = startMs + timer * 1000;
  };

  actions.loadDetails = async () => {
    const sentAt = Date.now();
    const result = await getCompetitionDetails(competitionId);
    if (result.message === 'success') clock.learn(result.competition.serverNow, sentAt);
    return result;
  };

  actions.showResults = async () => {
    if (phaseRef.current === 'finished') return;
    const result = await actions.loadDetails();
    if (!isMounted.current || result.competition?.status !== 'finished') return;
    sheet.close();
    setCompetition(result.competition);
    setPhase('finished');
  };

  /** Questions are given out when the competition starts, not in the lobby. */
  actions.loadQuestions = async () => {
    if (isLoadingQuestions.current) return;
    isLoadingQuestions.current = true;
    for (let attempt = 0; isMounted.current; attempt++) {
      const result = await actions.loadDetails();
      if (!isMounted.current) break;
      if (result.competition?.status === 'finished') {
        await actions.showResults();
        break;
      }
      if (result.competition?.questions?.length) {
        actions.takeDetails(result.competition);
        break;
      }
      await wait(Math.min(4000, 600 * (attempt + 1)));
    }
    isLoadingQuestions.current = false;
  };

  actions.takeDetails = (details) => {
    setCompetition(details);
    if (details.startedAt) actions.applyTiming(details);
    const me = details.participants.find(isMe);
    if (details.questions.length) {
      hasQuestions.current = true;
      setQuestions(details.questions);
      if (me?.finishedAt) {
        sheet.close();
        setFinishedAt(me.finishedAt);
        setPhase('handedIn');
      } else {
        const restored = sheet.restore(me?.answers);
        setAnswers(restored);
        // Refreshed in the moment between the last answer and handing in
        if (details.questions.every((question) => restored[question._id])) sheet.handIn();
      }
    }
    return me;
  };

  /** The competition has started: count down, or go straight to the questions. */
  actions.enter = (start) => {
    actions.applyTiming(start);
    setCompetition((previous) => previous && { ...previous, ...start, status: 'active' });
    if (!hasQuestions.current) actions.loadQuestions();
    if (['lobby', 'loading', 'countdown'].includes(phaseRef.current)) {
      setPhase(clock.now() < timing.startMs ? 'countdown' : 'playing');
    }
  };

  actions.open = async () => {
    setPhase('loading');
    setProblem(null);
    let joined;
    for (let attempt = 0; attempt < 3; attempt++) {
      joined = await joinCompetition(competitionId);
      if (!isMounted.current || !joined.error) break;
      await wait(800 * (attempt + 1));
    }
    if (!isMounted.current) return;
    if (joined.message !== 'success' && joined.code !== 'FINISHED') {
      fail(joined.code || 'JOIN', joined.message, { canRetry: Boolean(joined.error) });
      return;
    }

    const result = await actions.loadDetails();
    if (!isMounted.current) return;
    if (result.message !== 'success') {
      fail(result.code || 'LOAD', result.message, { canRetry: true });
      return;
    }
    const details = result.competition;
    if (details.status === 'finished') {
      setCompetition(details);
      setPhase('finished');
      return;
    }
    const me = actions.takeDetails(details);
    if (!me) fail(joined.code || 'STARTED', joined.message);
    else if (details.status === 'lobby') setPhase('lobby');
    else if (phaseRef.current !== 'handedIn') actions.enter(details);
  };

  actions.checkStatus = async () => {
    if (['loading', 'problem', 'finished'].includes(phaseRef.current)) return;
    const sentAt = Date.now();
    const status = await getCompetitionStatus(competitionId);
    if (!isMounted.current || phaseRef.current === 'finished') return;
    if (status.message !== 'success') {
      if (status.code === 'NOT_FOUND') fail('CANCELLED');
      if (status.code === 'AUTH') fail('AUTH');
      return;
    }
    clock.learn(status.serverNow, sentAt);
    setFinishedCount({ done: status.finishedCount, of: status.participantsCount });

    if (status.status === 'finished') {
      await actions.showResults();
    } else if (!status.isParticipant) {
      if (status.isRemoved) fail('REMOVED');
      else actions.open();
    } else if (status.status === 'active') {
      if (['lobby', 'countdown'].includes(phaseRef.current)) actions.enter(status);
      else actions.applyTiming(status);
    }
  };

  actions.timeIsUp = () => {
    // Whatever stands in the answer box counts, as if "Next" had been pressed
    if (draft.current?.text) setAnswers(sheet.answer(draft.current.question, draft.current.text));
    draft.current = null;
    setPhase('handedIn');
    sheet.handIn(timing.deadlineMs);
  };

  useEffect(() => {
    isMounted.current = true;
    actions.open();
    // The answer sheet is not closed: answers still on their way are delivered
    // even when the player already went to another page
    return () => {
      isMounted.current = false;
    };
  }, [actions]);

  useLive(phase === 'loading' || phase === 'problem' ? null : `competition-${competitionId}`, {
    onOpen: () => actions.checkStatus(),
    onEvent: (event, data) => {
      if (event === 'start-competition') actions.enter(data);
      if (event === 'time-changed') actions.applyTiming(data);
      if (event === 'competition-finished') actions.showResults();
      if (event === 'competition-cancelled') fail('CANCELLED');
      if (event === 'rematch') setRematch(data);
      if (event === 'student-kicked' && String(data.studentId) === String(getUserId())) {
        fail('REMOVED');
      }
    },
  });

  const isWaiting = ['lobby', 'countdown', 'playing', 'handedIn'].includes(phase);
  useEffect(() => {
    if (!isWaiting) return undefined;
    const timer = setInterval(
      () => actions.checkStatus(),
      isLive ? POLL_MS.live : POLL_MS.alone,
    );
    const onVisible = () => {
      if (document.visibilityState === 'visible') actions.checkStatus();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [actions, isWaiting, isLive]);

  // One clock for the countdown and the time left, taken from the server's times.
  // It stays right when the phone was locked or its own clock is wrong.
  const isRunning = ['countdown', 'playing', 'handedIn'].includes(phase);
  useEffect(() => {
    if (!isRunning) return undefined;
    const tick = () => {
      if (!timing.deadlineMs) return;
      const now = clock.now();
      if (phaseRef.current === 'countdown') {
        if (now >= timing.startMs) setPhase('playing');
        else setCountdown(countdownStep(timing.startMs - now));
      }
      const left = Math.ceil((timing.deadlineMs - Math.max(now, timing.startMs)) / 1000);
      setSecondsLeft(Math.max(0, left));
      if (left <= 0 && phaseRef.current === 'playing') actions.timeIsUp();
    };
    tick();
    const timer = setInterval(tick, TICK_MS);
    return () => clearInterval(timer);
  }, [actions, clock, isRunning, setPhase, timing]);

  return {
    phase,
    problem,
    competition,
    questions,
    answers,
    saveState,
    finishedAt,
    finishedCount,
    secondsLeft,
    countdown,
    rematch,
    retry: () => actions.open(),
    saveAnswer: useCallback(
      (question, text) => {
        const next = sheet.answer(question, text);
        setAnswers(next);
        return next;
      },
      [sheet],
    ),
    handIn: useCallback(() => {
      draft.current = null;
      setPhase('handedIn');
      sheet.handIn();
    }, [sheet, setPhase]),
    /** Tells what is typed right now, for the moment the time runs out. */
    keepDraft: useCallback((question, text) => {
      draft.current = { question, text: String(text || '').trim() };
    }, []),
  };
};

export default useStudentBattle;
