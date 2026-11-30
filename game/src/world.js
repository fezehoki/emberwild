// Emberwild — the forest itself: where the trees, rocks and berry bushes grow,
// and the campfires and wolves that appear in it. Pure data plus small queries;
// nothing here draws or reads input.
import { WORLD_W, WORLD_H, TREE_WOOD, ROCK_STONE, BUSH_BERRY } from './config.js';
import { mulberry32, scatter } from './random.js';

export function generateWorld(seed) {
  const rng = mulberry32(seed);
  const trees = scatter(rng, 14, 60, 74).map((p) => ({
    ...p, kind: 'tree', amount: TREE_WOOD, max: TREE_WOOD, sway: rng() * 6.28,
  }));
  const rocks = scatter(rng, 8, 60, 84).map((p) => ({
    ...p, kind: 'rock', amount: ROCK_STONE, max: ROCK_STONE, rot: rng() * 6.28,
  }));
  const bushes = scatter(rng, 10, 60, 70).map((p) => ({
    ...p, kind: 'bush', amount: BUSH_BERRY, max: BUSH_BERRY, sway: rng() * 6.28,
  }));
  // Static decoration: grass tufts and pebbles that never move or change.
  const deco = [];
  for (let i = 0; i < 130; i++) {
    deco.push({
      x: rng() * WORLD_W, y: 40 + rng() * (WORLD_H - 80),
      s: 2 + rng() * 4, tone: rng(),
    });
  }
  // A clear patch in the middle where the keeper starts: no node may sit there.
  const clear = { x: WORLD_W / 2, y: WORLD_H / 2, r: 90 };
  for (const list of [trees, rocks, bushes]) {
    for (let i = list.length - 1; i >= 0; i--) {
      const n = list[i];
      if ((n.x - clear.x) ** 2 + (n.y - clear.y) ** 2 < clear.r * clear.r) list.splice(i, 1);
    }
  }
  return { seed, trees, rocks, bushes, deco, fires: [], wolves: [] };
}

export function allNodes(world) {
  return [...world.trees, ...world.rocks, ...world.bushes];
}

// The nearest living node of any kind within range of a point, or null.
export function nearestNode(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist * maxDist;
  for (const n of allNodes(world)) {
    if (n.amount <= 0) continue;
    const d = (n.x - x) ** 2 + (n.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

// Wolves spawn just outside the treeline, on a random edge.
export function spawnEdgePoint(rng) {
  const side = Math.floor(rng() * 4);
  if (side === 0) return { x: -30, y: 60 + rng() * (WORLD_H - 120) };
  if (side === 1) return { x: WORLD_W + 30, y: 60 + rng() * (WORLD_H - 120) };
  if (side === 2) return { x: 60 + rng() * (WORLD_W - 120), y: -30 };
  return { x: 60 + rng() * (WORLD_W - 120), y: WORLD_H + 30 };
}
