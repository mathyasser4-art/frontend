import React from 'react';
import { useTranslation } from 'react-i18next';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
/** Answers up to this length fit next to each other on a phone. */
const SHORT = 8;

/** Buttons with the possible answers, as text or as pictures. */
function AnswerChoices({ question, selected, onChoose }) {
  const { t } = useTranslation();
  const isGraph = question.typeOfAnswer === 'Graph';
  const choices = (isGraph ? question.wrongPicAnswer : question.wrongAnswer) || [];
  const isShort = !isGraph && choices.every((choice) => String(choice).length <= SHORT);

  return (
    <div className={`battle-choices ${isGraph ? 'is-pictures' : ''} ${isShort ? 'is-short' : ''}`}>
      <h3>{t('battle.chooseAnswer')}</h3>
      {choices.map((choice, index) => {
        const isSelected = selected === String(choice).trim();
        return (
          <button
            key={choice}
            type="button"
            className={`battle-choice ${isSelected ? 'is-selected' : ''}`}
            aria-pressed={isSelected}
            onClick={() => onChoose(choice)}
          >
            <span className="battle-choice-letter">{LETTERS[index]}</span>
            {isGraph ? (
              <img src={choice} alt={t('battle.pictureChoice', { letter: LETTERS[index] })} />
            ) : (
              <span dir="auto">{choice}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default AnswerChoices;
