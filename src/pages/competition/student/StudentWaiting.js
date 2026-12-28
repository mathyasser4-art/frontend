import React from 'react';
import { CheckCircle, CloudOff, Loader } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatClock } from '../../../utils/serverClock';

/** After handing in, until everybody is done or the time is up. */
function StudentWaiting({ isSaved, saveState, secondsLeft, finishedCount }) {
  const { t } = useTranslation();
  const isTimeUp = secondsLeft === 0;
  const Icon = isSaved ? CheckCircle : saveState === 'retrying' ? CloudOff : Loader;

  return (
    <main className="battle-center">
      <div className="battle-card battle-waiting" role="status">
        <Icon size={56} className={`battle-waiting-icon ${isSaved ? 'is-done' : ''}`} />
        <h1>{isTimeUp ? t('battle.timeIsUp') : t('battle.handedIn')}</h1>
        <p>
          {!isSaved
            ? t(saveState === 'retrying' ? 'battle.savingAgain' : 'battle.savingAnswers')
            : t(isTimeUp ? 'battle.resultsInAMoment' : 'battle.waitForOthers')}
        </p>
        {!isTimeUp && (
          <div className="battle-waiting-facts">
            {finishedCount?.of > 0 && (
              <div>
                <strong>
                  {finishedCount.done} / {finishedCount.of}
                </strong>
                <span>{t('battle.playersDone')}</span>
              </div>
            )}
            <div>
              <strong>{formatClock(secondsLeft)}</strong>
              <span>{t('battle.timeRemaining')}</span>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default StudentWaiting;
