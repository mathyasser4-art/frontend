import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

/** Asks before something that can't be undone. */
function ConfirmDialog({ title, children, confirmLabel, isDanger = false, onConfirm, onCancel }) {
  const { t } = useTranslation();
  const cancelButton = useRef(null);

  useEffect(() => {
    cancelButton.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  return (
    <div className="battle-overlay" onClick={onCancel}>
      <div
        className="battle-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <h2>{title}</h2>
        {children && <div className="battle-dialog-text">{children}</div>}
        <div className="battle-dialog-buttons">
          <button type="button" className="battle-button is-quiet" ref={cancelButton} onClick={onCancel}>
            {t('battle.cancel')}
          </button>
          <button
            type="button"
            className={`battle-button ${isDanger ? 'is-danger' : ''}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
