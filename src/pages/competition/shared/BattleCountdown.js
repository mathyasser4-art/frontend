import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import soundEffects from '../../../utils/soundEffects';

/** Full screen 3 – 2 – 1 – Go!, at the same moment for everybody. */
function BattleCountdown({ step, message }) {
  const { t } = useTranslation();

  useEffect(() => {
    if (step !== null) soundEffects.playClick();
  }, [step]);

  return (
    <div className="battle-countdown" role="status">
      <span key={step} className={`battle-countdown-step ${step === 0 ? 'is-go' : ''}`}>
        {step === 0 ? t('battle.go') : step}
      </span>
      <p>{message}</p>
    </div>
  );
}

export default BattleCountdown;
