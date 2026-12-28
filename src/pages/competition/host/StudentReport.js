import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { answeredCount, formatElapsed } from '../../../utils/competitionRanking';
import { isPicture } from '../shared/questionText';
import { reportRows } from './questionStats';

function Value({ value }) {
  if (!value) return '—';
  return isPicture(value) ? <img src={value} alt="" /> : <bdi>{value}</bdi>;
}

/** One student, question by question. */
function StudentReport({ competition, player, onClose }) {
  const { t } = useTranslation();
  const { questions, questionsCount, startedAt } = competition;
  const name = player.student?.userName || '';

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="battle-overlay" onClick={onClose}>
      <div
        className="battle-report"
        role="dialog"
        aria-modal="true"
        aria-label={name}
        onClick={(event) => event.stopPropagation()}
      >
        <header>
          <span className="battle-avatar">{name.charAt(0).toUpperCase()}</span>
          <h2 dir="auto">{name}</h2>
          <button
            type="button"
            className="battle-icon-button"
            onClick={onClose}
            aria-label={t('battle.close')}
          >
            <X size={22} />
          </button>
        </header>
        <dl className="battle-facts">
          <div>
            <dt>{t('battle.correct')}</dt>
            <dd className="is-good">{player.score || 0}</dd>
          </div>
          <div>
            <dt>{t('battle.wrongCount')}</dt>
            <dd className="is-bad">{player.wrongAnswers || 0}</dd>
          </div>
          <div>
            <dt>{t('battle.unanswered')}</dt>
            <dd className="is-muted">{Math.max(0, questionsCount - answeredCount(player))}</dd>
          </div>
          <div>
            <dt>{t('battle.time')}</dt>
            <dd className="is-info">{formatElapsed(player.finishedAt, startedAt)}</dd>
          </div>
        </dl>
        <div className="battle-table-wrap">
          <table className="battle-table">
            <thead>
              <tr>
                <th>#</th>
                <th>{t('battle.question')}</th>
                <th>{t('battle.host.studentAnswer')}</th>
                <th>{t('battle.rightAnswer')}</th>
              </tr>
            </thead>
            <tbody>
              {reportRows(questions, player).map((row) => (
                <tr key={row.number}>
                  <td>{row.number}</td>
                  <td>
                    {row.picture && <img src={row.picture} alt="" />}
                    <span dir="auto">{row.text}</span>
                  </td>
                  <td className={{ right: 'is-good', wrong: 'is-bad', open: 'is-muted' }[row.state]}>
                    <Value value={row.studentAnswer} /> {{ right: '✓', wrong: '✗' }[row.state]}
                  </td>
                  <td>
                    <Value value={row.rightAnswer} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default StudentReport;
