import React from 'react';
import { ChevronRight, Swords } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { toMinutes } from '../../utils/serverClock';
import soundEffects from '../../utils/soundEffects';
import './CompetitionBanner.css';

/** Big links to competitions that are open right now. Nothing when there are none. */
function CompetitionBanner({ competitions }) {
  const { t } = useTranslation();
  if (competitions.length === 0) return null;

  return (
    <ul className="open-competitions">
      {competitions.map((item) => (
        <li key={item._id}>
          <Link
            to={item.path}
            className={`open-competition ${item.isRunning ? 'is-running' : ''}`}
            onClick={() => soundEffects.playClick()}
          >
            <Swords size={30} aria-hidden="true" />
            <span className="open-competition-text">
              <small>{t(item.isRunning ? 'battle.runningNow' : 'battle.openNow')}</small>
              <strong dir="auto">{item.title}</strong>
              <small>
                {item.hostName && (
                  <>
                    <bdi>{item.hostName}</bdi> ·{' '}
                  </>
                )}
                <bdi>{t('battle.questionsCount', { count: item.questionsCount })}</bdi> ·{' '}
                <bdi>{t('battle.minutes', { count: toMinutes(item.timer) })}</bdi>
              </small>
            </span>
            <span className="open-competition-join">
              {t(item.isRunning || item.isJoined ? 'battle.goBack' : 'battle.joinNow')}
              <ChevronRight size={18} aria-hidden="true" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default CompetitionBanner;
