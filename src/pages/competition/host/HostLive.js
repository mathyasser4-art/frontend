import React from 'react';
import { CheckCircle, Flag, Plus, Timer, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { answeredCount, formatElapsed, rankPlayers } from '../../../utils/competitionRanking';
import { formatClock } from '../../../utils/serverClock';

function Racer({ player, competition, onKick, onReport }) {
  const { t } = useTranslation();
  const { questionsCount, startedAt } = competition;
  const name = player.student?.userName || '';
  const answered = answeredCount(player);
  const isDone = Boolean(player.finishedAt);
  const progress = isDone ? 100 : (answered / Math.max(1, questionsCount)) * 100;

  return (
    <li className={player.online === false && !isDone ? 'is-away' : ''}>
      <span className="battle-racer-rank">#{player.displayRank}</span>
      <div className="battle-racer-name">
        <button type="button" className="battle-link" onClick={() => onReport(player)}>
          <bdi>{name}</bdi>
        </button>
        <small>
          <bdi>{t('battle.host.solved', { solved: answered, total: questionsCount })}</bdi> ·{' '}
          <span className="is-good">{player.score} ✓</span>{' '}
          <span className="is-bad">{player.wrongAnswers} ✗</span>
        </small>
      </div>
      <div className="battle-racer-road">
        <div className={isDone ? 'is-done' : ''} style={{ width: `${progress}%` }}>
          <i>{name.charAt(0).toUpperCase()}</i>
        </div>
      </div>
      <span className="battle-racer-state">
        {isDone ? (
          <>
            <CheckCircle size={18} className="is-good" />{' '}
            {formatElapsed(player.finishedAt, startedAt)}
          </>
        ) : (
          t(player.online === false ? 'battle.host.notHere' : 'battle.host.solving')
        )}
      </span>
      <button
        type="button"
        className="battle-button is-tiny is-danger"
        onClick={() => onKick(player)}
      >
        {t('battle.host.remove')}
      </button>
    </li>
  );
}

function HostLive({
  competition,
  players,
  secondsLeft,
  isBusy,
  onAddTime,
  onFinish,
  onKick,
  onReport,
  onBringIn,
}) {
  const { t } = useTranslation();
  const ranked = rankPlayers(players);
  const done = players.filter((player) => player.finishedAt).length;
  const isTimeUp = secondsLeft === 0;

  return (
    <div className="battle-card">
      <header className="battle-live-head">
        <div>
          <span className="battle-live-dot" />
          <strong>{t('battle.host.live')}</strong>
          <small>{t('battle.host.handedIn', { done, total: players.length })}</small>
        </div>
        <div className="battle-clock" role="timer">
          <Timer size={26} /> {formatClock(secondsLeft)}
        </div>
        <div className="battle-actions">
          <button
            type="button"
            className="battle-button is-small is-quiet"
            onClick={() => onAddTime(60)}
            disabled={isBusy || isTimeUp}
          >
            <Plus size={16} /> {t('battle.host.addMinute')}
          </button>
          <button
            type="button"
            className="battle-button is-small is-quiet"
            onClick={onBringIn}
            disabled={isTimeUp}
          >
            <UserPlus size={16} /> {t('battle.host.bringIn')}
          </button>
          <button
            type="button"
            className="battle-button is-small is-danger"
            onClick={onFinish}
            disabled={isBusy}
          >
            <Flag size={16} /> {t('battle.host.finish')}
          </button>
        </div>
      </header>
      {isTimeUp && (
        <p className="battle-notice" role="status">
          {t('battle.host.collecting')}
        </p>
      )}
      <ol className="battle-racers">
        {ranked.map((player) => (
          <Racer
            key={player.student?._id || player._id}
            player={player}
            competition={competition}
            onKick={onKick}
            onReport={onReport}
          />
        ))}
      </ol>
    </div>
  );
}

export default HostLive;
