import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CloudOff, HelpCircle, Timer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatClock } from '../../../utils/serverClock';
import { getUserName } from '../../../utils/session';
import soundEffects from '../../../utils/soundEffects';
import { parseSum } from '../../../utils/questionText';
import QuestionView from '../shared/QuestionView';
import AnswerChoices from './AnswerChoices';
import AnswerKeypad from './AnswerKeypad';

/** The chosen answer stays visible for a moment before the next question. */
const SHOW_CHOICE_MS = 320;
const HURRY_SECONDS = 10;

const isChoice = (question) => ['MCQ', 'Graph'].includes(question.typeOfAnswer);

/** A long column of numbers stands next to the number pad on a phone, not above it. */
const LONG_SUM_ROWS = 5;
const isTall = (question) =>
  !isChoice(question) &&
  !question.questionPic &&
  (parseSum(question.question)?.length || 0) >= LONG_SUM_ROWS;

/** The next question without an answer after `from`, starting over at the end. */
export const nextOpenQuestion = (questions, answers, from) => {
  for (let step = 1; step <= questions.length; step++) {
    const index = (from + step) % questions.length;
    if (!answers[questions[index]._id]) return index;
  }
  return -1;
};

function StudentPlay({
  questions,
  answers,
  keypad,
  secondsLeft,
  saveState,
  onAnswer,
  onDraft,
  onFinish,
}) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(() => Math.max(0, nextOpenQuestion(questions, answers, -1)));
  const [draft, setDraft] = useState('');
  const leaving = useRef(null); // the short pause after choosing an answer
  const numbers = useRef(null);

  const question = questions[index];
  const answered = questions.filter((item) => answers[item._id]).length;
  const isLast = questions.every((item, i) => i === index || answers[item._id]);

  useEffect(() => () => clearTimeout(leaving.current), []);

  useEffect(() => {
    onDraft(question._id, isChoice(question) ? '' : draft);
  }, [draft, onDraft, question]);

  useEffect(() => {
    numbers.current?.children[index]?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  }, [index]);

  const show = useCallback(
    (next) => {
      clearTimeout(leaving.current);
      leaving.current = null;
      setIndex(next);
      setDraft(answers[questions[next]._id] || '');
    },
    [answers, questions],
  );

  const goOn = useCallback(
    (current) => {
      const next = nextOpenQuestion(questions, current, index);
      if (next === -1) {
        onFinish();
        return;
      }
      leaving.current = null;
      setIndex(next);
      setDraft('');
    },
    [index, onFinish, questions],
  );

  const choose = useCallback(
    (choice) => {
      // A second tap during the pause would answer the next question by accident
      if (leaving.current) return;
      soundEffects.playClick();
      const current = onAnswer(question._id, choice);
      leaving.current = setTimeout(() => goOn(current), SHOW_CHOICE_MS);
    },
    [goOn, onAnswer, question],
  );

  const submit = useCallback(() => {
    if (!draft.trim()) return;
    soundEffects.playClick();
    goOn(onAnswer(question._id, draft));
  }, [draft, goOn, onAnswer, question]);

  const jumpTo = (next) => {
    if (draft.trim() && !isChoice(question)) onAnswer(question._id, draft);
    show(next);
  };

  // A real keyboard: type the answer, or press 1–4 or A–D to choose
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target.classList?.contains('battle-answer')) return; // the box handles it

      if (isChoice(question)) {
        const choices = question.wrongAnswer?.length
          ? question.wrongAnswer
          : question.wrongPicAnswer;
        const place = '1234'.includes(event.key)
          ? Number(event.key) - 1
          : 'abcd'.indexOf(event.key.toLowerCase());
        if (event.key.length === 1 && place >= 0 && choices?.[place] !== undefined) {
          event.preventDefault();
          choose(choices[place]);
        }
        return;
      }
      if (/^[0-9.,/-]$/.test(event.key)) setDraft((text) => text + event.key);
      else if (event.key === 'Backspace') setDraft((text) => text.slice(0, -1));
      else if (event.key === 'Enter') {
        // Otherwise the pad key that was clicked last is "clicked" again
        event.preventDefault();
        submit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [choose, question, submit]);

  return (
    <main className="battle-play">
      <header className="battle-card battle-hud">
        <div className="battle-hud-row">
          <span
            className={`battle-pill ${secondsLeft !== null && secondsLeft <= HURRY_SECONDS ? 'is-hurry' : ''}`}
            role="timer"
          >
            <Timer size={16} /> {formatClock(secondsLeft)}
          </span>
          {saveState === 'retrying' && (
            <span className="battle-pill is-warning" role="status">
              <CloudOff size={16} /> {t('battle.reconnecting')}
            </span>
          )}
          <span className="battle-pill">
            <HelpCircle size={16} />
            <bdi>{t('battle.questionOf', { number: index + 1, total: questions.length })}</bdi>
          </span>
        </div>
        <div className="battle-progress">
          <span>{t('battle.solvedOf', { solved: answered, total: questions.length })}</span>
          <div className="battle-progress-road">
            <div style={{ width: `${(answered / questions.length) * 100}%` }}>
              <i>{getUserName().charAt(0).toUpperCase()}</i>
            </div>
          </div>
        </div>
      </header>

      <nav className="battle-numbers" ref={numbers} aria-label={t('battle.questions')}>
        {questions.map((item, i) => (
          <button
            key={item._id}
            type="button"
            className={`${i === index ? 'is-current' : ''} ${answers[item._id] ? 'is-answered' : ''}`}
            aria-current={i === index}
            onClick={() => jumpTo(i)}
          >
            {i + 1}
          </button>
        ))}
      </nav>

      <div className={`battle-board ${isTall(question) ? 'is-side' : ''}`}>
        <section className="battle-card battle-board-question">
          <QuestionView question={question} />
        </section>
        <section className="battle-card battle-board-answer">
          {isChoice(question) ? (
            <AnswerChoices question={question} selected={answers[question._id]} onChoose={choose} />
          ) : (
            <AnswerKeypad
              // A new box for every question, so the cursor is in it at once
              key={question._id}
              value={draft}
              onChange={setDraft}
              onSubmit={submit}
              keypad={keypad}
              isLast={isLast}
            />
          )}
        </section>
      </div>
    </main>
  );
}

export default StudentPlay;
