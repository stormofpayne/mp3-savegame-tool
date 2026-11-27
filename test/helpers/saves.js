// Builders for synthetic save content, so the tests need no real (private) save files.

import { joaat } from '../../src/lib/joaat.js';

export const element = (name, children = [], { attributes = {}, data = null } = {}) => ({ name, attributes, children, data });
export const int = (name, value) => ({ name, value });

// Writes the tree shape parseRbf returns back into RBF0 bytes.
export function writeRbf(root) {
  const bytes = [];
  const ids = new Map();
  const u8 = (value) => bytes.push(value & 0xff);
  const u16 = (value) => { u8(value); u8(value >> 8); };
  const u32 = (value) => { u16(value & 0xffff); u16(value >>> 16); };
  const text = (value) => { for (const character of value) u8(character.charCodeAt(0)); };

  const header = (name, type) => {
    const isNew = !ids.has(name);
    if (isNew) ids.set(name, ids.size);
    u8(ids.get(name));
    u8(type);
    if (isNew) { u16(name.length); text(name); }
  };

  const node = (current) => {
    if ('value' in current) {
      header(current.name, 0x10);
      u32(current.value >>> 0);
      return;
    }
    header(current.name, 0x00);
    u32(0);
    const attributes = Object.entries(current.attributes);
    u16(attributes.length);
    for (const [name, value] of attributes) {
      header(name, 0x60);
      u16(value.length);
      text(value);
    }
    if (current.data) {
      u16(0xfffd);
      u32(current.data.length);
      current.data.forEach(u8);
    }
    current.children.forEach(node);
    u16(0xffff);
  };

  text('RBF0');
  node(root);
  return new Uint8Array(bytes);
}

// statData records: [hash, value, flags]; flags 0x181 for int values, 0x182 for floats.
export function statData(stats) {
  const view = new DataView(new ArrayBuffer(Object.keys(stats).length * 12));
  Object.entries(stats).forEach(([name, value], index) => {
    const offset = index * 12;
    const isFloat = typeof value === 'object';
    view.setUint32(offset, joaat(name), true);
    if (isFloat) view.setFloat32(offset + 4, value.float, true);
    else view.setInt32(offset + 4, value, true);
    view.setUint32(offset + 8, isFloat ? 0x182 : 0x181, true);
  });
  return element('statData', [], { attributes: { content: 'int_array' }, data: new Uint8Array(view.buffer) });
}

// A story save (MP3_PROGRESSION) with the given position, stats and settings.
// stats: { NAME: int } or { NAME: { float } }; settings: { NAME: int }.
export function storySave({ level = null, checkpoint = 0, stats = {}, settings = {} } = {}) {
  const settingItems = Object.entries(settings).map(([name, value]) => element('Item', [int('id', joaat(name)), int('data', value)]));
  return writeRbf(element('SaveGameData', [
    element('SP', [
      int('version', 1),
      element('progress', [
        int('version', 2),
        int('level', 0),
        int('levelHash', level ? joaat(level) : 0),
        int('checkpointIndex', checkpoint),
      ]),
      element('settings', [int('version', 1), element('data', settingItems)]),
      element('stats', [int('version', 1), statData(stats)]),
    ]),
  ]));
}

export function multiplayerSave(stats) {
  return writeRbf(element('SaveGameData', [
    element('LanMPStats', [int('version', 1), element('stats', [int('version', 1), statData(stats)])]),
  ]));
}

// One loadout slot per entry of `names`; '' leaves the slot unnamed, as the game does: a zero
// byte followed by 0xCD filler.
export function loadoutSave(names) {
  const slot = (name) => {
    const data = new Uint8Array(64).fill(0xcd);
    data.set([...name].map((c) => c.charCodeAt(0)));
    data[name.length] = 0;
    return element('Item', [
      element('items'),
      element('customName', [], { attributes: { content: 'char_array' }, data }),
    ]);
  };
  return writeRbf(element('SaveGameData', [
    element('LanLoadout', [int('version', 1), element('grids', names.map(slot)), int('DefaultGrid', 0)]),
  ]));
}
