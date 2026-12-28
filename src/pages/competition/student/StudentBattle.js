import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import MobileNav from '../../../components/mobileNav/MobileNav';
import Navbar from '../../../components/navbar/Navbar';
import { goToLoginAndBack } from '../../../utils/loginRedirect';
import useWakeLock from '../../../utils/useWakeLock';
import BattleCountdown from '../shared/BattleCountdown';
import '../shared/battle.css';
import StudentPlay from './StudentPlay';
import StudentResults from './StudentResults';
import StudentWaiting from './StudentWaiting';
import useStudentBattle from './useStudentBattle';

// Problems with a sentence of their own; for others the server's message is shown
const KNOWN_PROBLEMS = [
  'AUTH',
  'CANCELLED',
  'FULL',
  'NOT_FOUND',
  'OFFLINE',
  'REMOVED',
  'STARTED',
];

function Problem({ code, message, canRetry, onRetry }) {
  const { t } = useTranslation();
  return (
    <main className="battle-center">
      <div className="battle-card battle-problem" role="alert">
        <p>{KNOWN_PROBLEMS.includes(code) ? t(`battle.problem.${code}`) : message}</p>
        <div className="battle-actions">
          {code === 'AUTH' && (
            <button type="button" className="battle-button" onClick={() => goToLoginAndBack()}>
              {t('battle.logIn')}
            </button>
          )}
          {canRetry && (
            <button type="button" className="battle-button" onClick={onRetry}>
              {t('battle.tryAgain')}
            </button>
          )}
          <Link className="battle-button is-quiet" to="/dashboard/student">
            {t('battle.backToDashboard')}
          </Link>
        </div>
      </div>
    </main>
  );
}

function Loading({ text }) {
  return (
    <main className="battle-center" role="status">
      <span className="battle-spinner" />
      {text && <p>{text}</p>}
    </main>
  );
}

function Lobby({ title }) {
  const { t } = useTranslation();
  return (
    <>
      <MobileNav />
      <Navbar />
      <main className="battle-page">
        <div className="battle-card battle-lobby">
          <h1 dir="auto">{title}</h1>
          <span className="battle-spinner" />
          <p role="status">{t('battle.waitingForTeacher')}</p>
        </div>
      </main>
    </>
  );
}

function Battle({ competitionId }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const battle = useStudentBattle(competitionId);
  const { phase, problem, competition, questions } = battle;

  useWakeLock(['lobby', 'countdown', 'playing', 'handedIn'].includes(phase));

  useEffect(() => {
    if (problem?.code === 'HOST') navigate(`/teacher/competition/${competitionId}`, { replace: true });
  }, [competitionId, navigate, problem]);

  switch (phase) {
    case 'problem':
      return <Problem {...problem} onRetry={battle.retry} />;
    case 'lobby':
      return <Lobby title={competition.title} />;
    case 'countdown':
      return <BattleCountdown step={battle.countdown} message={t('battle.getReady')} />;
    case 'playing':
      return questions.length ? (
        <StudentPlay
          questions={questions}
          answers={battle.answers}
          keypad={competition.keypad}
          secondsLeft={battle.secondsLeft}
          saveState={battle.saveState}
          onAnswer={battle.saveAnswer}
          onDraft={battle.keepDraft}
          onFinish={battle.handIn}
        />
      ) : (
        <Loading text={t('battle.loadingQuestions')} />
      );
    case 'handedIn':
      return (
        <StudentWaiting
          isSaved={Boolean(battle.finishedAt)}
          saveState={battle.saveState}
          secondsLeft={battle.secondsLeft}
          finishedCount={battle.finishedCount}
        />
      );
    case 'finished':
      return <StudentResults competition={competition} rematch={battle.rematch} />;
    default:
      return <Loading />;
  }
}

/** /student/competition/:competitionId */
function StudentBattle() {
  const { competitionId } = useParams();
  return (
    <div className="battle battle-theme">
      {/* A rematch is a new page, not the old one with other numbers */}
      <Battle key={competitionId} competitionId={competitionId} />
    </div>
  );
}

export default StudentBattle;
