import React from 'react';
import { Play, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import InviteBox from './InviteBox';
import SummonStudents from './SummonStudents';

function HostLobby({ competition, players, isBusy, onStart, onKick, onSummon, onCancel }) {
  const { t } = useTranslation();
  const here = players.filter((player) => player.online !== false).length;

  return (
    <div className="battle-card battle-host-lobby">
      <InviteBox competitionId={competition._id} code={competition.code} />

      <section>
        <h3 className="battle-heading">
          {t('battle.host.roster', { count: players.length })}
          {here < players.length && (
            <small className="battle-muted">
              {' '}
              {t('battle.host.away', { count: players.length - here })}
            </small>
          )}
        </h3>
        {players.length === 0 ? (
          <p className="battle-muted battle-empty">{t('battle.host.nobodyYet')}</p>
        ) : (
          <ul className="battle-roster">
            {players.map((player) => {
              const name = player.student?.userName || '';
              const isAway = player.online === false;
              return (
                <li key={player.student?._id || player._id} className={isAway ? 'is-away' : ''}>
                  <button
                    type="button"
                    className="battle-kick"
                    aria-label={t('battle.host.removeName', { name })}
                    onClick={() => onKick(player)}
                  >
                    <X size={14} />
                  </button>
                  <span className="battle-avatar">{name.charAt(0).toUpperCase()}</span>
                  <strong dir="auto" title={name}>
                    {name}
                  </strong>
                  <small>{t(isAway ? 'battle.host.notHere' : 'battle.host.ready')}</small>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <SummonStudents players={players} onSummon={onSummon} />

      <footer className="battle-actions">
        <button
          type="button"
          className="battle-button is-large"
          onClick={onStart}
          disabled={players.length === 0 || isBusy}
        >
          <Play size={20} fill="currentColor" /> {t('battle.host.start')}
        </button>
        <button type="button" className="battle-button is-quiet" onClick={onCancel}>
          <Trash2 size={18} /> {t('battle.host.cancelLobby')}
        </button>
      </footer>
    </div>
  );
}

export default HostLobby;
