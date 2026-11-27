import { test } from 'node:test';
import assert from 'node:assert/strict';
import { containsKeyMaterial } from '../src/lib/keyGuard.js';

const KEY_HEX = '00112233445566778899aabbccddeeff102132435465768798a9bacbdcedfe0f';
const KEY = Uint8Array.from(KEY_HEX.match(/../g), (pair) => parseInt(pair, 16));

// Deterministic filler that does not contain the key.
function filler(length) {
  const bytes = new Uint8Array(length);
  let state = 12345;
  for (let i = 0; i < length; i++) {
    state = (state * 1103515245 + 12345) >>> 0;
    bytes[i] = state >>> 24;
  }
  return bytes;
}

function withInserted(inserted, at = 1000) {
  const bytes = filler(4096);
  bytes.set(inserted, at);
  return bytes;
}

const ascii = (text) => new TextEncoder().encode(text);

test('clean data passes', () => {
  assert.equal(containsKeyMaterial(filler(40000), KEY_HEX), false);
  assert.equal(containsKeyMaterial(new Uint8Array(0), KEY_HEX), false);
});

test('finds 8 consecutive raw key bytes anywhere in the key', () => {
  assert.equal(containsKeyMaterial(withInserted(KEY), KEY_HEX), true);
  assert.equal(containsKeyMaterial(withInserted(KEY.subarray(0, 8)), KEY_HEX), true);
  assert.equal(containsKeyMaterial(withInserted(KEY.subarray(24, 32), 4088), KEY_HEX), true, 'at the very end');
  assert.equal(containsKeyMaterial(withInserted(KEY.subarray(13, 21), 0), KEY_HEX), true, 'at the very start');
});

test('ignores runs shorter than 8 bytes', () => {
  assert.equal(containsKeyMaterial(withInserted(KEY.subarray(3, 10)), KEY_HEX), false);
});

test('finds 16 consecutive hex characters, in either case and at odd offsets', () => {
  assert.equal(containsKeyMaterial(withInserted(ascii(KEY_HEX)), KEY_HEX), true);
  assert.equal(containsKeyMaterial(withInserted(ascii(KEY_HEX.slice(5, 21))), KEY_HEX), true);
  assert.equal(containsKeyMaterial(withInserted(ascii(KEY_HEX.slice(30, 46).toUpperCase())), KEY_HEX), true);
  assert.equal(containsKeyMaterial(withInserted(ascii(KEY_HEX.slice(0, 15))), KEY_HEX), false);
});
