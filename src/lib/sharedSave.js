// The ZIP that "Share a save" produces and "Load a shared save" reads:
//
//   MP3_PROGRESSION.rbf ...  each save, decrypted (no account key needed to read it)
//   manifest.json            what each file needs to be encrypted again:
//                            { tool, files: [{ name, version1, version2, totalSize,
//                                              integer7, long1, flag }] }

import JSZip from 'jszip';
import { FILE_TYPES } from './mp3.js';
import { containsKeyMaterial } from './keyGuard.js';

const TOOL_ID = 'mp3-savegame-tool';
const MANIFEST = 'manifest.json';
const RBF_EXTENSION = '.rbf';

// True for the encrypted save files in a profile folder (MP3_PROGRESSION, MP3_STATS, ...).
export function isEncryptedSaveName(name) {
  return name in FILE_TYPES || /^MP3_[A-Z_]+$/.test(name);
}

// saves: [{ name, plain, meta }] as returned by decryptSave. Refuses to build the ZIP if any
// file it would contain carries material from the account key.
export async function buildSharedZip(saves, keyHex) {
  const manifest = JSON.stringify({ tool: TOOL_ID, files: saves.map(({ name, meta }) => ({ name, ...meta })) }, null, 2);
  const zip = new JSZip();

  for (const { name, plain } of saves) {
    if (containsKeyMaterial(plain, keyHex)) throw new Error(`${name} contains part of the account key, so it was not shared`);
    zip.file(name + RBF_EXTENSION, plain);
  }
  if (containsKeyMaterial(new TextEncoder().encode(manifest), keyHex)) {
    throw new Error('The manifest contains part of the account key, so nothing was shared');
  }
  zip.file(MANIFEST, manifest);

  return zip.generateAsync({ type: 'blob' });
}

// The ZIP "Load a shared save" produces: [{ name, bytes }] encrypted with the user's key, named
// as the game expects, ready to be copied into a profile folder.
export async function buildProfileZip(encryptedSaves) {
  const zip = new JSZip();
  for (const { name, bytes } of encryptedSaves) zip.file(name, bytes);
  return zip.generateAsync({ type: 'blob' });
}

// Reads what the user picked for "Load a shared save": the shared ZIP, or loose .rbf files
// with or without their manifest.json. Returns { saves: [{ name, plain }], manifest }.
export async function readSharedFiles(files) {
  const saves = [];
  let manifest = null;

  const add = async (fileName, readBytes, readText) => {
    const name = fileName.split(/[\\/]/).pop();
    if (name.toLowerCase() === MANIFEST) {
      manifest = parseManifest(await readText());
    } else if (name.toLowerCase().endsWith(RBF_EXTENSION)) {
      saves.push({ name: name.slice(0, -RBF_EXTENSION.length), plain: await readBytes() });
    }
  };

  for (const file of files) {
    if (file.name.toLowerCase().endsWith('.zip')) {
      const zip = await JSZip.loadAsync(await file.arrayBuffer());
      for (const entry of Object.values(zip.files).filter((e) => !e.dir)) {
        await add(entry.name, () => entry.async('uint8array'), () => entry.async('string'));
      }
    } else {
      await add(file.name, async () => new Uint8Array(await file.arrayBuffer()), () => file.text());
    }
  }

  saves.sort((a, b) => a.name.localeCompare(b.name));
  return { saves, manifest };
}

// The header values encryptSave needs for one file: from the manifest when it lists the file,
// otherwise the defaults for that save type. Null if the type is unknown.
export function encryptionMetaFor(name, manifest) {
  const listed = manifest?.files?.find((file) => file.name === name);
  if (listed) {
    return {
      version1: listed.version1 ?? 27,
      version2: listed.version2,
      totalSize: listed.totalSize,
      integer7: listed.integer7 ?? 0,
      long1: listed.long1 ?? 0,
      flag: listed.flag ?? true,
    };
  }
  const type = FILE_TYPES[name];
  return type ? { version1: 27, version2: type.v2, totalSize: type.size, integer7: 0, long1: 0, flag: true } : null;
}

function parseManifest(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;   // a damaged manifest only loses the original header values
  }
}
