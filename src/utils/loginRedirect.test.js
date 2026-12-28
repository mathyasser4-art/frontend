import { rememberPage, takeRememberedPage } from './loginRedirect';

beforeEach(() => localStorage.clear());

test('brings a student back to the competition after login, once', () => {
  rememberPage('/student/competition/abc123');
  expect(takeRememberedPage()).toBe('/student/competition/abc123');
  expect(takeRememberedPage()).toBeNull();
});

test('never leads anywhere else', () => {
  ['https://example.com', '//example.com', '/student/competition/../../x', '/vip'].forEach(
    (path) => {
      rememberPage(path);
      expect(takeRememberedPage()).toBeNull();
    },
  );
});

test('forgets the page after some hours', () => {
  rememberPage('/student/competition/abc123');
  const later = Date.now() + 7 * 60 * 60 * 1000;
  jest.spyOn(Date, 'now').mockReturnValue(later);
  expect(takeRememberedPage()).toBeNull();
  Date.now.mockRestore();
});
