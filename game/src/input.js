// Lumen Rooftop: mouse and keyboard. The canvas is scaled to the window,
// so every pointer position is mapped back into the game's 1280×720 space.
// Input reads the live state through `game.state`, so a restart swaps the
// garden without re-wiring listeners.
import { VIEW_W, VIEW_H, TOOL_ORDER, TOOL_KEY, TOOLS } from './config.js';
import { layout } from './render.js';
import {
  plantSeed, waterPlot, harvestPlot, clearPlot, buySeed, refillCan,
  endDay, say, addFloater, burst, cropById,
} from './state.js';
import { sfx, toggleMute, startPad } from './audio.js';

function toGame(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW_W,
    y: ((clientY - rect.top) / rect.height) * VIEW_H,
  };
}

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function useToolOnPlot(state, bed, plot, lo) {
  const rect = lo.plots[bed * 6 + plot];
  const center = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
  if (state.tool === TOOLS.SEED) {
    if (plantSeed(state, bed, plot)) {
      sfx.plant();
      burst(state, center.x, center.y, '#9fe870', 8);
    } else sfx.error();
  } else if (state.tool === TOOLS.WATER) {
    if (waterPlot(state, bed, plot)) {
      sfx.water();
      state.watering = true;
      setTimeout(() => { state.watering = false; }, 350);
      burst(state, center.x, center.y - 10, '#7ec8ff', 10);
    } else sfx.error();
  } else if (state.tool === TOOLS.HARVEST) {
    const earned = harvestPlot(state, bed, plot);
    if (earned > 0) {
      sfx.harvest();
      addFloater(state, center.x, center.y - 20, `+${earned} coins`, '#ffd76a');
      burst(state, center.x, center.y, '#ffd76a', 14);
    } else sfx.error();
  } else if (state.tool === TOOLS.TROWEL) {
    if (clearPlot(state, bed, plot)) sfx.click();
    else sfx.error();
  }
}

export function attachInput(canvas, game, onRestart) {
  canvas.addEventListener('pointermove', (event) => {
    const state = game.state;
    const p = toGame(canvas, event.clientX, event.clientY);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    const lo = layout(state);
    state.hover = null;
    for (const rect of lo.plots) {
      if (inside(p.x, p.y, rect)) {
        state.hover = { bed: rect.bed, plot: rect.plot };
        break;
      }
    }
  });
  canvas.addEventListener('pointerleave', () => {
    const state = game.state;
    state.mouse.x = -1;
    state.mouse.y = -1;
    state.hover = null;
  });

  canvas.addEventListener('pointerdown', (event) => {
    startPad();
    const state = game.state;
    const p = toGame(canvas, event.clientX, event.clientY);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    const lo = layout(state);
    if (state.over) return;
    // Seed packets in the left panel: select the crop, or buy one more.
    for (const rect of lo.seeds) {
      if (!inside(p.x, p.y, rect)) continue;
      if (state.selectedCrop === rect.id) {
        if (buySeed(state, rect.id)) sfx.buy();
        else sfx.error();
      } else {
        state.selectedCrop = rect.id;
        state.tool = TOOLS.SEED;
        sfx.click();
        const crop = cropById(rect.id);
        say(state, `Holding ${crop.name} seeds. Click a bed to plant.`);
      }
      return;
    }
    // Tool buttons along the bottom.
    for (const rect of lo.tools) {
      if (inside(p.x, p.y, rect)) {
        state.tool = rect.tool;
        sfx.click();
        return;
      }
    }
    // The tap refills the can.
    if (inside(p.x, p.y, lo.tap)) {
      if (refillCan(state)) sfx.refill();
      else sfx.error();
      return;
    }
    // End the night.
    if (inside(p.x, p.y, lo.endDay)) {
      endDay(state);
      sfx.dayEnd();
      return;
    }
    // A bed plot: use the current tool on it.
    for (const rect of lo.plots) {
      if (inside(p.x, p.y, rect)) {
        useToolOnPlot(state, rect.bed, rect.plot, lo);
        return;
      }
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const state = game.state;
    const key = event.key.toLowerCase();
    if (key === ' ') {
      event.preventDefault();
      if (!state.over) {
        endDay(state);
        sfx.dayEnd();
      }
      return;
    }
    if (key === 'r') {
      if (state.over) {
        onRestart();
        return;
      }
      if (refillCan(state)) sfx.refill();
      else sfx.error();
      return;
    }
    if (key === 'm') {
      const nowMuted = toggleMute();
      say(state, nowMuted ? 'Sound off.' : 'Sound on.');
      return;
    }
    for (const tool of TOOL_ORDER) {
      if (key === TOOL_KEY[tool]) {
        state.tool = tool;
        sfx.click();
        return;
      }
    }
  });
}
