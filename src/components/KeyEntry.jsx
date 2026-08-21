import React, { useState } from 'react';
import { KeyRound } from 'lucide-react';
import PluginModal from './PluginModal.jsx';
import { looksLikeKey } from '../lib/mp3.js';

export default function KeyEntry({ initialKey, onContinue }) {
  const [value, setValue] = useState(initialKey || '');
  const [showModal, setShowModal] = useState(false);
  const clean = value.replace(/[^0-9a-fA-F]/g, '');
  const valid = looksLikeKey(value);

  return (
    <div className="screen">
      <div className="text-center">
        <h1 className="glitch title-xl" data-text="MP3 Save Toolkit">MP3 Save Toolkit</h1>
        <p className="lede mt-3">
          Decrypt your Max Payne&nbsp;3 save games to share them, or re-encrypt a shared
          save so your own profile can load it. Everything runs locally in your browser.
          No file ever leaves your computer.
        </p>
      </div>

      <div className="panel p-4" style={{ width: 'min(640px, 94vw)' }}>
        <div className="d-flex align-items-center justify-content-between mb-2">
          <span className="step-tag">Paste your secret key</span>
          <span className="mono" style={{ fontSize: '0.72rem', color: valid ? 'var(--ok)' : 'var(--ink-dim)' }}>
            {clean.length}/64
          </span>
        </div>
        <textarea
          className="form-control key-input"
          rows={2}
          spellCheck={false}
          placeholder="e.g.  a73554282d2b0d68…  (64 hex characters)"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <div className="d-flex align-items-center justify-content-between mt-3 flex-wrap gap-2">
          <button className="linklike" onClick={() => setShowModal(true)}>
            <KeyRound size={15} /> Don’t know it? Get the plugin
          </button>
          <button className="btn-gold btn" disabled={!valid} onClick={() => onContinue(clean.toLowerCase())}>
            Continue
          </button>
        </div>
        {!valid && clean.length > 0 && (
          <div className="err-text mt-2">A secret key is exactly 64 hexadecimal characters.</div>
        )}
      </div>

      {showModal && <PluginModal onClose={() => setShowModal(false)} />}
    </div>
  );
}
