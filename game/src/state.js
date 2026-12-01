// Lumen Rooftop: the game state and its rules. No drawing here — this file
// is the garden itself: plots, seeds, water, days, coins and goals.
import {
  BEDS, PLOTS_PER_BED, CAN_CAPACITY, START_COINS, START_WATER,
  CROPS, SEASON_DAYS, FESTIVAL_DAY, FESTIVAL_WINDOW, GOALS, WEATHER,
  STAGE_READY,
} from './config.js';
import { makeRng, weightedPick } from './rng.js';

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

export function emptyPlot() {
  return { cropId: null, progress: 0, moisture: 1, dryDays: 0, picksLeft: 0, wilted: false };
}

export function newGame(seed = 7) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    day: 1,
    coins: START_COINS,
    earned: 0,
    water: START_WATER,
    selectedCrop: 'moonradish',
    tool: 'seed',
    seeds: {},
    harvest: {},
    plots: [],
    goalsDone: {},
    goalProgress: {},
    weather: [],
    log: [],
    over: false,
    stars: 0,
    totalHarvested: 0,
    starberries: 0,
    message: 'Welcome to the rooftop, Wren. Plant something before moonrise.',
    messageUntil: 0,
    floaters: [],
    particles: [],
    fireflies: [],
    time: 0,
  };
  for (const crop of CROPS) {
    state.seeds[crop.id] = 0;
    state.harvest[crop.id] = 0;
  }
  state.seeds.moonradish = 4;
  state.seeds.lanternpepper = 2;
  state.seeds.skytomato = 2;
  for (let b = 0; b < BEDS; b += 1) {
    const bed = [];
    for (let p = 0; p < PLOTS_PER_BED; p += 1) bed.push(emptyPlot());
    state.plots.push(bed);
  }
  // One weather roll per day of the season, fixed at the start.
  for (let d = 1; d <= SEASON_DAYS; d += 1) {
    state.weather.push(weightedPick(rng, [WEATHER.CLEAR, WEATHER.DRIZZLE, WEATHER.WIND], (w) => (w === WEATHER.CLEAR ? 6 : w === WEATHER.DRIZZLE ? 2 : 2)));
  }
  for (let i = 0; i < 26; i += 1) {
    state.fireflies.push({
      x: rng() * 1280, y: 120 + rng() * 420, phase: rng() * Math.PI * 2,
      speed: 0.2 + rng() * 0.5, size: 1 + rng() * 2,
    });
  }
  return state;
}

export function weatherToday(state) {
  return state.weather[state.day - 1] || WEATHER.CLEAR;
}

export function isFestivalDay(state) {
  return state.day === FESTIVAL_DAY;
}

export function isFestivalWindow(state) {
  return state.day >= FESTIVAL_WINDOW[0] && state.day <= FESTIVAL_WINDOW[1];
}

export function sellPrice(state, crop) {
  if (crop.id === 'starberry' && isFestivalWindow(state)) return crop.sell * 2;
  return crop.sell;
}

export function growthStage(plot) {
  if (!plot.cropId) return -1;
  if (plot.wilted) return -2;
  const p = plot.progress;
  if (p <= 0.02) return 0;
  if (p < 0.35) return 1;
  if (p < 0.7) return 2;
  if (p < 1) return 3;
  return STAGE_READY;
}

export function plantedCount(state) {
  let n = 0;
  for (const bed of state.plots) for (const plot of bed) if (plot.cropId) n += 1;
  return n;
}

export function readyCount(state) {
  let n = 0;
  for (const bed of state.plots) for (const plot of bed) if (plot.cropId && growthStage(plot) === STAGE_READY) n += 1;
  return n;
}

export function say(state, text) {
  state.message = text;
  state.messageUntil = state.time + 4;
}

export function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color: color || '#ffe9a8', age: 0 });
}

export function burst(state, x, y, color, n) {
  for (let i = 0; i < (n || 10); i += 1) {
    state.particles.push({
      x, y,
      vx: (state.rng() - 0.5) * 90, vy: -20 - state.rng() * 70,
      age: 0, life: 0.5 + state.rng() * 0.5, color, size: 1.5 + state.rng() * 2.5,
    });
  }
}

/** Plant the selected seed in a plot. Returns true when something changed. */
export function plantSeed(state, bedIndex, plotIndex) {
  const plot = state.plots[bedIndex][plotIndex];
  if (plot.cropId) return false;
  const crop = cropById(state.selectedCrop);
  if (!crop) return false;
  if (state.seeds[crop.id] <= 0) {
    say(state, `No ${crop.name} seeds left — buy more from the Seed Library.`);
    return false;
  }
  state.seeds[crop.id] -= 1;
  plot.cropId = crop.id;
  plot.progress = 0;
  plot.dryDays = 0;
  plot.wilted = false;
  plot.picksLeft = crop.id === 'cloudbean' ? 3 : 1;
  say(state, `Planted ${crop.name}. Water it tonight and it will grow.`);
  return true;
}

/** Water a plot with the can. Returns true when something changed. */
export function waterPlot(state, bedIndex, plotIndex) {
  const plot = state.plots[bedIndex][plotIndex];
  if (!plot.cropId) {
    say(state, 'Nothing planted here to water.');
    return false;
  }
  if (plot.wilted) {
    say(state, 'That plant has wilted — clear it with the trowel.');
    return false;
  }
  if (state.water <= 0) {
    say(state, 'The can is empty! Refill at the rooftop tap (R).');
    return false;
  }
  if (plot.moisture >= 3) {
    say(state, 'That soil is soaked already.');
    return false;
  }
  state.water -= 1;
  plot.moisture = Math.min(3, plot.moisture + 2);
  plot.dryDays = 0;
  return true;
}

