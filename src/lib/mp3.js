// AES-256-ECB (16 passes/block) is implemented here; PBKDF2-SHA1, HMAC-SHA1 and
// SHA-1 come from WebCrypto. Verified byte-identical against the game's own output.

// AES-256
function gmul(a, b) {
  let p = 0;
  for (let i = 0; i < 8; i++) {
    if (b & 1) p ^= a;
    const hi = a & 0x80;
    a = (a << 1) & 0xff;
    if (hi) a ^= 0x1b;
    b >>= 1;
  }
  return p & 0xff;
}
const SBOX = new Uint8Array(256), RSBOX = new Uint8Array(256);
(function () {
  const inv = new Uint8Array(256);
  for (let i = 1; i < 256; i++)
    for (let j = 1; j < 256; j++) if (gmul(i, j) === 1) { inv[i] = j; break; }
  for (let i = 0; i < 256; i++) {
    let s = inv[i], x = inv[i];
    for (let k = 0; k < 4; k++) { x = ((x << 1) | (x >>> 7)) & 0xff; s ^= x; }
    s = (s ^ 0x63) & 0xff;
    SBOX[i] = s; RSBOX[s] = i;
  }
})();
const NR = 14, NK = 8;
function expandKey(key) {
  const w = new Uint8Array(16 * (NR + 1));
  w.set(key.subarray(0, 32));
  let rcon = 1;
  for (let i = NK; i < 4 * (NR + 1); i++) {
    let a = w[4 * (i - 1)], b = w[4 * (i - 1) + 1], c = w[4 * (i - 1) + 2], d = w[4 * (i - 1) + 3];
    if (i % NK === 0) {
      const t = a; a = SBOX[b] ^ rcon; b = SBOX[c]; c = SBOX[d]; d = SBOX[t];
      rcon = gmul(rcon, 2);
    } else if (i % NK === 4) {
      a = SBOX[a]; b = SBOX[b]; c = SBOX[c]; d = SBOX[d];
    }
    const q = [a, b, c, d];
    for (let j = 0; j < 4; j++) w[4 * i + j] = w[4 * (i - NK) + j] ^ q[j];
  }
  return w;
}
function addKey(s, w, r) { for (let i = 0; i < 16; i++) s[i] ^= w[16 * r + i]; }
function shiftRows(s) { for (let r = 1; r < 4; r++) { const f = [s[r], s[r + 4], s[r + 8], s[r + 12]]; for (let c = 0; c < 4; c++) s[r + 4 * c] = f[(c + r) & 3]; } }
function invShiftRows(s) { for (let r = 1; r < 4; r++) { const f = [s[r], s[r + 4], s[r + 8], s[r + 12]]; for (let c = 0; c < 4; c++) s[r + 4 * c] = f[(c - r + 4) & 3]; } }
function mixCols(s) {
  for (let c = 0; c < 4; c++) {
    const o = 4 * c, a0 = s[o], a1 = s[o + 1], a2 = s[o + 2], a3 = s[o + 3];
    s[o] = gmul(a0, 2) ^ gmul(a1, 3) ^ a2 ^ a3;
    s[o + 1] = a0 ^ gmul(a1, 2) ^ gmul(a2, 3) ^ a3;
    s[o + 2] = a0 ^ a1 ^ gmul(a2, 2) ^ gmul(a3, 3);
    s[o + 3] = gmul(a0, 3) ^ a1 ^ a2 ^ gmul(a3, 2);
  }
}
function invMixCols(s) {
  for (let c = 0; c < 4; c++) {
    const o = 4 * c, a0 = s[o], a1 = s[o + 1], a2 = s[o + 2], a3 = s[o + 3];
    s[o] = gmul(a0, 14) ^ gmul(a1, 11) ^ gmul(a2, 13) ^ gmul(a3, 9);
    s[o + 1] = gmul(a0, 9) ^ gmul(a1, 14) ^ gmul(a2, 11) ^ gmul(a3, 13);
    s[o + 2] = gmul(a0, 13) ^ gmul(a1, 9) ^ gmul(a2, 14) ^ gmul(a3, 11);
    s[o + 3] = gmul(a0, 11) ^ gmul(a1, 13) ^ gmul(a2, 9) ^ gmul(a3, 14);
  }
}
function encBlock(w, s) {
  addKey(s, w, 0);
  for (let r = 1; r < NR; r++) { for (let i = 0; i < 16; i++) s[i] = SBOX[s[i]]; shiftRows(s); mixCols(s); addKey(s, w, r); }
  for (let i = 0; i < 16; i++) s[i] = SBOX[s[i]]; shiftRows(s); addKey(s, w, NR);
}
function decBlock(w, s) {
  addKey(s, w, NR);
  for (let r = NR - 1; r >= 1; r--) { invShiftRows(s); for (let i = 0; i < 16; i++) s[i] = RSBOX[s[i]]; addKey(s, w, r); invMixCols(s); }
  invShiftRows(s); for (let i = 0; i < 16; i++) s[i] = RSBOX[s[i]]; addKey(s, w, 0);
}
// 16 passes per block, matching the game
function p16(key, buf, encrypt) {
  const n = buf.length & ~0x0f;
  const out = new Uint8Array(buf);
  if (n === 0) return out;
  const w = expandKey(key), s = new Uint8Array(16), f = encrypt ? encBlock : decBlock;
  for (let off = 0; off < n; off += 16) {
    s.set(out.subarray(off, off + 16));
    for (let p = 0; p < 16; p++) f(w, s);
    out.set(s, off);
  }
  return out;
}
function pTail(key, buf, encrypt) {
  const out = new Uint8Array(buf);
  if (out.length < 16) return out;
  const w = expandKey(key), s = new Uint8Array(out.subarray(out.length - 16)), f = encrypt ? encBlock : decBlock;
  for (let p = 0; p < 16; p++) f(w, s);
  out.set(s, out.length - 16);
  return out;
}

