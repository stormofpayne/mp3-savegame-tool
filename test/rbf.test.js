import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRbf, findChild } from '../src/lib/rbf.js';
import { joaat } from '../src/lib/joaat.js';
import { element, int, writeRbf } from './helpers/saves.js';

test('joaat matches the hashes found in real saves and the game', () => {
  assert.equal(joaat('s_club'), 0x077e5058);       // levelHash of a save in the nightclub
  assert.equal(joaat('s_fashion'), 0xb388ff5d);
  assert.equal(joaat('S_CLUB'), joaat('s_club'));  // case does not matter
});

test('reads elements, int values, attributes, data blocks and reused names', () => {
  const data = new Uint8Array([1, 2, 3, 0xff, 0xfd]);
  const tree = element('Root', [
    int('version', -7),
    element('Item', [int('id', 0xdeadbeef)]),
    element('Item', [element('blob', [], { attributes: { content: 'char_array' }, data })]),
  ]);

  const parsed = parseRbf(writeRbf(tree));

  assert.equal(parsed.name, 'Root');
  assert.equal(findChild(parsed, 'version').value, -7);
  assert.equal(parsed.children[1].name, 'Item');
  assert.equal(parsed.children[1].children[0].value >>> 0, 0xdeadbeef);
  assert.equal(parsed.children[2].name, 'Item', 'second <Item> reuses the name by id');
  const blob = findChild(parsed.children[2], 'blob');
  assert.deepEqual(blob.attributes, { content: 'char_array' });
  assert.deepEqual([...blob.data], [...data]);
});

test('findChild follows a path and returns undefined when it breaks', () => {
  const parsed = parseRbf(writeRbf(element('A', [element('B', [int('C', 3)])])));
  assert.equal(findChild(parsed, 'B', 'C').value, 3);
  assert.equal(findChild(parsed, 'B', 'missing', 'C'), undefined);
});

test('rejects files that are not RBF0 or are cut short', () => {
  const bytes = writeRbf(element('Root', [int('x', 1)]));
  assert.throws(() => parseRbf(new TextEncoder().encode('JUNKJUNK')), /not an RBF0 file/);
  for (const length of [3, 6, 12, bytes.length - 1]) {
    assert.throws(() => parseRbf(bytes.subarray(0, length)), /RBF0|ends too early/, `cut at ${length}`);
  }
});

test('rejects unknown node types instead of guessing', () => {
  const bytes = writeRbf(element('Root', [int('x', 1)]));
  const broken = new Uint8Array(bytes);
  broken[5] = 0x40;   // type byte of the root node
  assert.throws(() => parseRbf(broken), /unknown node type 0x40/);
});
