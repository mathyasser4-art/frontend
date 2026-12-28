import React, { useCallback, useEffect, useState } from 'react';
import Confetti from 'react-confetti';
import { Award, Coins, Star, Target, Trophy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  answeredCount,
  formatElapsed,
  getsCertificate,
  hasScored,
  podiumOf,
  rankPlayers,
} from '../../../utils/competitionRanking';
import { getUserId } from '../../../utils/session';
import soundEffects from '../../../utils/soundEffects';
import Certificates from '../shared/Certificates';
import Podium from '../shared/Podium';
import AnswerReview from './AnswerReview';

const medalsFor = (me, questionsCount) => {
  const medals = [];
  if (!hasScored(me)) return medals;
  if (me.displayRank === 1) medals.push({ key: 'champion', Icon: Trophy });
  else if (me.displayRank <= 3) medals.push({ key: 'podium', Icon: Award });
  if (me.score === questionsCount) medals.push({ key: 'perfect', Icon: Target });
  medals.push({ key: 'scored', Icon: Star });
  return medals;
};

function StudentResults({ competition, rematch }) {
  const { t } = useTranslation();
  const [isCertificateOpen, setIsCertificateOpen] = useState(false);
  const closeCertificate = useCallback(() => setIsCertificateOpen(false), []);
  const { questionsCount, startedAt } = competition;
  const players = rankPlayers(competition.participants, true);
  const me = players.find((player) => String(player.student?._id) === String(getUserId()));
  const isOnPodium = hasScored(me) && me.displayRank <= 3;

  useEffect(() => {
    if (isOnPodium) soundEffects.playWinSound();
    else soundEffects.playEndSound();
  }, [isOnPodium]);

  const facts = me && [
    { key: 'correct', value: me.score, tone: 'good' },
    { key: 'wrongCount', value: me.wrongAnswers, tone: 'bad' },
    { key: 'unanswered', value: Math.max(0, questionsCount - answeredCount(me)), tone: 'muted' },
    { key: 'time', value: formatElapsed(me.finishedAt, startedAt), tone: 'info' },
  ];

  return (
    <main className="battle-page">
      {hasScored(me) && <Confetti recycle={false} numberOfPieces={isOnPodium ? 400 : 150} />}
      {rematch && (
        <Link className="battle-rematch" to={`/student/competition/${rematch.competitionId}`}>
          <strong>{t('battle.rematchOpen')}</strong>
          <span dir="auto">{rematch.title}</span>
          <span className="battle-button">{t('battle.joinNow')}</span>
        </Link>
      )}

      <div className="battle-card battle-results">
        <header className="battle-results-head">
          <Trophy size={44} className="battle-gold" />
          <h1 dir="auto">{competition.title}</h1>
          {me && hasScored(me) ? (
            <p>
              {t('battle.youFinished')} <strong dir="ltr">#{me.displayRank}</strong>{' '}
              {t('battle.ofPlayers', { count: players.length })}
            </p>
          ) : (
            <p>{t('battle.finalStandings')}</p>
          )}
          {me?.coinsAwarded > 0 && (
            <span className="battle-coins">
              <Coins size={18} /> <bdi>{t('battle.coinsEarned', { count: me.coinsAwarded })}</bdi>
            </span>
          )}
        </header>

        {facts && (
          <dl className="battle-facts">
            {facts.map(({ key, value, tone }) => (
              <div key={key}>
                <dt>{t(`battle.${key}`)}</dt>
                <dd className={`is-${tone}`}>{value}</dd>
              </div>
            ))}
          </dl>
        )}

        <Podium winners={podiumOf(players)} />

        {me && hasScored(me) && (
          <section>
            <h3 className="battle-heading">{t('battle.medalsTitle')}</h3>
            <div className="battle-medals">
              {medalsFor(me, questionsCount).map(({ key, Icon }) => (
                <div key={key} className="battle-medal">
                  <Icon size={24} />
                  <div>
                    <strong>{t(`battle.medals.${key}`)}</strong>
                    <small>{t(`battle.medals.${key}Text`, { rank: me.displayRank })}</small>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {getsCertificate(me) && (
          <section className="battle-certificate">
            <span aria-hidden="true">🎓</span>
            <h3>{t('battle.certificateTitle')}</h3>
            <p>{t('battle.certificateText', { rank: me.displayRank })}</p>
            <button
              type="button"
              className="battle-button"
              onClick={() => setIsCertificateOpen(true)}
            >
              {t('battle.certificateOpen')}
            </button>
          </section>
        )}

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
                </tr>
              </thead>
              <tbody>
                {players.map((player) => (
                  <tr key={player._id} className={player === me ? 'is-me' : ''}>
                    <td>#{player.displayRank}</td>
                    <td>
                      <bdi>{player.student?.userName}</bdi> {player === me && t('battle.you')}
                    </td>
                    <td className="is-good">
                      {player.score} / {questionsCount}
                    </td>
                    <td className="is-bad">{player.wrongAnswers}</td>
                    <td className="is-info">{formatElapsed(player.finishedAt, startedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {competition.review?.length > 0 && <AnswerReview items={competition.review} />}

        <footer className="battle-actions">
          <Link className="battle-button" to="/dashboard/student">
            {t('battle.leave')}
          </Link>
          <Link className="battle-button is-quiet" to="/student/competitions">
            {t('battle.myResults')}
          </Link>
        </footer>
      </div>

      {isCertificateOpen && (
        <Certificates
          winners={[me]}
          competition={competition}
          teacherName={competition.createdBy?.userName}
          onClose={closeCertificate}
        />
      )}
    </main>
  );
}

export default StudentResults;
