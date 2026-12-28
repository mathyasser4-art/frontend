import React from 'react';
import { Check, Minus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { isPicture, questionLine } from '../../../utils/questionText';

function Answer({ value }) {
  const { t } = useTranslation();
  if (!value) return <span className="battle-muted">—</span>;
  if (isPicture(value)) return <img src={value} alt={t('battle.pictureAnswer')} />;
  return <bdi>{value}</bdi>;
}

/** Every question with the own answer and the right one, to learn from. */
function AnswerReview({ items }) {
  const { t } = useTranslation();
  return (
    <section>
      <h3 className="battle-heading">{t('battle.reviewTitle')}</h3>
      <ol className="battle-review">
        {items.map((item, index) => {
          const state = item.isCorrect ? 'right' : item.studentAnswer ? 'wrong' : 'open';
          const Icon = { right: Check, wrong: X, open: Minus }[state];
          return (
            // The list never changes, so the place is a safe key
            // eslint-disable-next-line react/no-array-index-key
            <li key={index} className={`is-${state}`}>
              <span className="battle-review-mark">
                <Icon size={18} aria-label={t(`battle.${state}`)} />
              </span>
              <div className="battle-review-question">
                {item.questionPic && <img src={item.questionPic} alt="" />}
                <span dir="auto">{questionLine(item.question)}</span>
              </div>
              <div className="battle-review-answers">
                {state !== 'right' && (
                  <span>
                    <small>{t('battle.yourAnswer')}</small> <Answer value={item.studentAnswer} />
                  </span>
                )}
                <span className="battle-review-correct">
                  <small>{t('battle.rightAnswer')}</small> <Answer value={item.correctAnswer} />
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export default AnswerReview;
