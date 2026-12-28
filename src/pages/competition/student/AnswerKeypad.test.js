import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import AnswerKeypad from './AnswerKeypad';

function Pad({ keypad, onSubmit = () => {} }) {
  const [value, setValue] = useState('');
  return <AnswerKeypad value={value} onChange={setValue} onSubmit={onSubmit} keypad={keypad} />;
}
const press = (...names) =>
  names.forEach((name) => fireEvent.click(screen.getByRole('button', { name })));
const answer = () => screen.getByRole('textbox').value;

test('types, deletes and clears', () => {
  render(<Pad />);
  press('1', '0', '7');
  expect(answer()).toBe('107');
  press('Delete the last digit');
  expect(answer()).toBe('10');
  press('Clear');
  expect(answer()).toBe('');
});

test('shows signs only when the questions need them', () => {
  const { unmount } = render(<Pad />);
  ['−', '.', '/'].forEach((name) => expect(screen.queryByRole('button', { name })).toBeNull());
  unmount();
  render(<Pad keypad={{ negative: true, decimal: true, fraction: true }} />);
  press('5', '−', '.', '2');
  expect(answer()).toBe('-5.2');
  press('−');
  expect(answer()).toBe('5.2');
});

test('sends only when there is an answer', () => {
  const onSubmit = jest.fn();
  render(<Pad onSubmit={onSubmit} />);
  const next = screen.getByRole('button', { name: /next/i });
  expect(next).toBeDisabled();
  press('3');
  fireEvent.click(next);
  expect(onSubmit).toHaveBeenCalledTimes(1);
});
