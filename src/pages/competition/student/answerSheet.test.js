import { createAnswerSheet } from './answerSheet';

const KEY = 'answers-test';
const ok = { message: 'success' };

/** Lets everything that is waiting for an answer go on. */
const settle = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};

const setUp = (send) => {
  const onState = jest.fn();
  const onHandedIn = jest.fn();
  const onRefused = jest.fn();
  let time = 1000;
  const sheet = createAnswerSheet({
    send,
    storageKey: KEY,
    now: () => time,
    onState,
    onHandedIn,
    onRefused,
  });
  return { sheet, onState, onHandedIn, onRefused, setTime: (ms) => (time = ms) };
};

beforeEach(() => {
  jest.useFakeTimers();
  localStorage.clear();
});
afterEach(() => jest.useRealTimers());

test('sends one request at a time, always with every answer so far', async () => {
  const replies = [];
  const send = jest.fn(() => new Promise((resolve) => replies.push(resolve)));
  const { sheet, onState } = setUp(send);
  sheet.answer('q1', '5');
  sheet.answer('q2', '6');
  sheet.answer('q3', '7');
  expect(send).toHaveBeenCalledTimes(1);

  replies[0](ok);
  await settle();
  expect(send).toHaveBeenCalledTimes(2);
  expect(send.mock.calls[1][0].answers.map((item) => item.question)).toEqual(['q1', 'q2', 'q3']);
  replies[1](ok);
  await settle();
  expect(send).toHaveBeenCalledTimes(2);
  expect(onState).toHaveBeenLastCalledWith('saved');
});

test('tries again until the connection is back', async () => {
  const send = jest
    .fn()
    .mockResolvedValueOnce({ error: true })
    .mockResolvedValueOnce(null)
    .mockResolvedValue(ok);
  const { sheet, onState } = setUp(send);
  sheet.answer('q1', '5');
  await settle();
  expect(onState).toHaveBeenLastCalledWith('retrying');
  jest.advanceTimersByTime(700);
  await settle();
  jest.advanceTimersByTime(1500);
  await settle();
  expect(send).toHaveBeenCalledTimes(3);
  expect(onState).toHaveBeenLastCalledWith('saved');
});

test('a refresh without internet loses nothing', async () => {
  const offline = setUp(jest.fn().mockResolvedValue({ error: true }));
  offline.sheet.answer('q1', '5');
  offline.sheet.answer('q2', '6');
  offline.sheet.close();

  const send = jest.fn().mockResolvedValue(ok);
  const { sheet } = setUp(send);
  sheet.restore([{ question: 'q1', studentAnswer: '4' }]);
  await settle();
  expect(sheet.answers).toEqual({ q1: '5', q2: '6' });
  expect(send).toHaveBeenCalledTimes(1);
});

test('does not send again what the server has already', async () => {
  const send = jest.fn().mockResolvedValue(ok);
  const { sheet } = setUp(send);
  sheet.restore([{ question: 'q1', studentAnswer: '5' }]);
  sheet.answer('q1', ' 5 ');
  sheet.answer('q2', '   ');
  await settle();
  expect(send).not.toHaveBeenCalled();
});

test('handing in counts from the last answer and closes the sheet', async () => {
  const send = jest.fn().mockResolvedValue({ ...ok, finishedAt: 'server time' });
  const { sheet, onHandedIn, setTime } = setUp(send);
  sheet.answer('q1', '5');
  await settle();
  setTime(9000);
  sheet.handIn();
  expect(sheet.isOpen).toBe(false);
  sheet.answer('q1', '6');
  await settle();
  expect(send).toHaveBeenLastCalledWith({
    answers: [{ question: 'q1', studentAnswer: '5' }],
    finished: true,
    finishedAt: new Date(1000).toISOString(),
  });
  expect(onHandedIn).toHaveBeenCalledWith('server time');
  expect(localStorage.getItem(KEY)).toBeNull();
});

test('stops when the server takes no more answers', async () => {
  const send = jest.fn().mockResolvedValue({ message: 'Over', code: 'FINISHED' });
  const { sheet, onRefused } = setUp(send);
  sheet.answer('q1', '5');
  await settle();
  expect(onRefused).toHaveBeenCalledWith('FINISHED');
  sheet.answer('q2', '6');
  await settle();
  expect(send).toHaveBeenCalledTimes(1);
});
