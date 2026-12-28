import React, { useEffect, useRef, useState } from 'react';
import { Swords, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { findCompetitionByCode } from '../../api/competition/competition.api';
import './JoinCompetition.css';
import OpenCompetitions from './OpenCompetitions';

const CODE_LENGTH = 6;

/** The window behind "Live Battles": tap an open competition, or type its code. */
function JoinCompetition({ onClose }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState(null);
  const [isLooking, setIsLooking] = useState(false);
  const input = useRef(null);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const join = async (event) => {
    event.preventDefault();
    setIsLooking(true);
    const result = await findCompetitionByCode(code);
    setIsLooking(false);
    if (result.message === 'success') {
      navigate(`/student/competition/${result.competition._id}`);
      return;
    }
    setError(result.code === 'NOT_FOUND' ? t('battle.join.wrongCode') : result.message);
    input.current?.focus();
  };

  return (
    <div
      className="join-competition"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-label={t('battle.join.title')}>
        <button type="button" className="join-close" onClick={onClose} aria-label={t('battle.close')}>
          <X size={20} />
        </button>
        <Swords size={40} aria-hidden="true" />
        <h2>{t('battle.join.title')}</h2>
        <p>{t('battle.join.text')}</p>
        <OpenCompetitions whenEmpty={<p className="join-none">{t('battle.join.none')}</p>} />
        <form onSubmit={join}>
          <input
            ref={input}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={CODE_LENGTH + 3}
            placeholder={t('battle.join.placeholder')}
            aria-label={t('battle.join.placeholder')}
            value={code}
            onChange={(event) => {
              setError(null);
              setCode(event.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH));
            }}
          />
          <button type="submit" disabled={code.length !== CODE_LENGTH || isLooking}>
            {t('battle.join.button')}
          </button>
        </form>
        {error && (
          <p className="join-error" role="alert">
            {error}
          </p>
        )}
        <Link to="/student/competitions">{t('battle.myResults')}</Link>
      </div>
    </div>
  );
}

export default JoinCompetition;
