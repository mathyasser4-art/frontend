import React from 'react';
import { useTranslation } from 'react-i18next';
import { isPicture, questionLine } from '../../competition/shared/questionText';

/** All questions of the worksheet with their answers, before the race. */
function QuestionPreview({ worksheet, onClose }) {
  const { t } = useTranslation();
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="question-inspector-modal"
        role="dialog"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="inspector-header">
          <div>
            <h3>📋 {t('mathRacer.preview')}</h3>
            <p>
              <strong dir="auto">{worksheet.name}</strong> (
              {t('battle.questionsCount', { count: worksheet.questions.length })})
            </p>
          </div>
          <button
            type="button"
            className="inspector-close-btn"
            aria-label={t('common.close')}
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        <div className="inspector-body">
          {worksheet.questions.map((question, index) => (
            <div key={question._id} className="inspector-question-card">
              <div className="card-top">
                <span className="q-number-badge">#{index + 1}</span>
              </div>
              <div className="q-content">
                {question.questionPic && <img src={question.questionPic} alt="" />}
                <p className="q-text-preview" dir="auto">
                  {questionLine(question.question)}
                </p>
                <div className="options-preview-chips">
                  {(question.wrongAnswer || [])
                    .filter((option) => !isPicture(option))
                    .map((option, place) => (
                      <span
                        key={option}
                        className={`opt-chip ${option === question.correctAnswer ? 'is-correct' : ''}`}
                      >
                        {String.fromCharCode(65 + place)}. {option}
                      </span>
                    ))}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="inspector-footer">
          <button type="button" className="btn-confirm-questions" onClick={onClose}>
            ✓ {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default QuestionPreview;
