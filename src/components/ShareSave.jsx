import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Folder, ChevronLeft } from 'lucide-react';
import { decryptSave, FILE_TYPES } from '../lib/mp3.js';

const isSave = (name) => name in FILE_TYPES || /^MP3_/.test(name);

function download(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export default function ShareSave({ secretKey, onBack }) {
  const dirRef = useRef(null);
  const [files, setFiles] = useState([]);      // {name, bytes}
  const [rows, setRows] = useState([]);        // {name, status, note}
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (dirRef.current) {
      dirRef.current.setAttribute('webkitdirectory', '');
      dirRef.current.setAttribute('directory', '');
    }
  }, []);

  async function pick(list) {
    setError(''); setRows([]);
    const picked = [];
    for (const f of list) {
      if (isSave(f.name)) picked.push({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) });
    }
    picked.sort((a, b) => a.name.localeCompare(b.name));
    setFiles(picked);
    if (picked.length === 0) setError('No MP3_ save files found in that selection.');
  }

  async function run() {
    setBusy(true); setError('');
    const zip = new JSZip();
    const manifest = { tool: 'mp3-savegame-tool', files: [] };
    const next = [];
    let okCount = 0;
    for (const f of files) {
      try {
        const { plain, meta } = await decryptSave(f.bytes, secretKey);
        zip.file(f.name + '.rbf', plain);
        manifest.files.push({ name: f.name, ...meta });
        next.push({ name: f.name, status: 'ok', note: `${plain.length} bytes` });
        okCount++;
      } catch (e) {
        next.push({ name: f.name, status: 'err', note: e.message });
      }
      setRows([...next]);
    }
    if (okCount > 0) {
      zip.file('manifest.json', JSON.stringify(manifest, null, 2));
      const blob = await zip.generateAsync({ type: 'blob' });
      download(blob, 'mp3_shared_save.zip');
    } else {
      setError('None of the saves could be decrypted with this key. Wrong account?');
    }
    setBusy(false);
  }

  return (
    <div className="screen">
      <button className="back-link" onClick={onBack}><ChevronLeft size={15} /> Back to menu</button>
      <div className="text-center">
        <h2 className="glitch" data-text="Decrypt & export" style={{ fontSize: 'clamp(1.5rem,3.6vw,2.3rem)' }}>
          Decrypt &amp; export
        </h2>
        <p className="lede mt-2">
          Select your profile folder, usually
          <span className="mono"> Documents\Rockstar Games\Max Payne 3\Profiles\&lt;id&gt;</span>.
          The tool decrypts each save and hands you a ZIP of portable <span className="mono">.rbf</span> files
          plus a small manifest, ready to share.
        </p>
      </div>

      <div className="panel p-4" style={{ width: 'min(680px, 94vw)' }}>
        <div className="dropzone" onClick={() => dirRef.current?.click()}>
          <Folder className="dropzone__icon" size={34} strokeWidth={1.5} />
          <div className="mt-2" style={{ fontFamily: 'Oswald', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            Choose profile folder
          </div>
          <div className="hint mt-1">or pick the individual MP3_ files</div>
          <input ref={dirRef} type="file" multiple hidden onChange={(e) => pick([...e.target.files])} />
        </div>
        <div className="text-center mt-2">
          <label className="linklike" style={{ cursor: 'pointer' }}>
            select files instead
            <input type="file" multiple hidden onChange={(e) => pick([...e.target.files])} />
          </label>
        </div>

        {files.length > 0 && (
          <div className="mt-3 d-flex flex-column gap-2">
            {files.map((f) => {
              const r = rows.find((x) => x.name === f.name);
              return (
                <div className="file-row" key={f.name}>
                  <span className="name">{f.name}</span>
                  {r
                    ? <span className={`pill ${r.status}`}>{r.status === 'ok' ? r.note : r.note}</span>
                    : <span className="pill wait">ready</span>}
                </div>
              );
            })}
          </div>
        )}

        {error && <div className="err-text mt-3">{error}</div>}

        <div className="d-flex justify-content-end mt-4">
          <button className="btn-gold btn" disabled={busy || files.length === 0} onClick={run}>
            {busy ? 'Working…' : 'Decrypt & download ZIP'}
          </button>
        </div>
        <div className="result-note mt-3">
          The ZIP contains readable <span className="mono">.rbf</span> files. Anyone can turn them back
          into a working save with the <b>Load Save Game</b> option and their own key.
        </div>
      </div>
    </div>
  );
}
