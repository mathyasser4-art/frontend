import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '-', '0', '.'];

function TypedAnswer({ onAnswer, isWaiting }) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const isTouch = window.matchMedia?.('(pointer: coarse)').matches;

  return (
    <form
      className="racer-essay-input-container"
      onSubmit={(event) => {
        event.preventDefault();
        if (!text.trim() || isWaiting) return;
        onAnswer(text);
        setText('');
      }}
    >
      <div className="racer-essay-input-row">
        <input
          type="text"
          className="racer-essay-input"
          value={text}
          onChange={(event) => setText(event.target.value)}
          // The number pad below is enough: the phone's own keyboard would cover the race
          inputMode={isTouch ? 'none' : 'text'}
          placeholder={t('battle.yourAnswer')}
          autoComplete="off"
          autoFocus={!isTouch}
        />
        <button type="submit" className="racer-essay-submit-btn">
          OK
        </button>
      </div>
      <div className="racer-keypad">
        {KEYS.map((key) => (
          <button
            key={key}
            type="button"
            className="racer-keypad-btn digit"
            onClick={() => setText(text + key)}
          >
            {key}
          </button>
        ))}
        <button
          type="button"
          className="racer-keypad-btn clear"
          style={{ gridColumn: '1 / -1' }}
          aria-label={t('battle.deleteLast')}
          onClick={() => setText(text.slice(0, -1))}
        >
          ⌫
        </button>
      </div>
    </form>
  );
}

/** The question the racer has to answer now. */
function RaceProblem({ problem, total, feedback, onAnswer }) {
  const { t } = useTranslation();
  const isGraph = problem.type === 'Graph';

  // 1–4 or A–D on a real keyboard choose an answer
  useEffect(() => {
    if (problem.type === 'Essay') return undefined;
    const onKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return;
      const place = '1234'.includes(event.key)
        ? Number(event.key) - 1
        : 'abcd'.indexOf(event.key.toLowerCase());
      if (problem.options[place] !== undefined) onAnswer(problem.options[place]);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onAnswer, problem]);

  return (
    <div className={`problem-container side-by-side ${feedback || ''} ${problem.type || ''}`}>
      <div className="racer-question-section">
        <div className="racer-question-badge-bar">
          <span className="racer-q-counter-pill">
            🏁 {t('battle.questionOf', { number: problem.number, total })}
          </span>
        </div>
        {problem.picture && (
          <div className="racer-question-image-wrapper">
            <img src={problem.picture} alt="" className="racer-question-image" />
          </div>
        )}
        {problem.rows ? (
          <div className="racer-abacus-grid-view">
            <table className="racer-abacus-display-table" dir="ltr">
              <tbody>
                {problem.rows.map((row, index) => (
                  // Rows never move, their place is their identity
                  // eslint-disable-next-line react/no-array-index-key
                  <tr key={index}>
                    <td className="op-cell">{row.sign}</td>
                    <td className="val-cell">{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="problem-text" dir="auto" style={{ whiteSpace: 'pre-wrap' }}>
            {problem.text}
          </div>
        )}
      </div>

      <div className="racer-answer-section">
        {problem.type === 'Essay' ? (
          <TypedAnswer onAnswer={onAnswer} isWaiting={Boolean(feedback)} />
        ) : (
          <div className={isGraph ? 'math-racer-graph-options' : 'math-racer-options'}>
            {problem.options.map((option, index) => (
              <button
                key={option}
                type="button"
                className={isGraph ? 'racer-graph-option-btn' : 'racer-option-btn'}
                onClick={(event) => {
                  event.currentTarget.blur();
                  onAnswer(option);
                }}
              >
                {isGraph ? (
                  <img src={option} alt={t('battle.pictureChoice', { letter: 'ABCDEF'[index] })} />
                ) : (
                  option
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default RaceProblem;
