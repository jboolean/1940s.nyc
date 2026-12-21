/** A repeatable number from 0 to 1 for a building or a detail of it. */
export const seeded = (...parts: (string | number)[]) => {
  // FNV-1a with a final mix; the browser needs the same numbers as Node.
  let hash = 0x811c9dc5;
  for (const letter of parts.join('/')) {
    hash = Math.imul(hash ^ letter.codePointAt(0)!, 0x01000193);
  }
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32;
};
