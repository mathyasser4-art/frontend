import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle, Search, Trophy, Users, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  getSchoolCompetitionEvents,
  registerStudentsForEvent,
} from '../../../api/competitionEvent/competitionEvent.api';
import getAllStudents from '../../../api/student/getAllStudents.api';
import MobileNav from '../../../components/mobileNav/MobileNav';
import Navbar from '../../../components/navbar/Navbar';
import { getUserId } from '../../../utils/session';
import soundEffects from '../../../utils/soundEffects';
import Overlay from '../shared/Overlay';
import './EventHub.css';
import { dateOf, isPast } from './eventRoster';

const NOTICE_MS = 5000;

const mine = (event) =>
  (event.registrations || []).filter((item) => String(item.teacher?._id) === getUserId());

/** The window with all students of the teacher, to tick those who take part. */
function StudentPicker({ event, students, onClose, onSaved }) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState(() =>
    mine(event).map((item) => String(item.student._id)),
  );
  const [search, setSearch] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  const words = search.trim().toLowerCase();
  const shown = students.filter((student) =>
    `${student.userName} ${student.email}`.toLowerCase().includes(words),
  );
  const shownIds = shown.map((student) => String(student._id));
  const isAllShown = shownIds.length > 0 && shownIds.every((id) => selected.includes(id));

  const toggle = (id) =>
    setSelected((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));

  // Only touches the students on the screen; who is hidden by the search stays as he was
  const toggleShown = () => {
    soundEffects.playClick();
    setSelected((list) => {
      const hidden = list.filter((id) => !shownIds.includes(id));
      return isAllShown ? hidden : [...hidden, ...shownIds];
    });
  };

  const save = async () => {
    soundEffects.playClick();
    setIsSaving(true);
    const result = await registerStudentsForEvent(event._id, selected);
    setIsSaving(false);
    if (result.message === 'success') onSaved(result.event);
    else setError(result.message);
  };

  return (
    <Overlay className="event-picker" onClose={onClose}>
      <div role="dialog" aria-modal="true" aria-label={event.title}>
        <header>
          <div>
            <h2 dir="auto">{event.title}</h2>
            <p>{t('competitionEvents.modalSubtitle')}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={t('common.close')}>
            <X size={20} />
          </button>
        </header>
        <div className="event-picker-tools">
          <label>
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              placeholder={t('competitionEvents.searchStudents')}
              value={search}
              onChange={(change) => setSearch(change.target.value)}
            />
          </label>
          <button type="button" onClick={toggleShown} disabled={shown.length === 0}>
            {t(isAllShown ? 'competitionEvents.deselectAll' : 'competitionEvents.selectAll')}
          </button>
        </div>
        {shown.length === 0 && (
          <p className="event-empty">{t('competitionEvents.noStudents')}</p>
        )}
        <ul>
          {shown.map((student) => {
            const id = String(student._id);
            return (
              <li key={id}>
                <label className={selected.includes(id) ? 'is-selected' : ''}>
                  <input
                    type="checkbox"
                    checked={selected.includes(id)}
                    onChange={() => toggle(id)}
                  />
                  <span dir="auto">{student.userName}</span>
                </label>
              </li>
            );
          })}
        </ul>
        {error && (
          <p className="event-error" role="alert">
            {error}
          </p>
        )}
        <footer>
          <span>{t('competitionEvents.selectedCount', { count: selected.length })}</span>
          <button type="button" className="event-main-button" onClick={save} disabled={isSaving}>
            {t(isSaving ? 'competitionEvents.saving' : 'competitionEvents.submitSelection')}
          </button>
        </footer>
      </div>
    </Overlay>
  );
}

/** /teacher/competitions-hub: the school's competition cards, to register students for. */
function EventHub() {
  const { t, i18n } = useTranslation();
  const [events, setEvents] = useState(null);
  const [students, setStudents] = useState([]);
  const [error, setError] = useState(null);
  const [openEvent, setOpenEvent] = useState(null);
  const [notice, setNotice] = useState(null);
  const closePicker = useCallback(() => setOpenEvent(null), []);

  useEffect(() => {
    let isCurrent = true;
    Promise.all([getSchoolCompetitionEvents(), getAllStudents()]).then(([result, list]) => {
      if (!isCurrent) return;
      setStudents(list);
      if (result.message === 'success') {
        // Coming ones first, those that are over at the end
        setEvents([...result.events].sort((a, b) => isPast(a) - isPast(b)));
      } else setError(result.message);
    });
    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <div className="event-hub">
      <MobileNav />
      <Navbar />
      <main>
        <h1>{t('competitionEvents.hubTitle')}</h1>
        <p>{t('competitionEvents.hubSubtitle')}</p>
        {notice && (
          <p className="event-notice" role="status">
            ✓ {notice}
          </p>
        )}
        {error && (
          <p className="event-error" role="alert">
            {error}
          </p>
        )}
        {!events && !error && <p className="event-empty">{t('common.loading')}</p>}
        {events?.length === 0 && (
          <div className="event-empty">
            <Trophy size={48} color="#fbbf24" />
            <p>{t('competitionEvents.noEventsMessage')}</p>
          </div>
        )}
        <ul className="event-cards">
          {(events || []).map((event) => {
            const count = mine(event).length;
            const isOver = isPast(event);
            return (
              <li key={event._id} className={isOver ? 'is-over' : ''}>
                <span className="event-badge">
                  {t(isOver ? 'competitionEvents.over' : 'competitionEvents.officialCardBadge')}
                </span>
                <h2 dir="auto">{event.title}</h2>
                {event.description && <p dir="auto">{event.description}</p>}
                <div className="event-facts">
                  {event.eventDate && (
                    <span>
                      <Calendar size={15} color="#fbbf24" /> {dateOf(event, i18n.language)}
                    </span>
                  )}
                  <span>
                    <Users size={15} color="#38bdf8" />
                    <bdi>
                      {t('competitionEvents.enrolled', { count: event.registrations?.length || 0 })}
                    </bdi>
                  </span>
                  {count > 0 && (
                    <span className="is-mine">
                      <bdi>✓ {t('competitionEvents.mine', { count })}</bdi>
                    </span>
                  )}
                </div>
                {!isOver && (
                  <button
                    type="button"
                    className="event-main-button"
                    onClick={() => {
                      soundEffects.playClick();
                      setOpenEvent(event);
                    }}
                  >
                    <CheckCircle size={16} /> {t('competitionEvents.selectStudentsBtn')}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </main>
      {openEvent && (
        <StudentPicker
          event={openEvent}
          students={students}
          onClose={closePicker}
          onSaved={(saved) => {
            setEvents((list) => list.map((item) => (item._id === saved._id ? saved : item)));
            setNotice(t('competitionEvents.saved', { title: saved.title }));
            closePicker();
          }}
        />
      )}
    </div>
  );
}

export default EventHub;
