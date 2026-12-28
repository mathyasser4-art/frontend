import React from 'react';
import { useTranslation } from 'react-i18next';
import RacerCar from './RacerCar';

/** The room before the race: who is there, the code, and the start button. */
function RaceLobby({
  room,
  myId,
  isLive,
  isDriving,
  isLinkCopied,
  onSwitchRole,
  onChangeQuestions,
  onCopyLink,
  onStart,
  onLeave,
}) {
  const { t } = useTranslation();
  const { role, code, status, racers, info } = room;
  const isHost = role === 'host';
  const hasDriver = racers.some((racer) => !racer.isSpectator);

  const waitingText = () => {
    if (!isLive) return t('mathRacer.connecting');
    if (status === 'notFound') return t('mathRacer.noSuchRoom', { code });
    if (status === 'connecting') return t('mathRacer.enteringRoster');
    return t('mathRacer.waitingHost');
  };

  return (
    <div className="racer-lobby-modal-backdrop">
      <div className="racer-lobby-panel">
        <div className="lobby-card-header">
          <h3>🏎️ {t('mathRacer.matchLobby')}</h3>
          {isLive && <span className="lobby-live-badge">🔴 LIVE</span>}
        </div>

        {info?.worksheetName && (
          <div className="lobby-selected-chapter-badge">
            <span>
              📄 <strong dir="auto">{info.worksheetName}</strong> · 🎯{' '}
              {t('battle.questionsCount', { count: info.questionCount })}
            </span>
            {isHost && (
              <button type="button" className="edit-qs-btn" onClick={onChangeQuestions}>
                ✏️ {t('mathRacer.change')}
              </button>
            )}
          </div>
        )}

        <div className="lobby-racers-section">
          <h4>
            👥 {t('mathRacer.connectedRacers')} ({racers.length})
          </h4>
          <div className="racers-lineup-grid">
            {racers.map((racer) => (
              <div key={racer.id} className="racer-player-card">
                <div className="racer-car-icon">
                  <RacerCar color={racer.color} />
                </div>
                <div className="racer-player-info">
                  <span className="player-name" dir="auto">
                    {racer.name}
                  </span>
                  {racer.isSpectator && (
                    <div className="host-role-badge">
                      <span>{t('mathRacer.spectatorMode')}</span>
                    </div>
                  )}
                </div>
                {isHost && racer.id === myId && (
                  <button type="button" className="switch-role-btn" onClick={onSwitchRole}>
                    🔄 {t(isDriving ? 'mathRacer.onlyWatch' : 'mathRacer.driveMyself')}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {isHost ? (
          <div className="lobby-host-controls">
            <div className="room-code-speedometer-card">
              <p className="code-label">{t('mathRacer.roomCode')}</p>
              <div className="code-digits-display">
                {code.split('').map((digit, index) => (
                  // Digits have no identity but their place
                  // eslint-disable-next-line react/no-array-index-key
                  <span key={index} className="digit-box">
                    {digit}
                  </span>
                ))}
              </div>
              <p className="or-divider">{t('mathRacer.or')}</p>
              <button type="button" className="copy-link-btn" onClick={onCopyLink} disabled={!code}>
                🔗 {t(isLinkCopied ? 'mathRacer.linkCopied' : 'mathRacer.copyLink')}
              </button>
            </div>
            {!isLive && <p role="status">{t('mathRacer.connecting')}</p>}
            <div className="lobby-action-buttons">
              <button
                type="button"
                className="start-race-btn-glow"
                onClick={onStart}
                disabled={!hasDriver || !code}
              >
                🚀 {t('mathRacer.start_race')}
              </button>
              <button type="button" className="cancel-lobby-btn" onClick={onLeave}>
                ✕ {t('common.cancel')}
              </button>
            </div>
          </div>
        ) : (
          <div className="lobby-guest-waiting">
            <div className="waiting-spinner">🏎️</div>
            <h3 role="status">{waitingText()}</h3>
            <button type="button" className="cancel-lobby-btn" onClick={onLeave}>
              ✕ {t('mathRacer.exitLobby')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default RaceLobby;
