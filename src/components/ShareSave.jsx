import React, { useMemo, useRef, useState } from 'react';
import { Folder } from 'lucide-react';
import { decryptSave } from '../lib/mp3.js';
import { buildSharedZip, isEncryptedSaveName } from '../lib/sharedSave.js';
import { summarizeSaves } from '../lib/saveInfo.js';
import { downloadBlob } from '../lib/download.js';
import ToolScreen from './ToolScreen.jsx';
import FilePicker from './FilePicker.jsx';
import FileRows from './FileRows.jsx';
import SaveSummary from './SaveSummary.jsx';
import GlitchText from './GlitchText.jsx';

// Decrypts the saves of the user's profile as soon as they are picked, shows what they contain,
// and packs them into a ZIP anyone can load with their own key.
export default function ShareSave({ secretKey }) {
  const [saves, setSaves] = useState([]);   // [{ name, status, plain, meta, error }]
  const [problem, setProblem] = useState('');
  const latestPick = useRef(0);

  const decrypted = saves.filter((save) => save.status === 'done');
  const working = saves.some((save) => save.status === 'working');
  const summary = useMemo(
    () => summarizeSaves(saves.filter((save) => save.status === 'done').map(({ name, plain }) => ({ name, rbf: plain }))),
    [saves],
  );

  async function pick(files) {
    const picked = files.filter((file) => isEncryptedSaveName(file.name)).sort((a, b) => a.name.localeCompare(b.name));
    const pickId = ++latestPick.current;

    setProblem(picked.length ? '' : 'No MP3_ save files found in that selection.');
    setSaves(picked.map((file) => ({ name: file.name, status: 'working' })));

    for (const file of picked) {
      const result = await decryptFile(file, secretKey);
      if (latestPick.current !== pickId) return;   // something else was picked meanwhile
      setSaves((current) => current.map((save) => (save.name === file.name ? { ...save, ...result } : save)));
    }
  }

  async function download() {
    setProblem('');
    try {
      downloadBlob(await buildSharedZip(decrypted, secretKey), 'mp3_shared_save.zip');
    } catch (error) {
      setProblem(error.message);
    }
  }

  const failedAll = !working && saves.length > 0 && decrypted.length === 0;

  return (
    <ToolScreen
      toolsTitle="Your profile"
      tools={(
        <>
          <FilePicker className="dropzone" folder onPick={pick}>
            <Folder className="dropzone__icon" size={30} strokeWidth={1.5} />
            <div className="dropzone__label"><GlitchText>Choose profile folder</GlitchText></div>
            <div className="hint mono">Documents\Rockstar Games\Max Payne 3\Profiles\&lt;id&gt;</div>
          </FilePicker>
          <FilePicker className="linklike tool-screen__alt" onPick={pick}>or select the MP3_ files</FilePicker>

          {saves.length > 0 && <FileRows rows={saves.map(describeRow)} />}
          {failedAll && <div className="err-text">None of the saves could be decrypted with this key. Wrong account?</div>}
          {problem && <div className="err-text">{problem}</div>}

          <button className="btn-gold btn tool-screen__action" disabled={working || decrypted.length === 0} onClick={download}>
            Download shared ZIP
          </button>
          <p className="result-note">
            The ZIP contains only your decrypted saves and a small manifest. Each file is scanned
            before the download to make sure your key isn't in it.
          </p>
        </>
      )}
      sheet={(
        <SaveSummary
          summary={working ? null : summary}
          emptyText={working ? 'Decrypting…' : 'Pick your profile folder and the save shows up here.'}
        />
      )}
    />
  );
}

async function decryptFile(file, secretKey) {
  try {
    const { plain, meta } = await decryptSave(new Uint8Array(await file.arrayBuffer()), secretKey);
    return { status: 'done', plain, meta };
  } catch (error) {
    return { status: 'error', error: error.message };
  }
}

function describeRow({ name, status, error }) {
  const note = { working: 'decrypting…', done: 'decrypted', error }[status];
  return { name, status, note };
}
