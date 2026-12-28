import React, { useCallback, useState } from 'react';
import { Check, Copy, Maximize, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useTranslation } from 'react-i18next';
import { copyText } from '../../../utils/copyText';
import Overlay from '../shared/Overlay';

const spaced = (code) => `${code.slice(0, 3)} ${code.slice(3)}`;

/** Three ways in: scan, type the code, or open the link. Can fill the projector. */
function InviteBox({ competitionId, code }) {
  const { t } = useTranslation();
  const [isCopied, setIsCopied] = useState(false);
  const [isBig, setIsBig] = useState(false);
  const makeSmall = useCallback(() => setIsBig(false), []);
  const link = `${window.location.origin}/student/competition/${competitionId}`;

  const copy = async () => {
    if (await copyText(link)) {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
    }
  };

  return (
    <section className="battle-invite-box">
      <div className="battle-qr">
        <QRCodeSVG value={link} size={132} marginSize={2} title={t('battle.host.scan')} />
      </div>
      <div className="battle-invite-ways">
        {code && (
          <p>
            <small>{t('battle.host.code')}</small>
            <strong className="battle-code">{spaced(code)}</strong>
          </p>
        )}
        <small>{t('battle.host.howToJoin')}</small>
        <div className="battle-actions is-start">
          <button type="button" className="battle-button is-small" onClick={copy}>
            {isCopied ? <Check size={16} /> : <Copy size={16} />}
            {t(isCopied ? 'battle.host.copied' : 'battle.host.copyLink')}
          </button>
          <button
            type="button"
            className="battle-button is-small is-quiet"
            onClick={() => setIsBig(true)}
          >
            <Maximize size={16} /> {t('battle.host.showBig')}
          </button>
        </div>
      </div>

      {isBig && (
        <Overlay className="battle-theme battle-big-invite" onClose={makeSmall}>
          <button
            type="button"
            className="battle-icon-button"
            aria-label={t('battle.close')}
            onClick={makeSmall}
          >
            <X size={28} />
          </button>
          <QRCodeSVG value={link} size={420} marginSize={2} />
          {code && <strong className="battle-code">{spaced(code)}</strong>}
          <p>{t('battle.host.howToJoin')}</p>
        </Overlay>
      )}
    </section>
  );
}

export default InviteBox;
