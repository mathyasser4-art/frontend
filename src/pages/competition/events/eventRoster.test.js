import { buildWordDocument, groupByTeacher, isPast } from './eventRoster';

const DAY = 24 * 60 * 60 * 1000;
const mona = { _id: 't1', userName: 'Mona' };
const other = { _id: 't2', userName: 'Mona' };
const registrations = [
  { teacher: mona, student: { userName: 'Ali' } },
  { teacher: other, student: { userName: 'Sara' } },
  { teacher: mona, student: { userName: '<b>Omar</b>' } },
  { teacher: null, student: { userName: 'Nobody’s' } },
  { teacher: mona, student: null },
];

test('groups by teacher, also when two have the same name', () => {
  expect(groupByTeacher(registrations)).toEqual([
    { id: 't1', name: 'Mona', students: ['Ali', '<b>Omar</b>'] },
    { id: 't2', name: 'Mona', students: ['Sara'] },
  ]);
  expect(groupByTeacher()).toEqual([]);
});

test('a card stays open until the day after', () => {
  const now = Date.UTC(2027, 0, 10, 12);
  const on = (time) => ({ eventDate: new Date(time).toISOString() });
  expect(isPast(on(now - DAY / 2), now)).toBe(false);
  expect(isPast(on(now - 2 * DAY), now)).toBe(true);
  expect(isPast({}, now)).toBe(false);
});

test('names can not break the Word document', () => {
  const html = buildWordDocument({
    event: { title: 'Cup & <Cup>', registrations },
    schoolName: 'School',
    language: 'en',
    t: (key) => key,
  });
  expect(html).toContain('Cup &amp; &lt;Cup&gt;');
  expect(html).toContain('&lt;b&gt;Omar&lt;/b&gt;');
  expect(html).not.toContain('<b>Omar');
});
