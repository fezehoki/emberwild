// Emberwild — the game itself: state, the update loop, gathering, crafting,
// hunger, wolves, day and night. Rendering lives in render.js, the forest in
// world.js, the frozen screenshot scenes in shots.js.
import {
  WORLD_W, WORLD_H, DAY_LENGTH, DUSK_START, NIGHT_START,
  PLAYER_SPEED, PLAYER_R, GATHER_RANGE, GATHER_COOLDOWN,
  CAMPFIRE_COST, CAMPFIRE_FUEL, CAMPFIRE_SAFE, EMBER_SAFE,
  TORCH_COST, TORCH_TIME, TORCH_SAFE,
  HUNGER_DRAIN, BERRY_FOOD, STARVE_DRAIN,
  WOLF_SPEED, WOLF_BITE, WOLF_BITE_COOLDOWN, WOLVES_PER_NIGHT,
  SCORE_DAY, SCORE_GATHER, SCORE_BUILD, SCORE_REPEL,
  WORLD_SEED,
} from './config.js';
import { generateWorld, nearestNode, spawnEdgePoint } from './world.js';
import { mulberry32 } from './random.js';
import { Keys } from './input.js';
import { draw } from './render.js';
import { buildShot } from './shots.js';
import { sfx } from './audio.js';

function freshState() {
  return {
    mode: 'title',
    time: 8,
    day: 1,
    daysSurvived: 0,
    score: 0,
    hp: 100,
    hunger: 100,
    inv: { wood: 0, stone: 0, berry: 0 },
    world: generateWorld(WORLD_SEED),
    player: { x: WORLD_W / 2, y: WORLD_H / 2, face: 1, moving: false },
    torch: 0,
    gatherAt: 0,
    msg: null,
    msgAt: 0,
    hint: null,
    gathered: 0,
    built: 0,
    repelled: 0,
    wolvesSpawned: 0,
  };
}

function say(s, text) {
  s.msg = text;
  s.msgAt = s.time;
}

function isNight(s) {
  return s.time >= NIGHT_START;
}

function fireCover(s, x, y) {
  // The strongest firelight guarding a point: a lit fire, an ember bed, or none.
  let best = 0;
  for (const f of s.world.fires) {
    const d = Math.hypot(f.x - x, f.y - y);
    if (f.fuel > 0 && d < CAMPFIRE_SAFE) best = Math.max(best, CAMPFIRE_SAFE - d);
    else if (f.fuel <= 0 && d < EMBER_SAFE) best = Math.max(best, EMBER_SAFE - d);
  }
  return best;
}

function gather(s) {
  const p = s.player;
  const node = nearestNode(s.world, p.x, p.y, GATHER_RANGE);
  if (!node) {
    say(s, 'Nothing to gather here — walk to a tree, rock or bush');
    return;
  }
  node.amount -= 1;
  s.gathered += 1;
  s.score += SCORE_GATHER;
  if (node.kind === 'tree') {
    s.inv.wood += 1;
    say(s, 'Gathered wood');
  } else if (node.kind === 'rock') {
    s.inv.stone += 1;
    say(s, 'Gathered stone');
  } else {
    s.inv.berry += 1;
    say(s, 'Gathered berries');
  }
  sfx.gather();
}

function buildCampfire(s) {
  const p = s.player;
  if (s.inv.wood < CAMPFIRE_COST.wood || s.inv.stone < CAMPFIRE_COST.stone) {
    say(s, `Campfire needs ${CAMPFIRE_COST.wood} wood + ${CAMPFIRE_COST.stone} stone`);
    return;
  }
  s.inv.wood -= CAMPFIRE_COST.wood;
  s.inv.stone -= CAMPFIRE_COST.stone;
  s.world.fires.push({ x: p.x + p.face * 44, y: p.y + 18, fuel: CAMPFIRE_FUEL });
  s.built += 1;
  s.score += SCORE_BUILD;
  say(s, 'Campfire built — its light keeps wolves away');
  sfx.build();
}

