import React, { useEffect, useMemo, useState } from 'react';
import { Search, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import getAllStudents from '../../../api/student/getAllStudents.api';

const classOf = (student) => student.class?.class || '';

/** The host's students with a tick each. Those who are in already are left out. */
function SummonStudents({ players, onSummon }) {
  const { t } = useTranslation();
  const [students, setStudents] = useState(null);
  const [selected, setSelected] = useState([]);
  const [search, setSearch] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    getAllStudents().then((list) => {
      if (isCurrent) setStudents(list);
    });
    return () => {
      isCurrent = false;
    };
  }, []);

  const shown = useMemo(() => {
    const isIn = new Set(players.map((player) => String(player.student?._id)));
    const words = search.trim().toLowerCase();
    return (students || [])
      .filter((student) => !isIn.has(String(student._id)))
      .filter((student) =>
        `${student.userName} ${student.email} ${classOf(student)}`.toLowerCase().includes(words),
      );
  }, [players, search, students]);

  const chosen = selected.filter((id) => shown.some((student) => student._id === id));
  const isAllChosen = shown.length > 0 && chosen.length === shown.length;

  const toggle = (id) =>
    setSelected((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));

  const summon = async () => {
    setIsBusy(true);
    await onSummon(chosen);
    setSelected([]);
    setIsBusy(false);
  };

  if (students?.length === 0) return null;
  return (
    <section className="battle-summon">
      <h3 className="battle-heading">{t('battle.host.summonTitle')}</h3>
      <p className="battle-muted">{t('battle.host.summonText')}</p>
      <div className="battle-summon-tools">
        <label className="battle-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('battle.host.searchStudents')}
          />
        </label>
        <button
          type="button"
          className="battle-button is-small is-quiet"
          disabled={shown.length === 0}
          onClick={() => setSelected(isAllChosen ? [] : shown.map((student) => student._id))}
        >
          {t(isAllChosen ? 'battle.host.selectNone' : 'battle.host.selectAll')}
        </button>
        <button
          type="button"
          className="battle-button is-small"
          disabled={chosen.length === 0 || isBusy}
          onClick={summon}
        >
          <UserPlus size={16} /> <bdi>{t('battle.host.summon', { count: chosen.length })}</bdi>
        </button>
      </div>
      {!students && <span className="battle-spinner is-small" />}
      {students && shown.length === 0 && (
        <p className="battle-muted">
          {t(search ? 'battle.host.nobodyFound' : 'battle.host.allIn')}
        </p>
      )}
      <ul className="battle-student-list">
        {shown.map((student) => (
          <li key={student._id}>
            <label>
              <input
                type="checkbox"
                checked={selected.includes(student._id)}
                onChange={() => toggle(student._id)}
              />
              <bdi>{student.userName}</bdi>
              {classOf(student) && <small dir="auto">{classOf(student)}</small>}
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default SummonStudents;
