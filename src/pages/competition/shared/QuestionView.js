import React from 'react';
import { parseSum } from '../../../utils/questionText';

const LONG_TEXT = 60;
const MANY_ROWS = 6;

/** The question itself: a sum in a column, a text, and a picture if there is one. */
function QuestionView({ question }) {
  const rows = parseSum(question.question);
  const text = rows ? '' : String(question.question ?? '').trim();

  return (
    <div className="battle-question">
      {question.questionPic && (
        <img className="battle-question-picture" src={question.questionPic} alt="" />
      )}
      {rows && (
        <table className={`battle-sum ${rows.length > MANY_ROWS ? 'is-long' : ''}`} dir="ltr">
          <tbody>
            {rows.map((row, index) => (
              // Rows never move, their place is their identity
              // eslint-disable-next-line react/no-array-index-key
              <tr key={index}>
                <td className="battle-sum-sign">{row.sign}</td>
                <td className="battle-sum-value">{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {text && (
        <p
          className={`battle-question-text ${text.length > LONG_TEXT ? 'is-long' : ''}`}
          dir="auto"
        >
          {text}
        </p>
      )}
    </div>
  );
}

export default QuestionView;