/** Harvest a ready crop. Returns the coins earned, or 0. */
export function harvestPlot(state, bedIndex, plotIndex) {
  const plot = state.plots[bedIndex][plotIndex];
  if (!plot.cropId || growthStage(plot) !== STAGE_READY) return 0;
  const crop = cropById(plot.cropId);
  const price = sellPrice(state, crop);
  state.coins += price;
  state.earned += price;
  state.harvest[crop.id] += 1;
  state.totalHarvested += 1;
  if (crop.id === 'starberry') state.starberries += 1;
  plot.picksLeft -= 1;
  if (plot.picksLeft > 0) {
    // Cloudbeans regrow: back to growing, ready again in two nights.
    plot.progress = 0.55;
    say(state, `${crop.name} picked (+${price} coins). The vine grows back!`);
  } else {
    const left = emptyPlot();
    left.moisture = 2; // a harvested bed leaves rich, damp soil
    state.plots[bedIndex][plotIndex] = left;
    say(state, `${crop.name} harvested (+${price} coins).`);
  }
  checkGoals(state);
  return price;
}

/** Clear a wilted or empty plot with the trowel. */
export function clearPlot(state, bedIndex, plotIndex) {
  const plot = state.plots[bedIndex][plotIndex];
  if (!plot.cropId) return false;
  if (!plot.wilted && growthStage(plot) === STAGE_READY) {
    say(state, 'That one is ready to pick — use the harvest basket!');
    return false;
  }
  state.plots[bedIndex][plotIndex] = emptyPlot();
  say(state, plot.wilted ? 'Wilted plant cleared. The soil rests.' : 'Plant pulled up.');
  return true;
}

/** Buy one seed packet from the Seed Library. */
export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (state.coins < crop.seedCost) {
    say(state, `Not enough coins for ${crop.name} seeds (${crop.seedCost} coins).`);
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  say(state, `Bought a ${crop.name} seed packet.`);
  return true;
}

/** Refill the watering can at the rooftop tap. */
export function refillCan(state) {
  if (state.water >= CAN_CAPACITY) {
    say(state, 'The can is already full.');
    return false;
  }
  state.water = CAN_CAPACITY;
  say(state, 'Can refilled at the tap. Cold moon-water, best kind.');
  return true;
}

function goalValue(state, goal) {
  if (goal.kind === 'harvest') return state.totalHarvested;
  if (goal.kind === 'starberry') return state.starberries;
  if (goal.kind === 'earned') return state.earned;
  if (goal.kind === 'planted') return plantedCount(state);
  return 0;
}

export function checkGoals(state) {
  for (const goal of GOALS) {
    if (state.goalsDone[goal.id]) continue;
    if (goal.untilDay && state.day > goal.untilDay) continue;
    if (goalValue(state, goal) >= goal.target) {
      state.goalsDone[goal.id] = true;
      state.coins += goal.reward;
      state.earned += goal.reward;
      say(state, `Seed Library goal done: ${goal.text} (+${goal.reward} coins!)`);
      burst(state, 640, 120, '#ffd76a', 26);
    }
  }
}

/**
 * End the day: every planted crop grows overnight. Moist soil grows a full
 * step; dry soil half a step; two dry nights in a row wilts the plant.
 * Drizzle waters every bed for free; wind dries the soil an extra step.
 * The full moon (day 14) doubles overnight growth.
 */
export function endDay(state) {
  if (state.over) return;
  const weather = weatherToday(state);
  const fullMoon = state.day === FESTIVAL_DAY;
  let grew = 0;
  let wilted = 0;
  for (const bed of state.plots) {
    for (const plot of bed) {
      if (!plot.cropId || plot.wilted) continue;
      const crop = cropById(plot.cropId);
      let step = 1 / crop.days;
      if (plot.moisture <= 0) {
        step *= 0.5;
        plot.dryDays += 1;
      } else {
        plot.dryDays = 0;
      }
      if (fullMoon) step *= 2;
      const before = plot.progress;
      plot.progress = Math.min(1, plot.progress + step);
      if (plot.progress > before) grew += 1;
      if (weather === WEATHER.DRIZZLE) plot.moisture = Math.min(3, plot.moisture + 1);
      plot.moisture = Math.max(0, plot.moisture - (weather === WEATHER.WIND ? 2 : 1));
      if (plot.dryDays >= 2) {
        plot.wilted = true;
        wilted += 1;
      }
    }
  }
  const notes = [];
  if (grew > 0) notes.push(`${grew} crop${grew === 1 ? '' : 's'} grew`);
  if (wilted > 0) notes.push(`${wilted} wilted from thirst`);
  if (weather === WEATHER.DRIZZLE) notes.push('drizzle watered the beds');
  if (fullMoon) notes.push('the full moon doubled growth');
  state.day += 1;
  if (state.day > SEASON_DAYS) {
    state.over = true;
    state.stars = state.earned >= 400 ? 3 : state.earned >= 250 ? 2 : state.earned >= 120 ? 1 : 0;
    say(state, 'The season ends. The Seed Library counts your harvest.');
  } else {
    const tomorrow = weatherToday(state);
    say(state, `Day ${state.day} — ${notes.join(', ') || 'a quiet night'}. Tomorrow: ${tomorrow}.`);
  }
  checkGoals(state);
}