function lightTorch(s) {
  if (s.inv.wood < TORCH_COST.wood) {
    say(s, 'A torch needs 1 wood');
    return;
  }
  if (s.torch > 0) {
    say(s, 'Your torch is already burning');
    return;
  }
  s.inv.wood -= TORCH_COST.wood;
  s.torch = TORCH_TIME;
  say(s, 'Torch lit');
  sfx.build();
}

function eatBerry(s) {
  if (s.inv.berry <= 0) {
    say(s, 'No berries — gather from a bush');
    return;
  }
  if (s.hunger >= 100) {
    say(s, 'Already full');
    return;
  }
  s.inv.berry -= 1;
  s.hunger = Math.min(100, s.hunger + BERRY_FOOD);
  say(s, 'Ate a berry (+food)');
  sfx.eat();
}

function spawnWolves(s, rng) {
  const want = WOLVES_PER_NIGHT + Math.floor((s.day - 1) / 2);
  while (s.wolvesSpawned < want) {
    const p = spawnEdgePoint(rng);
    s.world.wolves.push({ ...p, face: 1, state: 'chase', biteAt: 0, repelled: false });
    s.wolvesSpawned += 1;
  }
}

function updateWolves(s, dt, rng) {
  const p = s.player;
  const guarded = fireCover(s, p.x, p.y);
  for (const w of s.world.wolves) {
    const dx = p.x - w.x;
    const dy = p.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    w.face = dx >= 0 ? 1 : -1;
    const torchGuard = s.torch > 0 && d < TORCH_SAFE;
    const fireGuard = guarded > 0 && d < CAMPFIRE_SAFE;
    if (w.state === 'flee') {
      // Dawn: run for the nearest edge and leave.
      const ex = w.x < WORLD_W / 2 ? -40 : WORLD_W + 40;
      const ey = w.y < WORLD_H / 2 ? -40 : WORLD_H + 40;
      const fx = ex - w.x;
      const fy = ey - w.y;
      const fd = Math.hypot(fx, fy) || 1;
      w.x += (fx / fd) * WOLF_SPEED * 1.3 * dt;
      w.y += (fy / fd) * WOLF_SPEED * 1.3 * dt;
      continue;
    }
    if (fireGuard || torchGuard) {
      // Driven back: back away from the light, then circle at a distance.
      if (!w.repelled) {
        w.repelled = true;
        s.repelled += 1;
        s.score += SCORE_REPEL;
      }
      w.x -= (dx / d) * WOLF_SPEED * 0.7 * dt;
      w.y -= (dy / d) * WOLF_SPEED * 0.7 * dt;
      continue;
    }
    w.x += (dx / d) * WOLF_SPEED * dt;
    w.y += (dy / d) * WOLF_SPEED * dt;
    if (d < 30 && s.time - w.biteAt > WOLF_BITE_COOLDOWN) {
      w.biteAt = s.time;
      s.hp -= WOLF_BITE;
      say(s, 'A wolf bites you!');
      sfx.hurt();
    }
  }
  s.world.wolves = s.world.wolves.filter(
    (w) => w.x > -60 && w.x < WORLD_W + 60 && w.y > -60 && w.y < WORLD_H + 60,
  );
}

function computeHint(s) {
  const p = s.player;
  const node = nearestNode(s.world, p.x, p.y, GATHER_RANGE);
  if (node) {
    const name = node.kind === 'tree' ? 'wood' : node.kind === 'rock' ? 'stone' : 'berries';
    return `E — gather ${name}`;
  }
  if (s.inv.wood >= CAMPFIRE_COST.wood && s.inv.stone >= CAMPFIRE_COST.stone) {
    return 'B — build campfire (3 wood + 2 stone)';
  }
  if (s.inv.berry > 0 && s.hunger < 70) return 'Q — eat a berry';
  if (s.inv.wood >= 1 && s.torch <= 0 && isNight(s)) return 'T — light a torch (1 wood)';
  return 'WASD — walk · E — gather';
}

