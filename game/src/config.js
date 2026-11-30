// Emberwild — tuning constants. One job: every number the game balances on,
// in one place, so a tweak never means hunting through the other files.
export const WORLD_W = 1280;
export const WORLD_H = 720;

export const DAY_LENGTH = 60; // seconds per full day/night cycle
export const DUSK_START = 40; // day fades into dusk at this second
export const NIGHT_START = 48; // full night from this second
export const DAY_START = 0; // a new day begins at second 0

export const PLAYER_SPEED = 175; // px per second
export const PLAYER_R = 14;

export const GATHER_RANGE = 54; // px from a node to gather it
export const GATHER_COOLDOWN = 0.35; // seconds between gathers

export const TREE_WOOD = 3; // gathers one tree gives
export const ROCK_STONE = 2; // gathers one rock gives
export const BUSH_BERRY = 2; // gathers one bush gives

export const CAMPFIRE_COST = { wood: 3, stone: 2 };
export const CAMPFIRE_FUEL = 50; // seconds a fire burns bright
export const CAMPFIRE_LIGHT = 165; // px radius of bright firelight
export const CAMPFIRE_SAFE = 135; // wolves will not cross inside this radius
export const EMBER_SAFE = 70; // a burnt-down fire still guards this far

export const TORCH_COST = { wood: 1 };
export const TORCH_TIME = 45; // seconds a torch burns
export const TORCH_LIGHT = 95; // px radius of torch light
export const TORCH_SAFE = 62; // wolves keep this far from a lit torch

export const HUNGER_DRAIN = 0.55; // hunger per second
export const BERRY_FOOD = 22; // hunger restored by one berry
export const STARVE_DRAIN = 2; // health per second while hunger is 0

export const WOLF_SPEED = 96;
export const WOLF_R = 16;
export const WOLF_BITE = 12; // health lost per bite
export const WOLF_BITE_COOLDOWN = 1.0; // seconds between bites
export const WOLVES_PER_NIGHT = 2; // base wolves, +1 every second night

export const SCORE_DAY = 100;
export const SCORE_GATHER = 5;
export const SCORE_BUILD = 25;
export const SCORE_REPEL = 10; // a wolf driven off by firelight

export const WORLD_SEED = 20261201; // the live game's fixed seed: same forest every run
