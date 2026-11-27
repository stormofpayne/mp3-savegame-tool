// Reader for RBF0, the binary XML the game stores inside every save (the .rbf files).
//
// After the "RBF0" magic comes one root node. Every node starts with two bytes: an id and a type.
// The first time an id appears its name follows (u16 length, then the characters); after that
// the id alone stands for the name.
//
//   type 0x00  element    u32 (always 0), u16 attribute count, the attributes, then its content
//                         up to an 0xFFFF marker: child nodes and 0xFFFD data blocks
//                         (u32 length, then the bytes).
//   type 0x10  int value  an element holding one int32.
//   attribute             id, type 0x60, then a u16-length string, as in content="int_array".
//
// Numbers are little-endian. Anything else is reported as an error rather than guessed at.
//
// The result is a tree of plain objects:
//   element    { name, attributes: { content: 'int_array' }, children: [...], data: Uint8Array | null }
//   int value  { name, value }

const MAGIC = 'RBF0';

const NODE_ELEMENT = 0x00;
const NODE_INT = 0x10;
const ATTRIBUTE_STRING = 0x60;

const END_OF_ELEMENT = 0xffff;
const DATA_BLOCK = 0xfffd;

export function parseRbf(bytes) {
  const reader = new RbfReader(bytes);
  if (reader.text(MAGIC.length) !== MAGIC) throw new Error('not an RBF0 file');
  return reader.node();
}

// Follows a path of child names: findChild(save, 'SP', 'progress', 'levelHash').
export function findChild(node, ...names) {
  let current = node;
  for (const name of names) {
    current = current?.children?.find((child) => child.name === name);
  }
  return current;
}

class RbfReader {
  constructor(bytes) {
    this.bytes = bytes;
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    this.position = 0;
    this.names = new Map();   // id -> name, filled in as the file introduces them
  }

  node() {
    const id = this.u8();
    const type = this.u8();
    const name = this.name(id);

    if (type === NODE_INT) return { name, value: this.i32() };
    if (type === NODE_ELEMENT) return this.element(name);
    throw this.error(`unknown node type 0x${type.toString(16)}`);
  }

  element(name) {
    this.u32();   // unused, always 0
    const element = { name, attributes: {}, children: [], data: null };

    const attributeCount = this.u16();
    for (let i = 0; i < attributeCount; i++) {
      const id = this.u8();
      const type = this.u8();
      if (type !== ATTRIBUTE_STRING) throw this.error(`unknown attribute type 0x${type.toString(16)}`);
      element.attributes[this.name(id)] = this.text(this.u16());
    }

    for (;;) {
      const marker = this.peekU16();
      if (marker === END_OF_ELEMENT) {
        this.u16();
        return element;
      }
      if (marker === DATA_BLOCK) {
        this.u16();
        if (element.data) throw this.error(`<${name}> has two data blocks`);
        element.data = this.take(this.u32());
      } else {
        element.children.push(this.node());
      }
    }
  }

  name(id) {
    if (!this.names.has(id)) this.names.set(id, this.text(this.u16()));
    return this.names.get(id);
  }

  peekU16() {
    if (this.position + 2 > this.bytes.length) throw this.error('file ends too early');
    return this.view.getUint16(this.position, true);
  }

  u8() { return this.view.getUint8(this.advance(1)); }
  u16() { return this.view.getUint16(this.advance(2), true); }
  u32() { return this.view.getUint32(this.advance(4), true); }
  i32() { return this.view.getInt32(this.advance(4), true); }

  text(length) {
    return String.fromCharCode(...this.take(length));
  }

  take(length) {
    const start = this.advance(length);
    return this.bytes.subarray(start, start + length);
  }

  // Moves past `length` bytes and returns where they start.
  advance(length) {
    if (this.position + length > this.bytes.length) throw this.error('file ends too early');
    const start = this.position;
    this.position += length;
    return start;
  }

  error(message) {
    return new Error(`${message} (byte ${this.position})`);
  }
}
