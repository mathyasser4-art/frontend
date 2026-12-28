import React, { useCallback, useState } from 'react';
import Confetti from 'react-confetti';
import { Award, FileText, RotateCcw, Trash2, Trophy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  formatElapsed,
  getsCertificate,
  podiumOf,
  rankPlayers,
} from '../../../utils/competitionRanking';
import { getUserName } from '../../../utils/session';
import Certificates from '../shared/Certificates';
import Podium from '../shared/Podium';
import { isPicture } from '../../../utils/questionText';
import { questionStats } from './questionStats';

function QuestionInsights({ questions, players }) {
  const { t } = useTranslation();
  return (
    <details className="battle-insights">
      <summary>{t('battle.host.insights')}</summary>
      <ul>
        {questionStats(questions, players).map((item) => (
          <li key={item.number}>
            <div className="battle-insight-question">
              <strong>{item.number}.</strong>
              {item.picture && <img src={item.picture} alt="" />}
              <span dir="auto">{item.text}</span>
              {!isPicture(item.rightAnswer) && (
                <span className="is-good">
                  = <bdi>{item.rightAnswer}</bdi>
                </span>
              )}
            </div>
            <div className="battle-insight-bar">
              <div style={{ width: `${item.percent}%` }} />
            </div>
            <small>
              {t('battle.host.rightPercent', { percent: item.percent })}
              {item.commonMistake && (
                <>
                  {' · '}
                  {t('battle.host.commonMistake')} <bdi>{item.commonMistake}</bdi>
                </>
              )}
            </small>
          </li>
        ))}
      </ul>
    </details>
  );
}

function HostResults({ competition, isBusy, home, onReport, onRematch, onDelete, onError }) {
  const { t } = useTranslation();
  const [certificates, setCertificates] = useState(null); // the players to print for
  const closeCertificates = useCallback(() => setCertificates(null), []);
  const [isExporting, setIsExporting] = useState(false);
  const { questions, questionsCount, startedAt } = competition;
  const players = rankPlayers(competition.participants, true);
  const winners = players.filter(getsCertificate);

  const exportReport = async () => {
    setIsExporting(true);
    try {
      // Only loaded when needed, it is a big piece
      const { exportCompetitionReport } = await import('./competitionReport');
      await exportCompetitionReport({ competition, players, t });
    } catch (error) {
      console.error('The PDF report could not be made:', error);
      onError(t('battle.host.pdfFailed'));
    }
    setIsExporting(false);
  };

  return (
    <div className="battle-card battle-results">
      <Confetti recycle={false} numberOfPieces={300} />
      <header className="battle-results-head">
        <Trophy size={44} className="battle-gold" />
        <h2>{t('battle.host.concluded')}</h2>
      </header>
      <Podium winners={podiumOf(players)} />

      <section>
        <h3 className="battle-heading">{t('battle.leaderboard')}</h3>
        <div className="battle-table-wrap">
          <table className="battle-table">
            <thead>
              <tr>
                <th>{t('battle.rank')}</th>
                <th>{t('battle.player')}</th>
                <th>{t('battle.correct')}</th>
                <th>{t('battle.wrongCount')}</th>
                <th>{t('battle.time')}</th>
                <th>{t('battle.host.accuracy')}</th>
                <th>{t('battle.host.certificate')}</th>
              </tr>
            </thead>
            <tbody>
              {players.map((player) => (
                <tr key={player._id}>
                  <td>#{player.displayRank}</td>
                  <td>
                    <button type="button" className="battle-link" onClick={() => onReport(player)}>
                      <bdi>{player.student?.userName}</bdi>
                    </button>
                  </td>
                  <td className="is-good">
                    {player.score} / {questionsCount}
                  </td>
                  <td className="is-bad">{player.wrongAnswers}</td>
                  <td className="is-info">{formatElapsed(player.finishedAt, startedAt)}</td>
                  <td>
                    {questionsCount ? Math.round((player.score / questionsCount) * 100) : 0}%
                  </td>
                  <td>
                    {getsCertificate(player) ? (
                      <button
                        type="button"
                        className="battle-button is-tiny"
                        onClick={() => setCertificates([player])}
                      >
                        <Award size={14} /> {t('battle.host.print')}
                      </button>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {players.length > 0 && <QuestionInsights questions={questions} players={players} />}

      <footer className="battle-actions">
        <button type="button" className="battle-button" onClick={onRematch} disabled={isBusy}>
          <RotateCcw size={18} /> {t('battle.host.rematch')}
        </button>
        <button
          type="button"
          className="battle-button is-green"
          onClick={exportReport}
          disabled={isExporting}
        >
          <FileText size={18} />
          <bdi>{t(isExporting ? 'battle.host.exporting' : 'battle.host.exportPdf')}</bdi>
        </button>
        {winners.length > 0 && (
          <button
            type="button"
            className="battle-button is-violet"
            onClick={() => setCertificates(winners)}
          >
            <Award size={18} />
            <bdi>{t('battle.host.printCertificates', { count: winners.length })}</bdi>
          </button>
        )}
        <Link to={home} className="battle-button is-quiet">
          {t('battle.backToDashboard')}
        </Link>
        <button type="button" className="battle-button is-quiet" onClick={onDelete}>
          <Trash2 size={18} /> {t('battle.host.delete')}
        </button>
      </footer>

      {certificates && (
        <Certificates
          winners={certificates}
          competition={competition}
          teacherName={getUserName()}
          onClose={closeCertificates}
        />
      )}
    </div>
  );
}

export default HostResults;
