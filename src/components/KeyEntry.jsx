import React, { useState } from 'react';
import { Download, ExternalLink } from 'lucide-react';
import GlitchText from './GlitchText.jsx';

const KEY_LENGTH = 64;
const PLUGIN_URL = import.meta.env.VITE_PLUGIN_URL || 'mp3keydump.asi';
const ASI_LOADER_URL = 'https://github.com/ThirteenAG/Ultimate-ASI-Loader/releases';

// The key is 64 hex characters. Accepts it alone or with the rest of its line from
// mp3_secret_key.txt ("account = ...").
function keyFrom(text) {
  const match = text.match(/(?:^|[^0-9a-f])([0-9a-f]{64})(?![0-9a-f])/i);
  return match ? match[1].toLowerCase() : null;
}

function longestHexRun(text) {
  return Math.max(0, ...(text.match(/[0-9a-f]+/gi) ?? []).map((run) => run.length));
}

export default function KeyEntry({ initialKey, onContinue }) {
  const [value, setValue] = useState(initialKey || '');
  const key = keyFrom(value);
  const typed = key ? KEY_LENGTH : longestHexRun(value);

  return (
    <div className="key-screen">
      <div className="key-card">
        <div className="key-card__head">
          <span className="key-card__title"><GlitchText>Paste your key</GlitchText></span>
          <span className={`key-count ${key ? 'key-count--ok' : ''}`}>{typed}/{KEY_LENGTH}</span>
        </div>
        <textarea
          className="key-input"
          rows={3}
          spellCheck={false}
          autoComplete="off"
          placeholder="64 hex characters, from mp3_secret_key.txt"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        {!key && value.trim() && <div className="err-text">A secret key is exactly 64 hexadecimal characters.</div>}
        <button className="btn-gold btn key-card__continue" disabled={!key} onClick={() => onContinue(key)}>
          Continue
        </button>
        <p className="result-note">
          Everything runs locally in your browser. No file and no key ever leaves your computer.
        </p>
      </div>

      <div className="panel key-help">
        <div className="panel-strip"><GlitchText>Getting your key</GlitchText></div>
        <ol className="steps">
          <li>
            <p>
              Download the 32-bit <code className="mono">dinput8.dll</code> of the Ultimate ASI Loader and
              put it in your Max&nbsp;Payne&nbsp;3 folder, next to <code className="mono">MaxPayne3.exe</code>.
            </p>
            <a className="linklike" href={ASI_LOADER_URL} target="_blank" rel="noreferrer">
              Ultimate ASI Loader releases <ExternalLink size={13} />
            </a>
          </li>
          <li>
            <p>Put the key-dump plugin, <code className="mono">mp3keydump.asi</code>, in the same folder.</p>
            <a className="btn-gold btn btn-sm" href={PLUGIN_URL} download>
              <Download size={15} /> Download plugin (.asi)
            </a>
          </li>
          <li>
            <p>
              Launch the game signed in to the Social Club and wait. When your profile loads, about
              half a minute after launch, <code className="mono">mp3_secret_key.txt</code> appears in
              the game folder.
            </p>
          </li>
          <li>
            <p>
              Open <code className="mono">mp3_secret_key.txt</code> in the game folder and paste the
              value after <code className="mono">account =</code>. You only do this once.
            </p>
          </li>
        </ol>
        <p className="result-note key-help__note">
          If <code className="mono">mp3keydump.log</code> appears instead, your version of the game is
          not supported and the plugin left it untouched.
        </p>
      </div>
    </div>
  );
}