// WebCrypto
const subtle = () => crypto.subtle;
async function sha1(data) { return new Uint8Array(await subtle().digest('SHA-1', data)); }
async function hmacSha1(key, data) {
  const k = await subtle().importKey('raw', key, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  return new Uint8Array(await subtle().sign('HMAC', k, data));
}
async function pbkdf2(pw, salt) {
  const k = await subtle().importKey('raw', pw, 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await subtle().deriveBits({ name: 'PBKDF2', hash: 'SHA-1', salt, iterations: 2000 }, k, 256));
}

// constants
export function hexToBytes(h) {
  h = h.replace(/[^0-9a-fA-F]/g, '');
  const o = new Uint8Array(h.length / 2);
  for (let i = 0; i < o.length; i++) o[i] = parseInt(h.substr(2 * i, 2), 16);
  return o;
}
export function bytesToHex(b) { let s = ''; for (const x of b) s += x.toString(16).padStart(2, '0'); return s; }
function dwswap(b) { const o = new Uint8Array(b.length); for (let i = 0; i < b.length; i += 4) for (let j = 0; j < 4; j++) o[i + j] = b[i + 3 - j]; return o; }

const STATIC_AES = hexToBytes('1AB56FED7EC3FF01227B691533975DCE47D769653FF775426A96CD6D5307565D');
const SALT1 = dwswap(hexToBytes('0FC919E89A17C45FE716D46C3A159C75'));
const SALT2 = dwswap(hexToBytes('E109A542F60A133B81AC0255CC39401B'));
const SALT3 = dwswap(hexToBytes('1508E96F47B847D13A658C71'));
const INIT_STRING = 'PCgh64rwA';
const KEY_LEN = 0x32;

// version2 per save file (determines part of the profile key)
export const FILE_TYPES = {
  MP3_PROGRESSION: { v2: 7, size: 64002 },
  MP3_PROG_BACKUP: { v2: 7, size: 64002 },
  MP3_STATS: { v2: 8, size: 64002 },
  MP3_LOADOUT: { v2: 2, size: 12802 },
  MP3_PLAYERCUSTOM: { v2: 6, size: 35842 },
};

function profileKey(special, v1, v2) {
  const txt = INIT_STRING + v1 + '' + v2;
  const out = new Uint8Array(KEY_LEN);
  out.set(special.subarray(0, Math.min(special.length, KEY_LEN)));
  for (let i = 0; i < txt.length && special.length + i < KEY_LEN; i++) out[special.length + i] = txt.charCodeAt(i);
  return out;
}
function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
function le32(v) { return new Uint8Array([v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff]); }
function cat(...a) { let n = 0; for (const x of a) n += x.length; const o = new Uint8Array(n); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; }

// decrypt path
async function integrityHash(key, sec, L, hdr) {
  const sk = await sha1(cat(key, L));
  const want = new Uint8Array(32);
  want.set(await hmacSha1(sk, sec));
  want.set(hdr.subarray(0x20, 0x24), 0x14);
  want.set(hdr.subarray(0x24, 0x2c), 0x18);
  return want;
}
async function decryptBlock(hdr, sec, seclen, key, flag) {
  const L = le32(seclen);
  const k1 = await pbkdf2(await hmacSha1(key, cat(sec, L)), SALT1);
  const hdr2 = p16(k1, hdr, false);
  let k2 = await pbkdf2(hdr2, SALT2);
  if (flag) k2 = p16(STATIC_AES, k2, true);
  let s = sec;
  if ((seclen & 0xf) && seclen > 0x10) s = pTail(k2, s, false);
  s = p16(k2, s, false);
  const want = await integrityHash(key, s, L, hdr2);
  let blob = hdr2.subarray(0, 0x20);
  if (flag) blob = p16(STATIC_AES, blob, false);
  const k3 = await pbkdf2(want, cat(SALT3, hdr2.subarray(0x20, 0x24)));
  blob = p16(k3, blob, false);
  let ok = true;
  for (let i = 0; i < 32; i++) if (blob[i] !== want[i]) { ok = false; break; }
  return { hdr2, plain: s, ok };
}
async function encryptBlock(hdr, plain, key, flag) {
  const L = le32(plain.length);
  hdr = new Uint8Array(hdr);
  const want = await integrityHash(key, plain, L, hdr);
  let blob = p16(await pbkdf2(want, cat(SALT3, hdr.subarray(0x20, 0x24))), want, true);
  if (flag) blob = p16(STATIC_AES, blob, true);
  hdr.set(blob, 0);
  let k2 = await pbkdf2(hdr, SALT2);
  if (flag) k2 = p16(STATIC_AES, k2, true);
  let s = p16(k2, plain, true);
  if ((plain.length & 0xf) && plain.length > 0x10) s = pTail(k2, s, true);
  const k1 = await pbkdf2(await hmacSha1(key, cat(s, L)), SALT1);
  return { hdr: p16(k1, hdr, true), sec: s };
}

// LZ77
export function lz77Decompress(data) {
  const declared = data[0] + (data[1] << 8) + 2;
  if (declared !== data.length) throw new Error('bad compressed size');
  const out = new Uint8Array(1 << 21);
  let pos = 2, op = 0;
  while (pos < data.length) {
    let code = data[pos++];
    for (let i = 0; i < 8; i++) {
      if (pos >= data.length) break;
      code &= 0xff;
      if (code & 0x80) out[op++] = data[pos++];
      else {
        if (pos + 1 >= data.length) break;
        const k = data[pos++];
        let off = op - 1 - ((k >> 4) | (data[pos++] << 4));
        if (off < 0) throw new Error('bad offset');
        for (let j = 0; j < (k & 0x0f) + 3; j++) out[op++] = out[off++];
      }
      code <<= 1;
    }
  }
  return out.subarray(0, op);
}
export function lz77Compress(data) {
  const out = [0, 0];
  const n = data.length;
  const idx = new Map();
  const key3 = (p) => data[p] | (data[p + 1] << 8) | (data[p + 2] << 16);
  const index = (p) => { if (p + 3 <= n) { const k = key3(p); const a = idx.get(k); if (a) a.push(p); else idx.set(k, [p]); } };
  let ip = 0;
  while (ip < n) {
    const cp = out.length; out.push(0); let code = 0;
    for (let bit = 0; bit < 8; bit++) {
      if (ip >= n) break;
      let bestLen = 0, bestOff = 0;
      if (ip + 3 <= n) {
        const cand = idx.get(key3(ip));
        if (cand) {
          const limit = ip - 4096, capp = Math.min(18, n - ip);
          for (let c = cand.length - 1, tries = 0; c >= 0 && tries < 96; c--, tries++) {
            const j = cand[c];
            if (j < limit) break;
            let ml = 3;
            while (ml < capp && data[j + ml] === data[ip + ml]) ml++;
            if (ml > bestLen) { bestLen = ml; bestOff = ip - j; if (ml === capp) break; }
          }
        }
      }
      if (bestLen >= 3 && bestLen <= 18) {
        for (let k = 0; k < bestLen; k++) index(ip + k);
        const o = bestOff - 1;
        out.push(((o & 0x0f) << 4) | ((bestLen - 3) & 0x0f));
        out.push((o >> 4) & 0xff);
        ip += bestLen;
      } else {
        code |= (1 << (7 - bit));
        out.push(data[ip]); index(ip); ip++;
      }
    }
    out[cp] = code;
  }
  const t = out.length - 2;
  out[0] = t & 0xff; out[1] = (t >> 8) & 0xff;
  return new Uint8Array(out);
}

// public API
export function parseHeader(b) {
  if (b.length < 0x44 || !(b[0] === 0x00 && b[1] === 0x33 && b[2] === 0x70 && b[3] === 0x6d)) return null;
  return {
    version1: u32(b, 4), bloque: u32(b, 8), version2: u32(b, 20),
    integer7: u32(b, 0x38), long1: u32(b, 0x3c), totalSize: b.length,
  };
}

// Decrypt an encrypted MP3_* save -> { plain (rbf), meta }
export async function decryptSave(bytes, specialHex) {
  const cab = parseHeader(bytes);
  if (!cab) throw new Error('not a Max Payne 3 save (missing header)');
  const special = hexToBytes(specialHex);
  const key = profileKey(special, cab.version1, cab.version2);
  const hdr = bytes.subarray(0x18, 0x44), sec = bytes.subarray(0x44, 0x44 + cab.bloque);
  for (const flag of [true, false]) {
    const r = await decryptBlock(hdr, sec, cab.bloque, key, flag);
    if (r.ok) {
      const plain = lz77Decompress(r.plain);
      return {
        plain,
        meta: { version1: cab.version1, version2: cab.version2, totalSize: cab.totalSize,
                integer7: cab.integer7, long1: cab.long1, flag },
      };
    }
  }
  throw new Error('this secret key does not open this save (different account)');
}

// Encrypt a plain rbf -> full encrypted MP3_* container bytes
export async function encryptSave(plain, specialHex, meta) {
  const special = hexToBytes(specialHex);
  const v1 = meta.version1 ?? 27;
  const v2 = meta.version2;
  const total = meta.totalSize;
  const flag = meta.flag ?? true;
  const key = profileKey(special, v1, v2);

  const comp = lz77Compress(plain);
  if (0x44 + comp.length > total) throw new Error('compressed data does not fit the container');

  // build a header container of the right size
  const out = new Uint8Array(total);
  // 0x00 magic, 0x04 v1, 0x08 seclen, 0x0C seclen+v1, 0x10 checksum, 0x14 v2
  out.set([0x00, 0x33, 0x70, 0x6d], 0);
  out.set(le32(v1), 4);
  out.set(le32(v2), 20);
  // Blob_1 region (0x18..0x37) is produced by encryptBlock; Integer_7/Long_1 cleartext:
  const hdr = new Uint8Array(0x2c);              // 0x18..0x43
  hdr.set(le32(meta.integer7 ?? 0), 0x20);       // Integer_7 at file 0x38 -> hdr +0x20
  hdr.set(le32(meta.long1 ?? 0), 0x24);          // Long_1 at file 0x3C -> hdr +0x24
  const { hdr: encHdr, sec } = await encryptBlock(hdr, comp, key, flag);
  out.set(encHdr, 0x18);
  out.set(sec, 0x44);
  // sizes + checksum
  out.set(le32(comp.length), 8);
  out.set(le32(comp.length + v1), 12);
  let sum = 0; for (let i = 0x44; i < 0x44 + comp.length; i++) sum = (sum + out[i]) >>> 0;
  out.set(le32(sum), 16);
  return out;
}

// quick format check for the key input
export function looksLikeKey(hex) {
  const h = (hex || '').replace(/[^0-9a-fA-F]/g, '');
  return h.length === 64;
}
