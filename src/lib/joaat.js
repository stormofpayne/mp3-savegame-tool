// Jenkins one-at-a-time hash, as the RAGE engine uses it: the text is lower-cased first.
// The game refers to levels, stats and settings by this hash of their names.
export function joaat(text) {
  let hash = 0;
  for (const character of text.toLowerCase()) {
    hash = (hash + character.charCodeAt(0)) >>> 0;
    hash = (hash + (hash << 10)) >>> 0;
    hash = (hash ^ (hash >>> 6)) >>> 0;
  }
  hash = (hash + (hash << 3)) >>> 0;
  hash = (hash ^ (hash >>> 11)) >>> 0;
  hash = (hash + (hash << 15)) >>> 0;
  return hash;
}
