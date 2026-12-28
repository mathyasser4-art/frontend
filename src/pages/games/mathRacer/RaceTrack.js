import React from 'react';
import { useTranslation } from 'react-i18next';
import RacerCar from './RacerCar';

export const RACE_LENGTH = 200;
const CAMERA_AT = 20; // percent from the left where the own car stays
const ZOOM = 0.6;

const onScreen = (distance, camera) => CAMERA_AT + (distance - camera) * ZOOM;

/** The road with one lane for every car. The camera drives along with `camera`. */
function RaceTrack({ cars, camera, myId, feedback, isMoving }) {
  const { t } = useTranslation();
  return (
    <div className={`track-container ${isMoving ? 'is-moving' : ''}`}>
      <div className="sky-bg" />
      <div className="mountains-bg" />
      <div className="trees-bg" />
      <div className="road">
        <div
          className="finish-line-container"
          style={{ left: `${onScreen(RACE_LENGTH, camera)}%` }}
        >
          <div className="finish-pole left-pole">
            <div className="finish-flag">🏁</div>
          </div>
          <div className="finish-banner">{t('mathRacer.finishLine')}</div>
          <div className="finish-pole right-pole">
            <div className="finish-flag">🏁</div>
          </div>
          <div className="finish-line-checkered" />
        </div>
        {cars.map((car) => {
          const isMe = car.id === myId;
          const left = Math.max(-20, Math.min(90, onScreen(car.distance, camera)));
          const mood = { correct: 'accelerating', wrong: 'stalling' }[isMe ? feedback : null] || '';
          return (
            <div key={car.id} className={`lane ${isMe ? 'player-lane' : ''}`}>
              <div className="lane-marker" />
              <div
                className={`racer-car ${isMe ? 'player-car' : 'bot-car'} ${mood}`}
                style={{ left: `${left}%` }}
              >
                <RacerCar
                  color={car.color}
                  name={car.name}
                  isBoosting={isMe ? feedback === 'correct' : Boolean(car.isBoosting)}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default RaceTrack;
