import React from 'react';
import { ArrowRight, Delete } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const MAX_LENGTH = 60;

/**
 * Answer box with a number pad. The pad only shows a minus, a point or a slash
 * when the competition needs one:
 *
 *   7 8 9        7 8 9 ⌫
 *   4 5 6        4 5 6 C
 *   1 2 3        1 2 3 −
 *   C 0 ⌫         0  . /
 *
 * Phones keep their own keyboard closed, except when there are questions that
 * are answered with a word.
 */
function AnswerKeypad({ value, onChange, onSubmit, keypad = {}, isLast }) {
  const { t } = useTranslation();
  const isTouch = window.matchMedia?.('(pointer: coarse)').matches;

  const press = (key) => {
    // The minus belongs in front, wherever it is pressed
    if (key === '-') onChange(value.startsWith('-') ? value.slice(1) : `-${value}`);
    else if (value.length < MAX_LENGTH) onChange(value + key);
  };
  const digit = (key) => ({ key, label: key, onPress: () => press(key) });
  const clear = {
    key: 'clear',
    label: 'C',
    name: t('battle.clear'),
    isClear: true,
    onPress: () => onChange(''),
  };
  const back = {
    key: 'back',
    label: <Delete size={22} />,
    name: t('battle.deleteLast'),
    isClear: true,
    onPress: () => onChange(value.slice(0, -1)),
  };
  const signs = [
    keypad.negative && { ...digit('-'), label: '−' },
    keypad.decimal && digit('.'),
    keypad.fraction && digit('/'),
  ].filter(Boolean);

  const rows = [
    ['7', '8', '9'],
    ['4', '5', '6'],
    ['1', '2', '3'],
  ].map((row) => row.map(digit));
  const keys = signs.length
    ? [
        ...rows[0],
        back,
        ...rows[1],
        clear,
        ...rows[2],
        signs[0],
        { ...digit('0'), span: 5 - signs.length },
        ...signs.slice(1),
      ]
    : [...rows.flat(), clear, digit('0'), back];

  return (
    <form
      className="battle-keypad"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <input
        className="battle-answer"
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        inputMode={keypad.text || !isTouch ? 'text' : 'none'}
        placeholder="?"
        aria-label={t('battle.yourAnswer')}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck="false"
        maxLength={MAX_LENGTH}
        dir="auto"
        autoFocus={!isTouch}
      />
      <div className={`battle-keys ${signs.length ? 'has-signs' : ''}`}>
        {keys.map(({ key, label, name, isClear, span, onPress }) => (
          <button
            key={key}
            type="button"
            className={`battle-key ${isClear ? 'is-clear' : ''}`}
            style={span && { gridColumn: `span ${span}` }}
            aria-label={name}
            onClick={onPress}
          >
            {label}
          </button>
        ))}
      </div>
      <button type="submit" className="battle-button is-wide" disabled={!value.trim()}>
        {isLast ? t('battle.submitAndFinish') : t('battle.next')}
        <ArrowRight size={18} />
      </button>
    </form>
  );
}

export default AnswerKeypad;