function update(s, dt, keys, rng) {
  if (s.mode !== 'play') return;
  const prevTime = s.time;
  s.time += dt;
  if (s.time >= DAY_LENGTH) {
    s.time -= DAY_LENGTH;
    s.day += 1;
    s.daysSurvived += 1;
    s.score += SCORE_DAY;
    s.wolvesSpawned = 0;
    for (const w of s.world.wolves) w.state = 'flee';
    say(s, `Day ${s.day} — you survived the night`);
    sfx.dawn();
  }
  // Hunger and starvation.
  s.hunger = Math.max(0, s.hunger - HUNGER_DRAIN * dt);
  if (s.hunger <= 0) s.hp -= STARVE_DRAIN * dt;
  // Fire and torch burn down.
  for (const f of s.world.fires) f.fuel = Math.max(0, f.fuel - dt);
  if (s.torch > 0) s.torch = Math.max(0, s.torch - dt);
  // Movement.
  const mv = keys.moveVector();
  const p = s.player;
  p.moving = mv.x !== 0 || mv.y !== 0;
  if (p.moving) {
    p.x = Math.max(PLAYER_R + 4, Math.min(WORLD_W - PLAYER_R - 4, p.x + mv.x * PLAYER_SPEED * dt));
    p.y = Math.max(PLAYER_R + 44, Math.min(WORLD_H - PLAYER_R - 4, p.y + mv.y * PLAYER_SPEED * dt));
    if (mv.x !== 0) p.face = mv.x > 0 ? 1 : -1;
  }
  // Actions, one press each.
  s.gatherAt = Math.max(0, s.gatherAt - dt);
  if (keys.wasPressed('e') || keys.wasPressed(' ')) {
    if (s.gatherAt <= 0) {
      gather(s);
      s.gatherAt = GATHER_COOLDOWN;
    }
  }
  if (keys.wasPressed('b')) buildCampfire(s);
  if (keys.wasPressed('t')) lightTorch(s);
  if (keys.wasPressed('q')) eatBerry(s);
  // Wolves arrive with the night.
  if (isNight(s) && prevTime < NIGHT_START) {
    spawnWolves(s, rng);
    sfx.wolf();
  }
  if (s.world.wolves.length > 0) updateWolves(s, dt, rng);
  s.hint = computeHint(s);
  if (s.msg && s.time - s.msgAt > 4 && s.time > s.msgAt) s.msg = null;
  if (s.hp <= 0) {
    s.hp = 0;
    s.mode = 'over';
  }
}

function startLoop(canvas, initial) {
  const ctx = canvas.getContext('2d');
  const keys = new Keys();
  keys.attach();
  let s = initial;
  const rng = mulberry32(WORLD_SEED + 99);
  let last = performance.now();
  let frozen = false;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!frozen) update(s, dt, keys, rng);
    draw(ctx, s, now / 1000);
    keys.endFrame();
    if (!frozen) requestAnimationFrame(frame);
  }

  window.addEventListener('keydown', (e) => {
    if (s.mode === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      s.mode = 'play';
      say(s, 'Day 1 — gather by daylight');
    } else if (s.mode === 'over' && (e.key === 'r' || e.key === 'R')) {
      s = freshState();
      s.mode = 'play';
    }
  });
  canvas.addEventListener('click', () => {
    if (s.mode === 'title') {
      s.mode = 'play';
      say(s, 'Day 1 — gather by daylight');
    } else if (s.mode === 'over') {
      s = freshState();
      s.mode = 'play';
    }
  });

  // Screenshot scenes: one frozen render, no loop, no input.
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    const scene = buildShot(shot);
    if (scene) {
      s = scene;
      frozen = true;
      draw(ctx, s, 3.7);
      return;
    }
  }
  requestAnimationFrame(frame);
}

const canvas = document.getElementById('game');
startLoop(canvas, freshState());
