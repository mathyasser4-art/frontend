import React, { useEffect, useState } from 'react';
import { Medal, Trophy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { getMyCompetitionResults } from '../../../api/competition/competition.api';
import MobileNav from '../../../components/mobileNav/MobileNav';
import Navbar from '../../../components/navbar/Navbar';
import OpenCompetitions from '../../../components/openCompetitions/OpenCompetitions';
import '../shared/battle.css';

const PODIUM = { 1: 'gold', 2: 'silver', 3: 'bronze' };

/** /student/competitions: what is open now, and everything played before. */
function MyCompetitions() {
  const { t, i18n } = useTranslation();
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isCurrent = true;
    getMyCompetitionResults().then((result) => {
      if (!isCurrent) return;
      if (result.message === 'success') setResults(result.competitions);
      else setError(result.message);
    });
    return () => {
      isCurrent = false;
    };
  }, []);

  const wins = (results || []).filter((item) => item.score > 0 && item.rank === 1).length;
  const podiums = (results || []).filter((item) => item.score > 0 && item.rank <= 3).length;

  return (
    <div className="battle battle-theme">
      <MobileNav />
      <Navbar />
      <main className="battle-page">
        <OpenCompetitions />
        <div className="battle-card">
          <h1 className="battle-title">{t('battle.myResults')}</h1>
          {error && <p role="alert">{error}</p>}
          {!results && !error && <span className="battle-spinner" />}
          {results?.length === 0 && <p className="battle-muted">{t('battle.noResultsYet')}</p>}
          {results?.length > 0 && (
            <>
              <dl className="battle-facts has-three">
                <div>
                  <dt>{t('battle.played')}</dt>
                  <dd>{results.length}</dd>
                </div>
                <div>
                  <dt>{t('battle.wins')}</dt>
                  <dd className="is-gold">{wins}</dd>
                </div>
                <div>
                  <dt>{t('battle.podiums')}</dt>
                  <dd className="is-info">{podiums}</dd>
                </div>
              </dl>
              <ul className="battle-history">
                {results.map((item) => {
                  const medal = item.score > 0 ? PODIUM[item.rank] : null;
                  const Icon = item.rank === 1 ? Trophy : Medal;
                  return (
                    <li key={item._id}>
                      <Link to={`/student/competition/${item._id}`}>
                        <span className={`battle-history-rank ${medal ? `is-${medal}` : ''}`}>
                          {medal ? <Icon size={26} /> : `#${item.rank || '—'}`}
                        </span>
                        <span className="battle-history-text">
                          <strong dir="auto">{item.title}</strong>
                          <small>
                            <bdi>{item.hostName}</bdi> ·{' '}
                            <bdi>{new Date(item.endedAt).toLocaleDateString(i18n.language)}</bdi>
                          </small>
                        </span>
                        <span className="battle-history-score">
                          <strong>
                            {item.score} / {item.questionsCount}
                          </strong>
                          <small>
                            <bdi>#{item.rank}</bdi>{' '}
                            {t('battle.ofPlayers', { count: item.participantsCount })}
                          </small>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default MyCompetitions;
