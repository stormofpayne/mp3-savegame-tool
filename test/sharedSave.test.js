import { test } from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { decryptSave, encryptSave, FILE_TYPES } from '../src/lib/mp3.js';
import { buildSharedZip, encryptionMetaFor, isEncryptedSaveName, readSharedFiles } from '../src/lib/sharedSave.js';
import { storySave } from './helpers/saves.js';

const KEY_HEX = 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f9f';
const META = { version1: 27, version2: 7, totalSize: 64002, integer7: 0x1234567, long1: 0x6543210, flag: true };

test('only the encrypted save files of a profile folder are picked up', () => {
  for (const name of Object.keys(FILE_TYPES)) assert.equal(isEncryptedSaveName(name), true, name);
  for (const name of ['profile.dat', 'cloudsavedata.dat', '50115E4F.dat', 'MP3_PROGRESSION.rbf', 'manifest.json']) {
    assert.equal(isEncryptedSaveName(name), false, name);
  }
});

test('a save survives encrypt -> decrypt, and another key does not open it', async () => {
  const plain = storySave({ level: 's_club', checkpoint: 4, stats: { SP_KILLS: 42 } });
  const encrypted = await encryptSave(plain, KEY_HEX, META);
  assert.equal(encrypted.length, META.totalSize);

  const { plain: back, meta } = await decryptSave(encrypted, KEY_HEX);
  assert.deepEqual([...back], [...plain]);
  assert.deepEqual(meta, META);

  const otherKey = KEY_HEX.replace(/^a1/, 'b2');
  await assert.rejects(decryptSave(encrypted, otherKey), /does not open this save/);
});

test('the shared ZIP holds the .rbf files and a manifest, and reads back the same', async () => {
  const saves = [
    { name: 'MP3_PROGRESSION', plain: storySave({ level: 's_club' }), meta: META },
    { name: 'MP3_STATS', plain: storySave(), meta: { ...META, version2: 8 } },
  ];
  const blob = await buildSharedZip(saves, KEY_HEX);

  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  assert.deepEqual(Object.keys(zip.files).sort(), ['MP3_PROGRESSION.rbf', 'MP3_STATS.rbf', 'manifest.json']);

  const read = await readSharedFiles([new File([await blob.arrayBuffer()], 'mp3_shared_save.zip')]);
  assert.deepEqual(read.saves.map((s) => s.name), ['MP3_PROGRESSION', 'MP3_STATS']);
  assert.deepEqual([...read.saves[0].plain], [...saves[0].plain]);
  assert.equal(read.manifest.tool, 'mp3-savegame-tool');
  assert.deepEqual(encryptionMetaFor('MP3_STATS', read.manifest), { ...META, version2: 8 });
});

test('the shared ZIP is refused when a file carries part of the key', async () => {
  const plain = storySave();
  const leaking = new Uint8Array(plain.length + 32);
  leaking.set(plain);
  leaking.set(Uint8Array.from(KEY_HEX.match(/../g), (pair) => parseInt(pair, 16)), plain.length);

  await assert.rejects(
    buildSharedZip([{ name: 'MP3_PROGRESSION', plain: leaking, meta: META }], KEY_HEX),
    /MP3_PROGRESSION contains part of the account key/,
  );
});

test('loose .rbf files with and without a manifest', async () => {
  const plain = storySave();
  const withoutManifest = await readSharedFiles([new File([plain], 'MP3_PROGRESSION.rbf'), new File(['x'], 'notes.txt')]);
  assert.deepEqual(withoutManifest.saves.map((s) => s.name), ['MP3_PROGRESSION']);
  assert.equal(withoutManifest.manifest, null);

  const damaged = await readSharedFiles([new File([plain], 'MP3_PROGRESSION.rbf'), new File(['{ nope'], 'manifest.json')]);
  assert.equal(damaged.manifest, null);
});

test('encryption meta falls back to the defaults of the save type', () => {
  assert.deepEqual(encryptionMetaFor('MP3_LOADOUT', null), {
    version1: 27, version2: 2, totalSize: 12802, integer7: 0, long1: 0, flag: true,
  });
  assert.equal(encryptionMetaFor('MP3_SOMETHING', { files: [] }), null);
});
