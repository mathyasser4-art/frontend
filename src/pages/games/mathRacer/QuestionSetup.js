import React from 'react';
import { useTranslation } from 'react-i18next';
import WorksheetPicker from '../../../components/worksheetPicker/WorksheetPicker';

const MAX_QUESTIONS = 100;

/** Which worksheet, and how many right answers it takes to reach the finish. */
function QuestionSetup({ worksheet, questionCount, onPick, onChangeCount, onPreview }) {
  const { t } = useTranslation();
  return (
    <div className="question-selector-container">
      <h3 className="qs-title">📚 {t('mathRacer.question_resource')}</h3>
      {worksheet ? (
        <div className="qs-selected-badge">
          <span>
            ✓ <strong dir="auto">{worksheet.name}</strong> (
            {t('battle.questionsCount', { count: worksheet.questions.length })})
          </span>
          <div className="qs-selected-actions">
            <button type="button" className="qs-btn-preview" onClick={onPreview}>
              👁️ {t('mathRacer.preview')}
            </button>
            <button type="button" className="qs-btn-change" onClick={() => onPick(null)}>
              {t('mathRacer.change')}
            </button>
          </div>
        </div>
      ) : (
        <div className="qs-dropdowns">
          <div className="qs-group">
            <WorksheetPicker
              onPick={onPick}
              selectClassName="qs-select"
              textClassName="qs-loading"
            />
          </div>
        </div>
      )}
      <label className="qs-count-row">
        <span className="qs-count-label">🎯 {t('mathRacer.number_of_questions')}</span>
        <input
          type="number"
          className="qs-count-input"
          min="1"
          max={MAX_QUESTIONS}
          value={questionCount}
          onChange={(event) =>
            onChangeCount(
              Math.min(MAX_QUESTIONS, Math.max(1, parseInt(event.target.value, 10) || 1)),
            )
          }
        />
      </label>
    </div>
  );
}

export default QuestionSetup;
