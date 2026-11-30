// Emberwild — small seeded random helpers. The live game and the screenshot
// scenes share one generator, so a scene can be rebuilt exactly from its seed.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function rangeInt(rng, min, max) {
  return Math.floor(range(rng, min, max + 1));
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// Points spread with a minimum gap, so trees and rocks never pile on one spot.
export function scatter(rng, count, margin, minGap, tries = 400) {
  const pts = [];
  for (let n = 0; n < count; n++) {
    let p = null;
    for (let t = 0; t < tries; t++) {
      const x = range(rng, margin, 1280 - margin);
      const y = range(rng, margin + 40, 720 - margin);
      const ok = pts.every((q) => (q.x - x) ** 2 + (q.y - y) ** 2 > minGap * minGap);
      if (ok) {
        p = { x, y };
        break;
      }
    }
    if (p) pts.push(p);
  }
  return pts;
}
