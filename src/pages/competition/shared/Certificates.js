import React, { useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { getSchoolName } from '../../../utils/session';
import './Certificates.css';

const THEMES = {
  1: { name: 'gold', seal: '🏆' },
  2: { name: 'silver', seal: '🥈' },
  3: { name: 'bronze', seal: '🥉' },
};
const FINALIST = { name: 'finalist', seal: '✨' };

/** A long name gets smaller letters, so it stays on one line. */
const nameSize = (name) => (name.length > 32 ? 'is-very-long' : name.length > 20 ? 'is-long' : '');

function Certificate({ winner, competition, teacherName }) {
  const { t, i18n } = useTranslation();
  const theme = THEMES[winner.displayRank] || FINALIST;
  const name = winner.student?.userName || '';
  const isMasterminds = getSchoolName().toLowerCase() === 'masterminds';

  return (
    <article className={`certificate is-${theme.name}`} dir={i18n.dir()}>
      <div className="certificate-frame">
        <span className="certificate-corner" />
        <span className="certificate-corner" />
        <span className="certificate-corner" />
        <span className="certificate-corner" />

        <header>
          <img src="/logo.png" alt="Abacus Heroes" />
          <span>{t('certificate.championship')}</span>
          {isMasterminds ? (
            <img src="/img/masterminds_logo_certificate.png" alt="Masterminds" />
          ) : (
            <i />
          )}
        </header>

        <section>
          <p className="certificate-place">
            {t(`certificate.${theme.name}.place`, { rank: winner.displayRank })}
          </p>
          <h1>{t(`certificate.${theme.name}.title`)}</h1>
          <p className="certificate-presented">{t('certificate.presentedTo')}</p>
          <h2 className={`notranslate ${nameSize(name)}`} translate="no" dir="auto">
            {name}
          </h2>
          <hr />
          <p className="certificate-praise">{t(`certificate.${theme.name}.praise`)}</p>
          <p className="certificate-facts">
            {t('certificate.competition')}{' '}
            <strong className="notranslate" translate="no">
              <bdi>{competition.title}</bdi>
            </strong>{' '}
            · {t('certificate.score', { score: winner.score, total: competition.questionsCount })}
          </p>
        </section>

        <footer>
          <div>
            <span className="certificate-signature" dir="ltr">
              Abacus Heroes
            </span>
            <small>{t('certificate.academy')}</small>
          </div>
          <span className="certificate-seal">{theme.seal}</span>
          <div>
            <span className="certificate-signature notranslate" translate="no" dir="auto">
              {teacherName}
            </span>
            <small>
              {t(isMasterminds ? 'certificate.mastermindsHost' : 'certificate.teacher')}
            </small>
          </div>
        </footer>
        <time>
          {new Date(competition.endedAt || Date.now()).toLocaleDateString(i18n.language, {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </time>
      </div>
    </article>
  );
}

/**
 * Preview of certificates that can be printed, one on each page. It is put
 * next to the site in the document: when printing, the site itself is hidden.
 */
function Certificates({ winners, competition, teacherName, onClose }) {
  const { t } = useTranslation();

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    document.body.classList.add('has-certificates');
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.classList.remove('has-certificates');
    };
  }, [onClose]);

  return createPortal(
    <div
      className="certificates"
      role="dialog"
      aria-modal="true"
      aria-label={t('certificate.preview')}
    >
      {/* The paper size counts for the whole document, so only while this is open */}
      <style>{'@page { size: A4 landscape; margin: 0; }'}</style>
      <div className="certificates-bar">
        <strong>{t('certificate.preview')}</strong>
        <button type="button" onClick={() => window.print()}>
          <Printer size={18} />
          <bdi>{t('certificate.print', { count: winners.length })}</bdi>
        </button>
        <button type="button" className="is-quiet" onClick={onClose} aria-label={t('battle.close')}>
          <X size={20} />
        </button>
      </div>
      {winners.map((winner) => (
        <div key={winner._id} className="certificate-page">
          <Certificate winner={winner} competition={competition} teacherName={teacherName} />
        </div>
      ))}
    </div>,
    document.body,
  );
}

export default Certificates;
