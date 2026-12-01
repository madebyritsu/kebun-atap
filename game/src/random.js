// Kebun Atap — deterministic seeded random numbers.
// The renderer resets the seed at the start of every frame, so the same game state
// always draws the same pixels: screenshots are reproducible, and the live game
// never flickers between frames.
let seed = 20261205;

export function setSeed(nextSeed) {
  seed = (nextSeed >>> 0) || 1;
}

export function rnd() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

export function pick(list) {
  return list[Math.floor(rnd() * list.length)];
}

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (n & 255) + amount));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}
