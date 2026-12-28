import { COLORS, MARGIN, createPdf, fileName, loadArabicFont } from '../../../utils/pdfPrinter';

/** The lists behind the competition cards of a school: who sends which students. */

const DAY_MS = 24 * 60 * 60 * 1000;

/** Over since yesterday. On the day itself students can still be added. */
export const isPast = (event, now = Date.now()) =>
  Boolean(event.eventDate) && now - new Date(event.eventDate).getTime() > DAY_MS;

export const dateOf = (event, language) =>
  event.eventDate
    ? new Date(event.eventDate).toLocaleDateString(language, { dateStyle: 'medium' })
    : '';

/** [{ id, name, students: [name] }], by teacher. Two teachers may have the same name. */
export const groupByTeacher = (registrations = []) => {
  const groups = new Map();
  registrations.forEach(({ teacher, student }) => {
    if (!teacher || !student) return;
    const id = String(teacher._id);
    if (!groups.has(id)) groups.set(id, { id, name: teacher.userName, students: [] });
    groups.get(id).students.push(student.userName);
  });
  return [...groups.values()];
};

const escapeHtml = (text) =>
  String(text ?? '').replace(
    /[&<>"]/g,
    (sign) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[sign],
  );

/** A page that Word opens as a document. */
export const buildWordDocument = ({ event, schoolName, language, t }) => {
  const groups = groupByTeacher(event.registrations);
  const rows = groups
    .map(
      ({ name, students }) => `
        <tr><td colspan="2" class="teacher">${escapeHtml(name)} (${students.length})</td></tr>
        ${students
          .map((student, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(student)}</td></tr>`)
          .join('')}`,
    )
    .join('');
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40" dir="${language === 'ar' ? 'rtl' : 'ltr'}">
    <head><meta charset="utf-8"><title>${escapeHtml(event.title)}</title>
    <style>body{font-family:Arial,sans-serif}h1,h2,h3,p{text-align:center;margin:6px 0}h1{color:#2563eb}table{width:100%;border-collapse:collapse;margin-top:20px}td{padding:8px;border:1px solid #cbd5e1}.teacher{background:#f1f5f9;font-weight:bold;font-size:14pt}</style></head>
    <body><h1>ABACUS HEROES</h1><h2>${escapeHtml(schoolName)}</h2><h3>${escapeHtml(event.title)}</h3>
    <p>${escapeHtml(dateOf(event, language))} · ${t('competitionEvents.enrolled', { count: event.registrations?.length || 0 })}</p>
    <table>${rows || `<tr><td>${t('competitionEvents.nobodyYet')}</td></tr>`}</table></body></html>`;
};

export const buildPdf = ({ event, schoolName, language, t, arabicFont }) => {
  const { doc, print } = createPdf(arabicFont);
  print.banner(event.title, `ABACUS HEROES · ${schoolName}`, COLORS.dark);
  print.write(
    [
      dateOf(event, language),
      t('competitionEvents.enrolled', { count: event.registrations?.length || 0 }),
    ]
      .filter(Boolean)
      .join(' · '),
    MARGIN,
    print.y,
    { size: 11 },
  );
  print.y += 34;

  const groups = groupByTeacher(event.registrations);
  if (groups.length === 0) print.write(t('competitionEvents.nobodyYet'), MARGIN, print.y);
  groups.forEach(({ name, students }) => {
    print.table(
      [
        { label: String(students.length), x: MARGIN + 8, room: 36 },
        { label: name, x: MARGIN + 50, room: 420 },
      ],
      students.map((student, index) => [`${index + 1}.`, student]),
    );
  });
  return doc;
};

const download = (blob, name) => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
};

export const exportWord = (options) =>
  download(
    new Blob(['\ufeff', buildWordDocument(options)], { type: 'application/msword' }),
    fileName(options.event.title, 'doc'),
  );

export const exportPdf = async (options) =>
  buildPdf({ ...options, arabicFont: await loadArabicFont() }).save(
    fileName(options.event.title, 'pdf'),
  );
