import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import WorksheetPicker from './WorksheetPicker';
import './WorksheetChoice.css';

/** The worksheet a game is played with. The page that opens the game can send one along. */
export const useGameWorksheet = () => {
  const { state } = useLocation();
  return useState(() =>
    state?.customQuestions?.length
      ? { name: state.chapterName || '', questions: state.customQuestions }
      : null,
  );
};

/**
 * First step of a game: the lists to choose a worksheet from, or the chosen one
 * with a button to change it. `color` is the main colour of the game.
 */
function WorksheetChoice({ worksheet, onChange, color }) {
  const { t } = useTranslation();
  return (
    <div className="worksheet-choice" style={{ '--choice-color': color }}>
      {worksheet ? (
        <div className="worksheet-choice-chosen">
          <p>
            ✓ <strong dir="auto">{worksheet.name}</strong> (
            {t('battle.questionsCount', { count: worksheet.questions.length })})
          </p>
          <button type="button" onClick={() => onChange(null)}>
            {t('mathRacer.change')}
          </button>
        </div>
      ) : (
        <WorksheetPicker onPick={onChange} />
      )}
    </div>
  );
}

export default WorksheetChoice;
