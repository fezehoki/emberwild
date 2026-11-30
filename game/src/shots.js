// Emberwild — the three frozen scenes the screenshots are taken from. Each
// one is a complete game state with the animation clock stopped, so every
// render of the same scene is byte-identical. Nothing here runs the game.
import { generateWorld } from './world.js';
import { WORLD_W, WORLD_H } from './config.js';

function baseState(seed) {
  return {
    mode: 'play',
    time: 8,
    day: 1,
    daysSurvived: 0,
    score: 0,
    hp: 100,
    hunger: 100,
    inv: { wood: 0, stone: 0, berry: 0 },
    world: generateWorld(seed),
    player: { x: WORLD_W / 2, y: WORLD_H / 2, face: 1, moving: false },
    torch: 0,
    msg: null,
    hint: null,
    gathered: 0,
    built: 0,
    repelled: 0,
  };
}

function wolfAt(x, y, face, state = 'chase') {
  return { x, y, face, state, biteAt: 0, repelled: false };
}

// Day 1, morning: the keeper beside a full pine, HUD full, sun up.
function startScene() {
  const s = baseState(7);
  s.time = 8;
  s.player = { x: 560, y: 330, face: 1, moving: false };
  const tree = s.world.trees[0];
  tree.x = 620;
  tree.y = 300;
  s.inv = { wood: 1, stone: 0, berry: 0 };
  s.hint = 'E — gather wood from the pine';
  s.msg = 'Day 1 — gather by daylight';
  return s;
}

// Night, day 2: a campfire blazing, torch in hand, two wolves held at the
// edge of the firelight, moon and stars out.
function nightScene() {
  const s = baseState(21);
  s.time = 52;
  s.day = 2;
  s.daysSurvived = 1;
  s.score = 145;
  s.hp = 82;
  s.hunger = 62;
  s.player = { x: 640, y: 400, face: -1, moving: false };
  s.torch = 30;
  s.inv = { wood: 2, stone: 1, berry: 3 };
  s.world.fires = [{ x: 600, y: 360, fuel: 32 }];
  s.world.wolves = [wolfAt(430, 330, 1), wolfAt(800, 470, -1)];
  s.hint = 'Wolves fear the firelight — stay close';
  s.msg = 'Night 2 — the wolves are hunting';
  return s;
}

// Late afternoon, day 3: a fire built, stores gathered, one wolf watching
// from the treeline as dusk approaches.
function buildScene() {
  const s = baseState(42);
  s.time = 36;
  s.day = 3;
  s.daysSurvived = 2;
  s.score = 310;
  s.hp = 94;
  s.hunger = 78;
  s.player = { x: 700, y: 380, face: -1, moving: false };
  s.inv = { wood: 4, stone: 3, berry: 5 };
  s.world.fires = [{ x: 640, y: 350, fuel: 44 }];
  s.world.wolves = [wolfAt(150, 180, 1, 'stalk')];
  s.hint = 'B — build another campfire before dark';
  s.msg = 'Day 3 — dusk is coming';
  return s;
}

export function buildShot(name) {
  if (name === 'start') return startScene();
  if (name === 'night') return nightScene();
  if (name === 'build') return buildScene();
  return null;
}

export const SHOT_NAMES = ['start', 'night', 'build'];
