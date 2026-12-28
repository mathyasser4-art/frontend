import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import live from '../../realtime/liveClient';
import BattleInvites from './BattleInvites';

jest.mock('../../utils/soundEffects', () => ({
  __esModule: true,
  default: { playClick: () => {} },
}));

const INVITATION = { competitionId: 'c1', title: 'Friday Battle', teacherName: 'Mona' };
let tell;

const Path = () => <output>{useLocation().pathname}</output>;
const open = (path) => {
  window.history.pushState({}, '', path);
  render(
    <BrowserRouter>
      <BattleInvites />
      <Path />
    </BrowserRouter>,
  );
};
const page = () => screen.getByRole('status').textContent;

beforeEach(() => {
  localStorage.setItem('O_authWEB', 'token');
  localStorage.setItem('auth_role', 'Student');
  jest.spyOn(live, 'followMe').mockImplementation((onEvent) => {
    tell = (event) => act(() => onEvent(event, INVITATION));
    return { stop: () => {} };
  });
});
afterEach(() => {
  localStorage.clear();
  jest.restoreAllMocks();
});

test('shows an invitation and takes the student there', () => {
  open('/');
  tell('battle-created');
  expect(screen.getByRole('alert')).toHaveTextContent('Friday Battle');
  fireEvent.click(screen.getByRole('button', { name: /join/i }));
  expect(page()).toBe('/student/competition/c1');
  expect(screen.queryByRole('alert')).toBeNull();
});

test('opens the competition at once when the teacher calls', () => {
  open('/student/games-menu');
  tell('force-join-student');
  expect(page()).toBe('/student/competition/c1');
});

test('never throws anybody out of homework', () => {
  open('/student/assignment/a1');
  tell('force-join-student');
  expect(page()).toBe('/student/assignment/a1');
  expect(screen.getByRole('alert')).toHaveClass('is-slim');
});

test('stays quiet during a competition', () => {
  open('/student/competition/c2');
  tell('battle-created');
  expect(screen.queryByRole('alert')).toBeNull();
});

test('teachers are not asked', () => {
  localStorage.setItem('auth_role', 'Teacher');
  open('/');
  expect(live.followMe).not.toHaveBeenCalled();
});
