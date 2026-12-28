import React, { useCallback, useEffect, useState } from 'react';
import { Timer, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { deleteCompetition, startRematch } from '../../../api/competition/competition.api';
import MobileNav from '../../../components/mobileNav/MobileNav';
import Navbar from '../../../components/navbar/Navbar';
import { formatClock } from '../../../utils/serverClock';
import { getRole } from '../../../utils/session';
import soundEffects from '../../../utils/soundEffects';
import useWakeLock from '../../../utils/useWakeLock';
import BattleCountdown from '../shared/BattleCountdown';
import ConfirmDialog from '../shared/ConfirmDialog';
import '../shared/battle.css';
import HostLive from './HostLive';
import HostLobby from './HostLobby';
import HostResults from './HostResults';
import StudentReport from './StudentReport';
import SummonStudents from './SummonStudents';
import useHostBattle from './useHostBattle';

const NOTICE_MS = 5000;
/** Where the host sees all competitions. */
const hostHome = () =>
  getRole() === 'Teacher' ? '/dashboard/teacher' : '/teacher/competitions';

function Message({ text }) {
  const { t } = useTranslation();
  return (
    <main className="battle-center">
      <div className="battle-card battle-problem" role="alert">
        <p>{text}</p>
        <Link className="battle-button" to={hostHome()}>
          {t('battle.backToDashboard')}
        </Link>
      </div>
    </main>
  );
}

function Battle({ competitionId }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const battle = useHostBattle(competitionId);
  const { phase, competition, players } = battle;
  const [question, setQuestion] = useState(null); // the open "are you sure?"
  const [reportId, setReportId] = useState(null);
  const [isBringingIn, setIsBringingIn] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const { skippedQuestions } = useLocation().state || {};
  const [notice, setNotice] = useState(
    skippedQuestions ? { text: t('battle.host.skipped', { count: skippedQuestions }) } : null,
  );

  useWakeLock(['lobby', 'countdown', 'running'].includes(phase));

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  /** Runs an action once, and says what went wrong if it does. */
  const run = async (action) => {
    soundEffects.playClick();
    setQuestion(null);
    setIsBusy(true);
    const result = await action();
    setIsBusy(false);
    if (result.message !== 'success') setNotice({ text: result.message, isError: true });
    return result.message === 'success' ? result : null;
  };

  const closeQuestion = useCallback(() => setQuestion(null), []);
  const closeReport = useCallback(() => setReportId(null), []);

  if (phase === 'loading') {
    return (
      <main className="battle-center">
        <span className="battle-spinner" />
      </main>
    );
  }
  if (phase === 'problem') return <Message text={battle.problem} />;
  if (phase === 'cancelled') return <Message text={t('battle.problem.CANCELLED')} />;

  const goHome = () => navigate(hostHome());

  const ask = {
    kick: (player) =>
      setQuestion({
        title: t('battle.host.askKick', { name: player.student?.userName }),
        text: t(phase === 'lobby' ? 'battle.host.askKickText' : 'battle.host.askKickLiveText'),
        confirmLabel: t('battle.host.remove'),
        onConfirm: () => run(() => battle.kick(player)),
      }),
    finish: () => {
      const busy = players.filter((player) => !player.finishedAt).length;
      if (busy === 0) {
        run(battle.finish);
        return;
      }
      setQuestion({
        title: t('battle.host.askFinish'),
        text: t('battle.host.askFinishText', { count: busy }),
        confirmLabel: t('battle.host.finish'),
        onConfirm: () => run(battle.finish),
      });
    },
    cancel: () =>
      setQuestion({
        title: t('battle.host.askCancel'),
        text: t('battle.host.askCancelText'),
        confirmLabel: t('battle.host.cancelLobby'),
        onConfirm: async () => {
          if (await run(() => deleteCompetition(competitionId))) goHome();
        },
      }),
    remove: () =>
      setQuestion({
        title: t('battle.host.askDelete'),
        text: t('battle.host.askDeleteText'),
        confirmLabel: t('battle.host.delete'),
        onConfirm: async () => {
          if (await run(() => deleteCompetition(competitionId))) goHome();
        },
      }),
  };

  const rematch = async () => {
    const result = await run(() => startRematch(competitionId));
    if (result) navigate(`/teacher/competition/${result.competition._id}`);
  };

  const summon = async (studentIds) => {
    const result = await run(() => battle.summon(studentIds));
    if (result) {
      setIsBringingIn(false);
      setNotice({ text: t('battle.host.summoned', { count: result.students.length }) });
    }
  };

  const reported = players.find((player) => String(player.student?._id) === reportId);
  const openReport = (player) => {
    setReportId(String(player.student?._id));
    // The live news carries the scores, the single answers come with the details
    battle.refresh();
  };

  return (
    <>
      <MobileNav />
      <Navbar />
      {phase === 'countdown' && (
        <BattleCountdown step={battle.countdown} message={t('battle.host.getReady')} />
      )}

      <main className="battle-page">
        <header className="battle-card battle-title-card">
          <h1 dir="auto">{competition.title}</h1>
          <div className="battle-hud-row">
            <span className="battle-pill">
              <Users size={16} /> <bdi>{t('battle.host.players', { count: players.length })}</bdi>
            </span>
            <span className="battle-pill">
              <Timer size={16} /> {formatClock(competition.timer)} ·{' '}
              <bdi>{t('battle.questionsCount', { count: competition.questionsCount })}</bdi>
            </span>
          </div>
        </header>

        {phase === 'lobby' && (
          <HostLobby
            competition={competition}
            players={players}
            isBusy={isBusy}
            onStart={() => run(battle.start)}
            onKick={ask.kick}
            onSummon={summon}
            onCancel={ask.cancel}
          />
        )}
        {(phase === 'running' || phase === 'countdown') && (
          <HostLive
            competition={competition}
            players={players}
            secondsLeft={battle.secondsLeft}
            isBusy={isBusy}
            onAddTime={(seconds) => run(() => battle.addTime(seconds))}
            onFinish={ask.finish}
            onKick={ask.kick}
            onReport={openReport}
            onBringIn={() => setIsBringingIn(true)}
          />
        )}
        {phase === 'finished' && (
          <HostResults
            competition={competition}
            isBusy={isBusy}
            onReport={openReport}
            onRematch={rematch}
            onDelete={ask.remove}
            onError={(text) => setNotice({ text, isError: true })}
            home={hostHome()}
          />
        )}
      </main>

      {isBringingIn && phase === 'running' && (
        <div className="battle-overlay" onClick={() => setIsBringingIn(false)}>
          <div className="battle-dialog is-wide" onClick={(event) => event.stopPropagation()}>
            <SummonStudents players={players} onSummon={summon} />
            <button
              type="button"
              className="battle-button is-quiet"
              onClick={() => setIsBringingIn(false)}
            >
              {t('battle.close')}
            </button>
          </div>
        </div>
      )}
      {reported && (
        <StudentReport competition={competition} player={reported} onClose={closeReport} />
      )}
      {question && (
        <ConfirmDialog
          title={question.title}
          confirmLabel={question.confirmLabel}
          isDanger
          onConfirm={question.onConfirm}
          onCancel={closeQuestion}
        >
          {question.text}
        </ConfirmDialog>
      )}
      {notice && (
        <p className={`battle-toast ${notice.isError ? 'is-error' : ''}`} role="status">
          {notice.text}
        </p>
      )}
    </>
  );
}

/** /teacher/competition/:competitionId */
function HostBattle() {
  const { competitionId } = useParams();
  return (
    <div className="battle battle-theme is-host">
      <Battle key={competitionId} competitionId={competitionId} />
    </div>
  );
}

export default HostBattle;
