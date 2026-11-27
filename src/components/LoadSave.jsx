import React, { useMemo, useState } from 'react';
import { FileArchive } from 'lucide-react';
import { encryptSave } from '../lib/mp3.js';
import { buildProfileZip, encryptionMetaFor, readSharedFiles } from '../lib/sharedSave.js';
import { summarizeSaves } from '../lib/saveInfo.js';
import { downloadBlob } from '../lib/download.js';
import ToolScreen from './ToolScreen.jsx';
import FilePicker from './FilePicker.jsx';
import FileRows from './FileRows.jsx';
import SaveSummary from './SaveSummary.jsx';
import GlitchText from './GlitchText.jsx';

// Reads a shared save, shows what it contains, and encrypts it with the user's key so their
// copy of the game loads it.
export default function LoadSave({ secretKey }) {
  const [shared, setShared] = useState(null);   // { saves: [{ name, plain }], manifest }
  const [results, setResults] = useState({});   // name -> { status, note }
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const summary = useMemo(
    () => shared && summarizeSaves(shared.saves.map(({ name, plain }) => ({ name, rbf: plain }))),
    [shared],
  );
  const rows = (shared?.saves ?? []).map(({ name }) => ({ name, ...(results[name] ?? { status: 'ready', note: 'ready' }) }));

  async function pick(files) {
    setProblem('');
    setResults({});
    try {
      const read = await readSharedFiles(files);
      setShared(read);
      if (read.saves.length === 0) setProblem('No .rbf files found. Drop the shared ZIP from “Share Save Game”.');
    } catch (error) {
      setShared(null);
      setProblem(`Could not read that file: ${error.message}`);
    }
  }

  async function encryptAll() {
    setBusy(true);
    setProblem('');
    const encrypted = [];

    for (const { name, plain } of shared.saves) {
      const report = (status, note) => setResults((current) => ({ ...current, [name]: { status, note } }));
      const meta = encryptionMetaFor(name, shared.manifest);
      if (!meta) {
        report('error', 'unknown save type');
        continue;
      }
      report('working', 'encrypting…');
      try {
        const bytes = await encryptSave(plain, secretKey, meta);
        encrypted.push({ name, bytes });
        report('done', 'encrypted');
      } catch (error) {
        report('error', error.message);
      }
    }

    if (encrypted.length > 0) downloadBlob(await buildProfileZip(encrypted), 'mp3_encrypted_save.zip');
    else setProblem('Nothing could be encrypted. Check the files.');
    setBusy(false);
  }

  return (
    <ToolScreen
      toolsTitle="Shared save"
      tools={(
        <>
          <FilePicker className="dropzone" accept=".zip,.rbf,.json,application/zip" onPick={pick}>
            <FileArchive className="dropzone__icon" size={30} strokeWidth={1.5} />
            <div className="dropzone__label"><GlitchText>Choose the shared ZIP</GlitchText></div>
            <div className="hint">or loose .rbf files</div>
          </FilePicker>

          {rows.length > 0 && <FileRows rows={rows} />}
          {shared?.manifest && <div className="result-note">Manifest loaded.</div>}
          {problem && <div className="err-text">{problem}</div>}

          <button className="btn-gold btn tool-screen__action" disabled={busy || rows.length === 0} onClick={encryptAll}>
            {busy ? 'Working…' : 'Encrypt & download ZIP'}
          </button>
          <p className="result-note">
            Back up your own saves, then unzip the result into
            <span className="mono"> Documents\Rockstar Games\Max Payne 3\Profiles\&lt;id&gt;</span>,
            replacing the files there.
          </p>
        </>
      )}
      sheet={<SaveSummary summary={summary} emptyText="Pick a shared save and what it contains shows up here." />}
    />
  );
}
