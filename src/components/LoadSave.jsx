import React, { useState } from 'react';
import JSZip from 'jszip';
import { FileArchive, ChevronLeft } from 'lucide-react';
import { encryptSave, FILE_TYPES } from '../lib/mp3.js';

function download(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const baseName = (p) => p.split(/[\\/]/).pop();

export default function LoadSave({ secretKey, onBack }) {
  const [rbf, setRbf] = useState([]);          // {target, bytes}
  const [manifest, setManifest] = useState(null);
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function addFromZip(file, items, setMan) {
    const zip = await JSZip.loadAsync(file);
    const entries = Object.values(zip.files).filter((e) => !e.dir);
    for (const e of entries) {
      const name = baseName(e.name);
      if (name.toLowerCase() === 'manifest.json') {
        try { setMan(JSON.parse(await e.async('string'))); } catch { /* ignore */ }
      } else if (name.toLowerCase().endsWith('.rbf')) {
        items.push({ target: name.replace(/\.rbf$/i, ''), bytes: await e.async('uint8array') });
      }
    }
  }

  async function pick(list) {
    setError(''); setRows([]);
    const items = []; let man = null;
    try {
      for (const f of list) {
        const nm = f.name.toLowerCase();
        if (nm.endsWith('.zip')) {
          await addFromZip(f, items, (m) => { man = m; });
        } else if (nm === 'manifest.json') {
          try { man = JSON.parse(new TextDecoder().decode(await f.arrayBuffer())); } catch { /* ignore */ }
        } else if (nm.endsWith('.rbf')) {
          items.push({ target: baseName(f.name).replace(/\.rbf$/i, ''), bytes: new Uint8Array(await f.arrayBuffer()) });
        }
      }
    } catch (e) {
      setError('Could not read that file: ' + e.message);
      return;
    }
    items.sort((a, b) => a.target.localeCompare(b.target));
    setManifest(man);
    setRbf(items);
    if (items.length === 0) setError('No .rbf files found. Drop the shared ZIP from “Share Save Game”.');
  }

  function metaFor(target) {
    if (manifest?.files) {
      const m = manifest.files.find((x) => x.name === target);
      if (m) return { version1: m.version1 ?? 27, version2: m.version2, totalSize: m.totalSize,
                      integer7: m.integer7 ?? 0, long1: m.long1 ?? 0, flag: m.flag ?? true };
    }
    const t = FILE_TYPES[target];
    if (t) return { version1: 27, version2: t.v2, totalSize: t.size, integer7: 0, long1: 0, flag: true };
    return null;
  }

  async function run() {
    setBusy(true); setError('');
    const zip = new JSZip();
    const next = []; let okCount = 0;
    for (const f of rbf) {
      const meta = metaFor(f.target);
      if (!meta) { next.push({ name: f.target, status: 'err', note: 'unknown save type' }); setRows([...next]); continue; }
      try {
        const bytes = await encryptSave(f.bytes, secretKey, meta);
        zip.file(f.target, bytes);
        next.push({ name: f.target, status: 'ok', note: `${bytes.length} bytes` });
        okCount++;
      } catch (e) {
        next.push({ name: f.target, status: 'err', note: e.message });
      }
      setRows([...next]);
    }
    if (okCount > 0) {
      const blob = await zip.generateAsync({ type: 'blob' });
      download(blob, 'mp3_encrypted_save.zip');
    } else {
      setError('Nothing could be encrypted. Check the files.');
    }
    setBusy(false);
  }

  return (
    <div className="screen">
      <button className="back-link" onClick={onBack}><ChevronLeft size={15} /> Back to menu</button>
      <div className="text-center">
        <h2 className="glitch" data-text="Encrypt for me" style={{ fontSize: 'clamp(1.5rem,3.6vw,2.3rem)' }}>
          Encrypt for me
        </h2>
        <p className="lede mt-2">
          Drop the shared ZIP from <b>Share Save Game</b> and it gets re-encrypted with
          <em> your</em> secret key. The result loads normally under your own profile.
        </p>
      </div>

      <div className="panel p-4" style={{ width: 'min(680px, 94vw)' }}>
        <label className="dropzone d-block" style={{ cursor: 'pointer' }}>
          <FileArchive className="dropzone__icon" size={34} strokeWidth={1.5} />
          <div className="mt-2" style={{ fontFamily: 'Oswald', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            Choose the shared ZIP
          </div>
          <div className="hint mt-1">a .zip from Share Save Game, or loose .rbf files</div>
          <input type="file" multiple accept=".zip,.rbf,application/zip" hidden onChange={(e) => pick([...e.target.files])} />
        </label>

        {manifest && <div className="result-note mt-2">Manifest loaded successfully.</div>}

        {rbf.length > 0 && (
          <div className="mt-3 d-flex flex-column gap-2">
            {rbf.map((f) => {
              const r = rows.find((x) => x.name === f.target);
              return (
                <div className="file-row" key={f.target}>
                  <span className="name">{f.target}</span>
                  {r ? <span className={`pill ${r.status}`}>{r.note}</span>
                     : <span className="pill wait">ready</span>}
                </div>
              );
            })}
          </div>
        )}

        {error && <div className="err-text mt-3">{error}</div>}

        <div className="d-flex justify-content-end mt-4">
          <button className="btn-gold btn" disabled={busy || rbf.length === 0} onClick={run}>
            {busy ? 'Working…' : 'Encrypt & download ZIP'}
          </button>
        </div>
        <div className="result-note mt-3">
          Unzip the result into
          <span className="mono"> Documents\Rockstar Games\Max Payne 3\Profiles\&lt;id&gt;</span>,
          replacing the files there (back up your originals first).
        </div>
      </div>
    </div>
  );
}
