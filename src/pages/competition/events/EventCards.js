import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  Download,
  Edit2,
  FileText,
  Plus,
  Swords,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  createCompetitionEvent,
  deleteCompetitionEvent,
  getSchoolCompetitionEvents,
  updateCompetitionEvent,
} from '../../../api/competitionEvent/competitionEvent.api';
import { getUserName } from '../../../utils/session';
import ConfirmDialog from '../shared/ConfirmDialog';
import Overlay from '../shared/Overlay';
import '../shared/battle.css';
import './EventCards.css';
import { dateOf, exportPdf, exportWord, isPast } from './eventRoster';

/** A new card, or the changes to an old one. */
function CardForm({ event, onClose, onSaved }) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(event?.title || '');
  const [description, setDescription] = useState(event?.description || '');
  const [eventDate, setEventDate] = useState((event?.eventDate || '').slice(0, 10));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  const save = async (submit) => {
    submit.preventDefault();
    setIsSaving(true);
    const data = { title: title.trim(), description: description.trim(), eventDate };
    const result = event
      ? await updateCompetitionEvent(event._id, data)
      : await createCompetitionEvent(data);
    setIsSaving(false);
    if (result.message === 'success') onSaved();
    else setError(result.message);
  };

  return (
    <Overlay className="event-form" onClose={onClose}>
      <form onSubmit={save} role="dialog" aria-modal="true">
        <h3>{t(event ? 'competitionEvents.editTitle' : 'competitionEvents.publishModalTitle')}</h3>
        <label>
          {t('competitionEvents.compTitleLabel')}
          <input
            type="text"
            value={title}
            maxLength={120}
            required
            autoFocus
            dir="auto"
            onChange={(change) => setTitle(change.target.value)}
          />
        </label>
        <label>
          {t('competitionEvents.compDescLabel')}
          <textarea
            rows="4"
            value={description}
            dir="auto"
            placeholder={t('competitionEvents.descPlaceholder')}
            onChange={(change) => setDescription(change.target.value)}
          />
        </label>
        <label>
          {t('competitionEvents.eventDateLabel')}
          <input
            type="date"
            value={eventDate}
            onChange={(change) => setEventDate(change.target.value)}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <footer>
          <button type="button" className="is-quiet" onClick={onClose}>
            {t('competitionEvents.cancelBtn')}
          </button>
          <button type="submit" disabled={isSaving || !title.trim()}>
            {t(
              isSaving
                ? 'competitionEvents.saving'
                : event
                  ? 'common.save'
                  : 'competitionEvents.publishBtn',
            )}
          </button>
        </footer>
      </form>
    </Overlay>
  );
}

/** On the school's dashboard: its competition cards, and the lists of students for each. */
function EventCards() {
  const { t, i18n } = useTranslation();
  const [events, setEvents] = useState([]);
  const [error, setError] = useState(null);
  const [form, setForm] = useState(null); // { event } while the window is open
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(async () => {
    const result = await getSchoolCompetitionEvents();
    if (result.message === 'success') {
      setEvents(result.events);
      setError(null);
    } else setError(result.message);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const closeForm = useCallback(() => setForm(null), []);
  const stopDeleting = useCallback(() => setToDelete(null), []);

  const remove = async () => {
    const { _id } = toDelete;
    setToDelete(null);
    const result = await deleteCompetitionEvent(_id);
    if (result.message === 'success') load();
    else setError(result.message);
  };

  const save = async (exporter, event) => {
    try {
      await exporter({ event, schoolName: getUserName(), language: i18n.language, t });
    } catch (problem) {
      console.error('The list could not be exported:', problem);
      setError(t('battle.host.pdfFailed'));
    }
  };

  return (
    <section className="event-section">
      <header>
        <div>
          <h2>
            <Trophy color="#f59e0b" size={28} /> {t('competitionEvents.officialCardsTitle')}
          </h2>
          <p>{t('competitionEvents.officialCardsSubtitle')}</p>
        </div>
        <div className="event-section-buttons">
          <Link to="/teacher/competitions" className="is-violet">
            <Swords size={18} /> {t('battle.host.list')}
          </Link>
          <Link to="/teacher/competitions-hub" className="is-blue">
            {t('competitionEvents.viewTeacherHub')}
          </Link>
          <button type="button" className="is-green" onClick={() => setForm({ event: null })}>
            <Plus size={18} /> {t('competitionEvents.createCardBtn')}
          </button>
        </div>
      </header>

      {error && (
        <p className="event-section-error" role="alert">
          {error}
        </p>
      )}
      {events.length === 0 && !error && (
        <p className="event-section-empty">{t('competitionEvents.noCards')}</p>
      )}
      <ul>
        {events.map((event) => (
          <li key={event._id}>
            <div className="event-section-title">
              <h3 dir="auto">{event.title}</h3>
              <button
                type="button"
                aria-label={t('common.edit')}
                onClick={() => setForm({ event })}
              >
                <Edit2 size={16} color="#2563eb" />
              </button>
              <button
                type="button"
                aria-label={t('common.delete')}
                onClick={() => setToDelete(event)}
              >
                <Trash2 size={16} color="#dc2626" />
              </button>
            </div>
            {event.description && <p dir="auto">{event.description}</p>}
            <p className="event-section-facts">
              {event.eventDate && (
                <span>
                  <Calendar size={14} color="#f59e0b" /> {dateOf(event, i18n.language)}
                  {isPast(event) && ` (${t('competitionEvents.over')})`}
                </span>
              )}
              <span>
                <Users size={14} color="#2563eb" />
                <bdi>
                  {t('competitionEvents.enrolled', { count: event.registrations?.length || 0 })}
                </bdi>
              </span>
            </p>
            <div className="event-section-buttons">
              <button type="button" className="is-blue" onClick={() => save(exportWord, event)}>
                <FileText size={14} /> {t('competitionEvents.wordDoc')}
              </button>
              <button type="button" className="is-green" onClick={() => save(exportPdf, event)}>
                <Download size={14} /> {t('competitionEvents.pdfReport')}
              </button>
            </div>
          </li>
        ))}
      </ul>

      {form && (
        <CardForm
          event={form.event}
          onClose={closeForm}
          onSaved={() => {
            closeForm();
            load();
          }}
        />
      )}
      {toDelete && (
        <ConfirmDialog
          title={t('battle.host.askDeleteName', { title: toDelete.title })}
          confirmLabel={t('common.delete')}
          isDanger
          onConfirm={remove}
          onCancel={stopDeleting}
        >
          {t('competitionEvents.askDelete')}
        </ConfirmDialog>
      )}
    </section>
  );
}

export default EventCards;
