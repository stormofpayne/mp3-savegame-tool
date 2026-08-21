import React, { useState } from 'react';
import { X, ExternalLink, Download } from 'lucide-react';

const PLUGIN_URL = import.meta.env.VITE_PLUGIN_URL || 'mp3keydump.asi';

export default function PluginModal({ onClose }) {
  const [closing, setClosing] = useState(false);

  const close = () => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(onClose, 200); // let the exit animation play before unmount
  };

  return (
    <div className={`modal-veil ${closing ? 'closing' : ''}`} onClick={close}>
      <div className={`modal-card ${closing ? 'closing' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="p-4">
          <div className="d-flex justify-content-between align-items-start mb-2">
            <h3 className="glitch" data-text="Get the secret key" style={{ fontSize: '1.5rem' }}>
              Get the secret key
            </h3>
            <button className="btn-ghost" onClick={close} aria-label="Close"><X size={16} /></button>
          </div>

          <p className="lede text-start mb-3" style={{ maxWidth: '100%' }}>
            Your secret key is a per-account value the game keeps only in memory while it
            runs. A tiny plugin reads it once and writes it to a text file next to the
            game. You only need to do this a single time.
          </p>

          <ol className="steps mb-3">
            <li>
              <div>
                Install the <b>Ultimate ASI Loader</b>: download the 32-bit{' '}
                <code>dinput8.dll</code> and drop it into your Max&nbsp;Payne&nbsp;3 game
                folder (the one with <code>MaxPayne3.exe</code>).
                <div className="mt-2">
                  <a className="linklike" href="https://github.com/ThirteenAG/Ultimate-ASI-Loader/releases"
                     target="_blank" rel="noreferrer">Ultimate ASI Loader releases <ExternalLink size={13} /></a>
                </div>
              </div>
            </li>
            <li>
              <div>
                Download the key-dump plugin and place <code>mp3keydump.asi</code> in the
                same game folder.
                <div className="mt-2">
                  <a className="btn-gold btn btn-sm" href={PLUGIN_URL} download>
                    <Download size={15} /> Download plugin (.asi)
                  </a>
                </div>
              </div>
            </li>
            <li>
              <div>
                Launch Max&nbsp;Payne&nbsp;3 once and let it reach the main menu, signed in
                to the Social Club. The plugin captures the key the moment your profile loads.
              </div>
            </li>
            <li>
              <div>
                Open the file <code>mp3_secret_key.txt</code> that appeared in the game folder
                and copy the value after <code>account =</code>.
              </div>
            </li>
            <li>
              <div>Paste that 64-character value into the box and continue.</div>
            </li>
          </ol>

          <div className="text-end mt-4">
            <button className="btn-gold btn" onClick={close}>Got it</button>
          </div>
        </div>
      </div>
    </div>
  );
}
