// Lumen Rooftop: the screenshot scenes behind ?shot=cover|plant|harvest|
// festival. Each one plays the real rules forward from a fresh garden for a
// fixed number of nights, steered by a simple gardener (water everything,
// plant a staggered mix, harvest only when the scene wants it), so the
// frame is what a real game looks like and the same seed always gives the
// same frame.
import { CROPS, TOOLS } from './config.js';
import {
  newGame, plantSeed, waterPlot, harvestPlot, refillCan, endDay,
  growthStage, cropById,
} from './state.js';
import { layout } from './render.js';

const ROTATION = ['moonradish', 'lanternpepper', 'skytomato', 'starberry', 'cloudbean', 'glowmelon'];

/** Water every planted plot once, refilling the can as needed. */
function waterAll(state) {
  refillCan(state);
  for (let b = 0; b < state.plots.length; b += 1) {
    for (let p = 0; p < state.plots[b].length; p += 1) {
      const plot = state.plots[b][p];
      if (!plot.cropId || plot.wilted) continue;
      if (state.water <= 0) refillCan(state);
      waterPlot(state, b, p);
    }
  }
}

/** Plant the next crop in the rotation into every empty plot. */
function plantRotation(state, dayOffset) {
  let i = dayOffset;
  for (let b = 0; b < state.plots.length; b += 1) {
    for (let p = 0; p < state.plots[b].length; p += 1) {
      const plot = state.plots[b][p];
      if (plot.cropId) continue;
      const cropId = ROTATION[i % ROTATION.length];
      i += 1;
      // Buy the seed if the pouch is empty.
      if (state.seeds[cropId] <= 0) {
        const crop = cropById(cropId);
        if (state.coins >= crop.seedCost) {
          state.coins -= crop.seedCost;
          state.seeds[cropId] += 1;
        } else continue;
      }
      state.selectedCrop = cropId;
      plantSeed(state, b, p);
    }
  }
}

/** Pick every ready crop. */
function harvestAll(state) {
  for (let b = 0; b < state.plots.length; b += 1) {
    for (let p = 0; p < state.plots[b].length; p += 1) {
      if (growthStage(state.plots[b][p]) === 4) harvestPlot(state, b, p);
    }
  }
}

/** Play `nights` full days with the given daily routine. */
function playNights(state, nights, routine) {
  for (let n = 0; n < nights; n += 1) {
    routine(state, n);
    endDay(state);
  }
}

/** Put the gardener's cursor over a bed plot, can in hand, mid-water. */
function poseWatering(state, bed, plot) {
  refillCan(state);
  // A little seed stock, so the seed library reads as a living inventory.
  state.seeds.moonradish = Math.max(state.seeds.moonradish, 3);
  state.seeds.starberry = Math.max(state.seeds.starberry, 2);
  state.seeds.lanternpepper = Math.max(state.seeds.lanternpepper, 1);
  const lo = layout(state);
  const rect = lo.plots[bed * 6 + plot];
  state.mouse = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
  state.tool = TOOLS.WATER;
  state.watering = true;
  state.time = 3.7;
}

function poseSeed(state) {
  refillCan(state);
  state.seeds.moonradish = Math.max(state.seeds.moonradish, 2);
  state.seeds.starberry = Math.max(state.seeds.starberry, 1);
  state.seeds.lanternpepper = Math.max(state.seeds.lanternpepper, 1);
  const lo = layout(state);
  const rect = lo.plots[0];
  state.mouse = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
  state.tool = TOOLS.SEED;
  state.selectedCrop = 'starberry';
  state.time = 2.2;
}

/**
 * Set `state` to the named scene and return nothing. Unknown names stage
 * the cover scene.
 */
export function stageShot(name, state) {
  if (name === 'plant') {
    // Day 2: a fresh garden, first sprouts, seed packet in hand.
    playNights(state, 1, (s, n) => {
      plantRotation(s, n);
      waterAll(s);
    });
    plantRotation(state, 1);
    waterAll(state);
    poseSeed(state);
    return;
  }
  if (name === 'harvest') {
    // Day 16: two weeks of tending, baskets filling, many crops READY.
    playNights(state, 12, (s, n) => {
      if (n % 2 === 0) harvestAll(s);
      plantRotation(s, n);
      waterAll(s);
    });
    // Last three nights: plant nothing new, water, leave everything ready.
    playNights(state, 3, (s) => { waterAll(s); });
    refillCan(state);
    state.seeds.moonradish = Math.max(state.seeds.moonradish, 2);
    state.seeds.starberry = Math.max(state.seeds.starberry, 1);
    state.tool = TOOLS.HARVEST;
    const lo = layout(state);
    const rect = lo.plots[7];
    state.mouse = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
    state.time = 5.1;
    return;
  }
  if (name === 'festival') {
    // Day 14, the full moon: starberries ripe, lanterns lit, calendar starred.
    playNights(state, 9, (s, n) => {
      if (n >= 4) harvestAll(s);
      // From day 9 on, favour starberries for the Festival.
      plantRotation(s, n);
      waterAll(s);
    });
    playNights(state, 4, (s, n) => {
      if (n === 0) {
        // Fill the last empty beds with starberries for the Festival.
        for (let b = 0; b < s.plots.length; b += 1) {
          for (let p = 0; p < s.plots[b].length; p += 1) {
            if (s.plots[b][p].cropId) continue;
            if (s.seeds.starberry <= 0 && s.coins >= 10) {
              s.coins -= 10;
              s.seeds.starberry += 1;
            }
            s.selectedCrop = 'starberry';
            plantSeed(s, b, p);
          }
        }
      }
      waterAll(s);
    });
    poseWatering(state, 1, 3);
    return;
  }
  // Cover: day 13, the night before the Festival — beds at every stage,
  // starberries nearly ripe, can in hand over a thirsty bed.
  playNights(state, 11, (s, n) => {
    if (n % 3 === 0) harvestAll(s);
    plantRotation(s, n);
    waterAll(s);
  });
  // Last night: pick the ripe ones and sow fresh seed, so the frame holds
  // seeds, sprouts, growing plants and ready crops all at once.
  playNights(state, 1, (s) => {
    harvestAll(s);
    plantRotation(s, 11);
    waterAll(s);
  });
  poseWatering(state, 2, 1);
}

export function freshShotState(name, seed) {
  const state = newGame(seed);
  stageShot(name, state);
  return state;
}
