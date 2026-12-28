import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

/**
 * A window on top of everything. It is put at the end of the document, because
 * inside the page the phone's bottom navigation would lie over it. Closes with
 * Escape and with a press on the dark area around it.
 */
function Overlay({ className = 'battle-theme battle-overlay', onClose, children }) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return createPortal(
    <div
      className={className}
      // Not onClick: selecting text and letting go outside the window is no wish to close it
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {children}
    </div>,
    document.body,
  );
}

export default Overlay;
