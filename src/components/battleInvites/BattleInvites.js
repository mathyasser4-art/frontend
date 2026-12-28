import React, { useEffect, useState } from 'react';
import { Swords, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import live from '../../realtime/liveClient';
import { getRole, getToken } from '../../utils/session';
import soundEffects from '../../utils/soundEffects';
import './BattleInvites.css';

const SHOW_MS = 60 * 1000;
/** Next to homework only for a short time. The dashboard shows the competition as well. */
const SHOW_WHEN_BUSY_MS = 15 * 1000;
const isBattle = (path) => path.startsWith('/student/competition/');
/** Being thrown out of homework would cost an attempt: there it is only an invitation. */
const isBusy = (path) => path.startsWith('/student/assignment/');
/** In a game the invitation must not cover the buttons either. */
const isPlaying = (path) => path.startsWith('/student/games/');

/**
 * Tells students on any page that their teacher opened a competition, and
 * opens it at once when the teacher called them in.
 */
function BattleInvites() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [invitation, setInvitation] = useState(null);
  const isStudent = Boolean(getToken()) && getRole() === 'Student';
  const isInBattle = isBattle(pathname);
  const isWorking = isBusy(pathname);

  useEffect(() => {
    if (!isStudent) return undefined;
    const connection = live.followMe((event, data) => {
      const target = `/student/competition/${data.competitionId}`;
      const path = window.location.pathname;
      if (event === 'force-join-student') {
        if (path === target) return;
        if (isBusy(path)) setInvitation(data);
        else navigate(target);
      }
      if (event === 'battle-created' && !isBattle(path)) {
        soundEffects.playClick();
        setInvitation(data);
        // Pages that list the open competitions look again
        window.dispatchEvent(new CustomEvent('competitions-changed'));
      }
    });
    return connection.stop;
  }, [isStudent, navigate]);

  useEffect(() => {
    if (!invitation) return undefined;
    const timer = setTimeout(() => setInvitation(null), isWorking ? SHOW_WHEN_BUSY_MS : SHOW_MS);
    return () => clearTimeout(timer);
  }, [invitation, isWorking]);

  if (!invitation || isInBattle) return null;
  return (
    <aside
      className={`battle-invite ${isWorking || isPlaying(pathname) ? 'is-slim' : ''}`}
      role="alert"
    >
      <button
        type="button"
        className="battle-invite-close"
        onClick={() => setInvitation(null)}
        aria-label={t('battle.close')}
      >
        <X size={18} />
      </button>
      <p className="battle-invite-title">
        <Swords size={20} /> <bdi>{t('battle.inviteTitle')}</bdi>
      </p>
      <p>
        {invitation.teacherName && (
          <>
            <bdi>{invitation.teacherName}</bdi>
            <br />
          </>
        )}
        <strong dir="auto">{invitation.title}</strong>
      </p>
      <button
        type="button"
        className="battle-invite-join"
        onClick={() => {
          setInvitation(null);
          navigate(`/student/competition/${invitation.competitionId}`);
        }}
      >
        {t('battle.joinNow')}
      </button>
    </aside>
  );
}

export default BattleInvites;
