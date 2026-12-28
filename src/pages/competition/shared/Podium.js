import React from 'react';
import { Award, Trophy } from 'lucide-react';
import { useTranslation } from 'react-i18next';

// Shown left to right: second, first, third
const SPOTS = [
  { place: 2, color: 'silver' },
  { place: 1, color: 'gold' },
  { place: 3, color: 'bronze' },
];

function Podium({ winners }) {
  const { t } = useTranslation();
  if (winners.length === 0) {
    return <p className="battle-no-podium">{t('battle.noWinners')}</p>;
  }
  return (
    <div className="battle-podium">
      {SPOTS.filter(({ place }) => winners[place - 1]).map(({ place, color }) => {
        const player = winners[place - 1];
        const name = player.student?.userName || '';
        const Medal = place === 1 ? Trophy : Award;
        return (
          <div key={place} className={`battle-podium-spot is-${color}`}>
            <Medal className="battle-podium-medal" />
            <span className="battle-avatar">{name.charAt(0).toUpperCase()}</span>
            <strong dir="auto" title={name}>
              {name}
            </strong>
            <small>{t('battle.points', { count: player.score })}</small>
            <div className="battle-podium-block">{place}</div>
          </div>
        );
      })}
    </div>
  );
}

export default Podium;
