import React, { useState } from 'react';
import { Dices, Timer, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { safeLocalStorage } from '../../../utils/safeStorage';
import soundEffects from '../../../utils/soundEffects';
import { questionLine } from '../../../utils/questionText';
import { MAX_QUESTIONS, pickQuestions, sizesFor } from './pickQuestions';

const MINUTES = [2, 3, 5, 10, 15];
const MAX_MINUTES = 120;
const MAX_TITLE = 120;
const OPTIONS_KEY = 'competition_options';

/** What the teacher chose last time. */
const savedOptions = () => {
  const standard = { shuffleQuestions: true, showAnswers: true };
  try {
    return { ...standard, ...JSON.parse(safeLocalStorage.getItem(OPTIONS_KEY)) };
  } catch (error) {
    return standard;
  }
};

/** The last step: name, time, number of questions, and a look at the questions. */
function DetailsStep({ suggestedTitle, questions, isCreating, error, onCreate }) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(suggestedTitle.slice(0, MAX_TITLE));
  const [minutes, setMinutes] = useState('5');
  const [picked, setPicked] = useState(() => questions.slice(0, MAX_QUESTIONS));
  const [options, setOptions] = useState(savedOptions);
  const [problem, setProblem] = useState(null);

  const sizes = sizesFor(questions.length);
  const seconds = Math.round(Number(minutes) * 60);
  const isTimeRight = seconds >= 60 && seconds <= MAX_MINUTES * 60;

  const pick = (size) => {
    soundEffects.playClick();
    setPicked(pickQuestions(questions, size));
  };

  const submit = (event) => {
    event.preventDefault();
    if (!title.trim()) setProblem(t('competitionWizard.needsTitle'));
    else if (!isTimeRight) setProblem(t('competitionWizard.needsTime', { max: MAX_MINUTES }));
    else if (picked.length === 0) setProblem(t('competitionWizard.needsQuestions'));
    else {
      setProblem(null);
      safeLocalStorage.setItem(OPTIONS_KEY, JSON.stringify(options));
      onCreate({
        title: title.trim(),
        timer: seconds,
        questions: picked.map((question) => question._id),
        ...options,
      });
    }
  };

  const option = (name) => (
    <label className="comp-option">
      <input
        type="checkbox"
        checked={options[name]}
        onChange={(event) => setOptions({ ...options, [name]: event.target.checked })}
      />
      <span>
        <strong>{t(`competitionWizard.${name}`)}</strong>
        <small>{t(`competitionWizard.${name}Text`)}</small>
      </span>
    </label>
  );

  return (
    <form className="comp-details" onSubmit={submit}>
      <div className="comp-form">
        <label className="comp-field">
          <span>{t('competitionWizard.competitionTitle')}</span>
          <input
            type="text"
            className="comp-input"
            value={title}
            maxLength={MAX_TITLE}
            placeholder={t('competitionWizard.titlePlaceholder')}
            onChange={(event) => setTitle(event.target.value)}
            dir="auto"
          />
        </label>

        <fieldset className="comp-field">
          <legend>
            <Timer size={14} /> {t('competitionWizard.minutes')}
          </legend>
          <div className="comp-chips">
            {MINUTES.map((value) => (
              <button
                key={value}
                type="button"
                className={`comp-chip ${Number(minutes) === value ? 'is-active' : ''}`}
                onClick={() => {
                  soundEffects.playClick();
                  setMinutes(String(value));
                }}
              >
                {value}
              </button>
            ))}
            <input
              type="number"
              className="comp-input is-short"
              value={minutes}
              min={1}
              max={MAX_MINUTES}
              step="any"
              inputMode="decimal"
              aria-label={t('competitionWizard.minutes')}
              onChange={(event) => setMinutes(event.target.value)}
            />
          </div>
          {isTimeRight && picked.length > 0 && (
            <small>
              {t('competitionWizard.perQuestion', { seconds: Math.round(seconds / picked.length) })}
            </small>
          )}
        </fieldset>

        {sizes.length > 1 && (
          <fieldset className="comp-field">
            <legend>
              <Dices size={14} /> {t('competitionWizard.howMany')}
            </legend>
            <div className="comp-chips">
              {sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  className={`comp-chip ${picked.length === size ? 'is-active' : ''}`}
                  onClick={() => pick(size)}
                >
                  {size === questions.length ? t('competitionWizard.all', { count: size }) : size}
                </button>
              ))}
            </div>
            <small>{t('competitionWizard.howManyText')}</small>
          </fieldset>
        )}

        {option('shuffleQuestions')}
        {option('showAnswers')}

        {(problem || error) && (
          <p className="comp-error" role="alert">
            ⚠️ {problem || error}
          </p>
        )}
        <button type="submit" className="comp-launch" disabled={isCreating}>
          {isCreating ? (
            <span className="comp-spinner" />
          ) : (
            t('competitionWizard.launchCompetition')
          )}
        </button>
      </div>

      <section className="comp-preview">
        <h3>
          {t('competitionWizard.questionsPreview')} ({picked.length})
        </h3>
        <ol>
          {picked.map((question, index) => (
            <li key={question._id}>
              <span className="comp-preview-number">{index + 1}</span>
              <span className="comp-preview-text">
                {question.questionPic && <img src={question.questionPic} alt="" />}
                <span dir="auto">
                  {questionLine(question.question) ||
                    (!question.questionPic && t('competitionWizard.graphicQuestion'))}
                </span>
              </span>
              <button
                type="button"
                className="comp-remove"
                aria-label={t('competitionWizard.removeQuestion', { number: index + 1 })}
                onClick={() => setPicked(picked.filter((item) => item !== question))}
              >
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ol>
      </section>
    </form>
  );
}

export default DetailsStep;
