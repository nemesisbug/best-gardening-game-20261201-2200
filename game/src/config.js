// Lumen Rooftop: tuning and content for a moonlit rooftop garden game.
// Every number that shapes the economy lives here, so the balance can be
// read (and argued about) in one place.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const SEASON_DAYS = 28;
export const SEASON_NAME = 'Moon of First Rain';
export const FESTIVAL_DAY = 14; // full moon: the Moon Festival
export const FESTIVAL_WINDOW = [12, 16]; // Starberries pay double on these days

export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const BED_X = 250;
export const BED_Y = 250;
export const BED_W = 150;
export const BED_H = 300;
export const BED_GAP = 22;
export const PLOT_ROWS = 3;
export const PLOT_COLS = 2;

export const CAN_CAPACITY = 12;
export const START_COINS = 40;
export const START_WATER = 12;

// Growth stages, shown as 0..4 on the beds (0 = seed, 4 = ready to pick).
export const STAGE_SEED = 0;
export const STAGE_SPROUT = 1;
export const STAGE_GROWING = 2;
export const STAGE_MATURE = 3;
export const STAGE_READY = 4;

// A crop: id, display name, days to ripen, seed price, sell price, colour
// story, and a one-line flavour note for the seed packet.
export const CROPS = [
  {
    id: 'moonradish', name: 'Moonradish', days: 2, seedCost: 3, sell: 8,
    leaf: '#9fe870', fruit: '#f4f6ff', glow: '#cfe6ff',
    note: 'Quick and pale. Pays for itself by breakfast.',
  },
  {
    id: 'lanternpepper', name: 'Lantern Pepper', days: 3, seedCost: 5, sell: 14,
    leaf: '#3fae6a', fruit: '#ffb347', glow: '#ffd28a',
    note: 'Glows softly. Moths love it; so do cooks.',
  },
  {
    id: 'skytomato', name: 'Sky Tomato', days: 4, seedCost: 6, sell: 18,
    leaf: '#2f9e5f', fruit: '#ff5d73', glow: '#ff8fa3',
    note: 'Heavy, red, honest. The rooftop staple.',
  },
  {
    id: 'starberry', name: 'Starberry', days: 5, seedCost: 10, sell: 30,
    leaf: '#4cc38a', fruit: '#b388ff', glow: '#d9b8ff',
    note: 'Sweetest under a full moon. Double at the Festival.',
  },
  {
    id: 'cloudbean', name: 'Cloudbean', days: 6, seedCost: 9, sell: 26,
    leaf: '#57b25e', fruit: '#e8f7d9', glow: '#f2ffe0',
    note: 'A patient vine. Pick it three times, not once.',
  },
  {
    id: 'glowmelon', name: 'Glowmelon', days: 7, seedCost: 14, sell: 45,
    leaf: '#2e8b57', fruit: '#7fe3a8', glow: '#a9f5c8',
    note: 'A week of watering for one luminous melon.',
  },
];

// Moon phases by day of the season (0 = new moon, 4 = full moon on day 14).
// Illumination follows the lunar cycle, so day 14 is a full moon.
export function moonPhase(day) {
  const d = ((day - 1) % SEASON_DAYS) / SEASON_DAYS;
  const lit = (1 - Math.cos(2 * Math.PI * d)) / 2;
  if (lit < 0.15) return 0;
  if (lit < 0.4) return 1;
  if (lit < 0.6) return 2;
  if (lit < 0.85) return 3;
  return 4;
}
export const MOON_NAMES = ['New Moon', 'Crescent', 'Half Moon', 'Gibbous', 'Full Moon'];

// Weather kinds. Drizzle waters every bed for free overnight; wind dries
// the soil an extra step; clear nights are plain.
export const WEATHER = { CLEAR: 'clear', DRIZZLE: 'drizzle', WIND: 'wind' };
export const WEATHER_LABEL = {
  clear: 'Clear night',
  drizzle: 'Drizzle — free water',
  wind: 'Windy — soil dries fast',
};

// Season goals: the things the Seed Library asks Wren to do. Each pays
// its reward in coins the moment it is done.
export const GOALS = [
  { id: 'first-harvest', text: 'Harvest any 5 crops', reward: 15, target: 5, kind: 'harvest' },
  { id: 'festival', text: 'Harvest 6 Starberries by Day 16', reward: 40, target: 6, kind: 'starberry', untilDay: 16 },
  { id: 'feast', text: 'Earn 150 coins in one season', reward: 30, target: 150, kind: 'earned' },
  { id: 'full-bed', text: 'Have all 24 plots planted at once', reward: 20, target: 24, kind: 'planted' },
];

export const TOOLS = {
  SEED: 'seed',
  WATER: 'water',
  HARVEST: 'harvest',
  TROWEL: 'trowel',
};
export const TOOL_ORDER = [TOOLS.SEED, TOOLS.WATER, TOOLS.HARVEST, TOOLS.TROWEL];
export const TOOL_LABEL = {
  seed: 'Seeds',
  water: 'Watering Can',
  harvest: 'Harvest Basket',
  trowel: 'Trowel',
};
export const TOOL_KEY = { seed: '1', water: '2', harvest: '3', trowel: '4' };
