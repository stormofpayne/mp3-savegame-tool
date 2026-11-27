// A shared save must never let anyone learn the key of the account it came from.
//
// The decrypted .rbf files and the manifest do not contain the key, and the key cannot be
// worked out from them. This check makes that a guarantee for every export instead of an
// assumption: it rejects bytes holding any 8 consecutive bytes of the key, or any 16
// consecutive characters of its hex form in either case. A chance match is practically
// impossible (about 1 in 2^64 per position).

import { hexToBytes } from './mp3.js';

const RUN = 8;

export function containsKeyMaterial(bytes, keyHex) {
  const text = toLatin1(bytes);
  const key = hexToBytes(keyHex);
  for (let i = 0; i + RUN <= key.length; i++) {
    if (text.includes(toLatin1(key.subarray(i, i + RUN)))) return true;
  }

  const lowerText = text.toLowerCase();
  const hex = keyHex.toLowerCase().replace(/[^0-9a-f]/g, '');
  for (let i = 0; i + 2 * RUN <= hex.length; i++) {
    if (lowerText.includes(hex.slice(i, i + 2 * RUN))) return true;
  }
  return false;
}

// One character per byte, so byte sequences can be searched with String.includes.
function toLatin1(bytes) {
  let text = '';
  const CHUNK = 0x2000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    text += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return text;
}
