import React, { useCallback, useEffect, useState } from 'react';
import { ChevronRight, Swords, Trash2, Trophy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  deleteCompetition,
  getTeacherCompetitions,
} from '../../../api/competition/competition.api';
import { toMinutes } from '../../../utils/serverClock';
import soundEffects from '../../../utils/soundEffects';
import CreateCompetition from '../create/CreateCompetition';
import ConfirmDialog from '../shared/ConfirmDialog';
import '../shared/battle.css';

const FIRST_SHOWN = 10;
const byStatus = { active: 0, lobby: 1, finished: 2 };

/** The host's competitions, the running ones on top, and a button for a new one. */
function CompetitionList() {
  const { t, i18n } = useTranslation();
  const [competitions, setCompetitions] = useState(null);
  const [error, setError] = useState(null);
  const [shown, setShown] = useState(FIRST_SHOWN);
  const [isCreating, setIsCreating] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => {
    let isCurrent = true;
    getTeacherCompetitions().then((result) => {
      if (!isCurrent) return;
      if (result.message === 'success') {
        // Sorting keeps the newest first within each status
        setCompetitions(
          [...result.competitions].sort((a, b) => byStatus[a.status] - byStatus[b.status]),
        );
      } else setError(result.message);
    });
    return () => {
      isCurrent = false;
    };
  }, []);

  const stopDeleting = useCallback(() => setToDelete(null), []);
  const stopCreating = useCallback(() => setIsCreating(false), []);

  const remove = async () => {
    const { _id } = toDelete;
    setToDelete(null);
    const result = await deleteCompetition(_id);
    if (result.message === 'success' || result.code === 'NOT_FOUND') {
      setError(null);
      setCompetitions((list) => list.filter((item) => item._id !== _id));
    } else setError(result.message);
  };

  return (
    <section className="battle-theme battle-panel">
      <header className="battle-panel-head">
        <h2>
          <Swords size={24} aria-hidden="true" /> {t('battle.host.list')}
        </h2>
        <button
          type="button"
          className="battle-button is-small"
          onClick={() => {
            soundEffects.playClick();
            setIsCreating(true);
          }}
        >
          {t('competitionWizard.title')}
        </button>
      </header>

      {error && (
        <p className="is-bad" role="alert">
          {error}
        </p>
      )}
      {!competitions && !error && <span className="battle-spinner is-small" />}
      {competitions?.length === 0 && (
        <p className="battle-muted battle-empty">
          <Trophy size={40} aria-hidden="true" />
          <br />
          {t('battle.host.listEmpty')}
        </p>
      )}

      <ul className="battle-list">
        {(competitions || []).slice(0, shown).map((item) => (
          <li key={item._id}>
            <Link to={`/teacher/competition/${item._id}`} onClick={() => soundEffects.playClick()}>
              <span className={`battle-list-status is-${item.status}`}>
                {t(`battle.host.status.${item.status}`)}
              </span>
              <span className="battle-list-text">
                <strong dir="auto">{item.title}</strong>
                <small>
                  <bdi>{new Date(item.createdAt).toLocaleDateString(i18n.language)}</bdi> ·{' '}
                  <bdi>{t('battle.host.players', { count: item.participantsCount })}</bdi> ·{' '}
                  <bdi>{t('battle.questionsCount', { count: item.questionsCount })}</bdi> ·{' '}
                  <bdi>{t('battle.minutes', { count: toMinutes(item.timer) })}</bdi>
                </small>
                {item.winnerName && (
                  <small className="is-gold">
                    🏆 <bdi>{item.winnerName}</bdi>
                  </small>
                )}
              </span>
              <ChevronRight size={20} aria-hidden="true" />
            </Link>
            {item.status !== 'active' && (
              <button
                type="button"
                className="battle-icon-button"
                aria-label={t('battle.host.askDeleteName', { title: item.title })}
                onClick={() => setToDelete(item)}
              >
                <Trash2 size={18} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {competitions?.length > shown && (
        <button
          type="button"
          className="battle-button is-small is-quiet"
          onClick={() => setShown(shown + 20)}
        >
          {t('battle.host.showMore', { count: competitions.length - shown })}
        </button>
      )}

      {isCreating && <CreateCompetition onClose={stopCreating} />}
      {toDelete && (
        <ConfirmDialog
          title={t('battle.host.askDeleteName', { title: toDelete.title })}
          confirmLabel={t('battle.host.delete')}
          isDanger
          onConfirm={remove}
          onCancel={stopDeleting}
        >
          {t(
            toDelete.status === 'lobby' ? 'battle.host.askCancelText' : 'battle.host.askDeleteText',
          )}
        </ConfirmDialog>
      )}
    </section>
  );
}

export default CompetitionList;
