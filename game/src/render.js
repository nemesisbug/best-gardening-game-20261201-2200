// Lumen Rooftop: everything the player sees, drawn on one canvas.
// The beds are the hero; the panels frame them. All art is procedural —
// no image files, so the game loads nothing over the network.
import {
  VIEW_W, VIEW_H, BEDS, PLOTS_PER_BED, BED_X, BED_Y, BED_W, BED_H, BED_GAP,
  PLOT_ROWS, PLOT_COLS, CAN_CAPACITY, SEASON_DAYS, SEASON_NAME, FESTIVAL_DAY,
  CROPS, GOALS, TOOLS, TOOL_ORDER, TOOL_LABEL, MOON_NAMES, WEATHER_LABEL,
  moonPhase,
} from './config.js';
import { cropById, growthStage, plantedCount, readyCount, weatherToday, sellPrice, isFestivalWindow, isFestivalDay } from './state.js';

export const PLOT_W = 62;
export const PLOT_H = 86;

const FONT = "'Trebuchet MS', 'Segoe UI', sans-serif";

/** Rectangles the input layer needs, in canvas coordinates. */
export function layout(state) {
  const plots = [];
  for (let b = 0; b < BEDS; b += 1) {
    for (let p = 0; p < PLOTS_PER_BED; p += 1) {
      const col = p % PLOT_COLS;
      const row = Math.floor(p / PLOT_COLS);
      const x = BED_X + b * (BED_W + BED_GAP) + 8 + col * (PLOT_W + 6);
      const y = BED_Y + 12 + row * (PLOT_H + 6);
      plots.push({ bed: b, plot: p, x, y, w: PLOT_W, h: PLOT_H });
    }
  }
  const seeds = CROPS.map((crop, i) => ({ id: crop.id, x: 24, y: 118 + i * 52, w: 196, h: 46 }));
  const tools = TOOL_ORDER.map((tool, i) => ({ tool, x: 250 + i * 108, y: 648, w: 100, h: 56 }));
  return {
    plots,
    seeds,
    tools,
    endDay: { x: 1060, y: 648, w: 196, h: 56 },
    tap: { x: 946, y: 560, w: 84, h: 76 },
    mute: { x: 1232, y: 14, w: 34, h: 34 },
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawSky(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, 300);
  g.addColorStop(0, '#0b1030');
  g.addColorStop(0.55, '#1b2350');
  g.addColorStop(1, '#3a2b63');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, 300);
  // Stars.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 137.5) % VIEW_W;
    const y = (i * 71.3) % 190;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(state.time * 0.7 + i));
    ctx.globalAlpha = 0.25 + 0.55 * tw;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  drawMoon(ctx, state);
  drawSkyline(ctx);
  drawStringLights(ctx, state);
}

function drawMoon(ctx, state) {
  const phase = moonPhase(state.day);
  const mx = 960;
  const my = 118;
  const r = 44;
  const glow = ctx.createRadialGradient(mx, my, r * 0.4, mx, my, r * 2.2);
  glow.addColorStop(0, 'rgba(255, 244, 200, 0.35)');
  glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(mx - r * 2.4, my - r * 2.4, r * 4.8, r * 4.8);
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(mx, my, r, 0, Math.PI * 2);
  ctx.fill();
  // Shadow the moon for its phase: new moon is dark, full moon is bright.
  ctx.fillStyle = '#1b2350';
  const cover = [0.92, 0.62, 0.3, 0.12, 0][phase];
  if (cover > 0.02) {
    ctx.beginPath();
    ctx.arc(mx + r * cover * 0.9, my - r * 0.08, r * cover, 0, Math.PI * 2);
    ctx.fill();
  }
  // Craters, faint.
  ctx.fillStyle = 'rgba(210, 190, 140, 0.5)';
  ctx.beginPath(); ctx.arc(mx - 14, my - 8, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 12, my + 14, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 18, my - 16, 4, 0, Math.PI * 2); ctx.fill();
  text(ctx, MOON_NAMES[phase], mx, my + r + 16, 12, '#e8e2ff', 'center');
}

function drawSkyline(ctx) {
  ctx.fillStyle = '#141a38';
  const tops = [150, 120, 165, 105, 140, 175, 125, 155, 110, 145];
  let x = -10;
  for (let i = 0; i < tops.length; i += 1) {
    const w = 120 + (i % 3) * 22;
    ctx.fillRect(x, tops[i], w, 240 - tops[i]);
    // A few lit windows.
    ctx.fillStyle = 'rgba(255, 214, 120, 0.75)';
    for (let wy = tops[i] + 14; wy < 220; wy += 22) {
      for (let wx = x + 10; wx < x + w - 12; wx += 20) {
        if ((wx * 7 + wy * 13) % 5 === 0) ctx.fillRect(wx, wy, 6, 8);
      }
    }
    ctx.fillStyle = '#141a38';
    x += w + 8;
  }
  // Rooftop parapet.
  ctx.fillStyle = '#2c2140';
  ctx.fillRect(0, 228, VIEW_W, 16);
  ctx.fillStyle = '#3a2c55';
  ctx.fillRect(0, 228, VIEW_W, 4);
}

function drawStringLights(ctx, state) {
  ctx.strokeStyle = 'rgba(20, 16, 40, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 246);
  ctx.quadraticCurveTo(320, 268, 640, 250);
  ctx.quadraticCurveTo(960, 232, VIEW_W, 252);
  ctx.stroke();
  for (let i = 0; i < 24; i += 1) {
    const t = i / 23;
    const x = t * VIEW_W;
    const y = 246 + Math.sin(t * Math.PI) * 14 - t * 4;
    const colors = ['#ffd76a', '#ff9d76', '#9fe8ff', '#c9a7ff'];
    const c = colors[i % 4];
    const glow = 0.7 + 0.3 * Math.sin(state.time * 2 + i * 1.3);
    ctx.globalAlpha = glow;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y + 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawRooftop(ctx) {
  const g = ctx.createLinearGradient(0, 244, 0, VIEW_H);
  g.addColorStop(0, '#4a3a63');
  g.addColorStop(0.12, '#5d4a72');
  g.addColorStop(1, '#33284a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 244, VIEW_W, VIEW_H - 244);
  // Paving seams.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.lineWidth = 1;
  for (let x = 0; x < VIEW_W; x += 80) {
    ctx.beginPath(); ctx.moveTo(x, 244); ctx.lineTo(x - 30, VIEW_H); ctx.stroke();
  }
  for (let y = 300; y < VIEW_H; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
  }
}

function soilColor(moisture) {
  return ['#6b4a33', '#5d3f2c', '#4e3423', '#3f2a1c'][moisture] || '#5d3f2c';
}

function drawCrop(ctx, crop, stage, x, y, w, h, t) {
  const cx = x + w / 2;
  const base = y + h - 8;
  if (stage === 0) {
    // Freshly sown seed: three pale dots in the soil.
    ctx.fillStyle = crop.glow;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath(); ctx.arc(cx + i * 9, base - 4, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  const sway = Math.sin(t * 1.4 + x * 0.05) * 2;
  const height = stage === 1 ? h * 0.3 : stage === 2 ? h * 0.55 : h * 0.8;
  // Stem.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = stage === 1 ? 2 : 3.5;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.quadraticCurveTo(cx + sway, base - height * 0.6, cx + sway * 1.4, base - height);
  ctx.stroke();
  // Leaves.
  const leafCount = stage === 1 ? 2 : stage === 2 ? 4 : 6;
  for (let i = 0; i < leafCount; i += 1) {
    const ly = base - height * (0.25 + (i / leafCount) * 0.65);
    const side = i % 2 === 0 ? -1 : 1;
    const llen = 10 + (stage >= 3 ? 5 : 0);
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(cx + side * llen * 0.6 + sway * (ly / base), ly, llen, 4.5, side * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 3) {
    // Fruit: small at mature, big and glowing when ready.
    const fruits = stage === 4 ? 3 : 2;
    for (let i = 0; i < fruits; i += 1) {
      const fx = cx + (i - 1) * 14 + sway;
      const fy = base - height * (0.55 + (i % 2) * 0.25);
      const fr = stage === 4 ? 8 : 5;
      if (stage === 4) {
        const glow = ctx.createRadialGradient(fx, fy, 1, fx, fy, fr * 2.6);
        glow.addColorStop(0, crop.glow);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 3 + i);
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(fx, fy, fr * 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath(); ctx.arc(fx - 2.5, fy - 2.5, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawBed(ctx, state, bedIndex, lo) {
  const bx = BED_X + bedIndex * (BED_W + BED_GAP);
  // Wooden raised bed.
  ctx.fillStyle = '#7a5230';
  rr(ctx, bx, BED_Y, BED_W, BED_H, 10);
  ctx.fill();
  ctx.fillStyle = '#8d6238';
  rr(ctx, bx + 4, BED_Y + 4, BED_W - 8, BED_H - 8, 8);
  ctx.fill();
  // Plank lines.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.moveTo(bx + 4, BED_Y + BED_H / 2);
  ctx.lineTo(bx + BED_W - 4, BED_Y + BED_H / 2);
  ctx.stroke();
  for (let p = 0; p < PLOTS_PER_BED; p += 1) {
    const rect = lo.plots[bedIndex * PLOTS_PER_BED + p];
    const plot = state.plots[bedIndex][p];
    // Soil.
    ctx.fillStyle = soilColor(plot.moisture);
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 6);
    ctx.fill();
    // Moisture sheen.
    if (plot.moisture >= 2) {
      ctx.fillStyle = 'rgba(120, 170, 255, 0.14)';
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 6);
      ctx.fill();
    }
    if (plot.wilted) {
      // A wilted plant: grey, drooping.
      ctx.strokeStyle = '#8a7f70';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rect.x + rect.w / 2, rect.y + rect.h - 10);
      ctx.quadraticCurveTo(rect.x + rect.w / 2 - 8, rect.y + rect.h / 2, rect.x + rect.w / 2 - 14, rect.y + 18);
      ctx.stroke();
      text(ctx, '✕ wilted', rect.x + rect.w / 2, rect.y + rect.h - 12, 10, '#d8c9b8', 'center');
    } else if (plot.cropId) {
      const crop = cropById(plot.cropId);
      drawCrop(ctx, crop, growthStage(plot), rect.x + 3, rect.y + 4, rect.w - 6, rect.h - 10, state.time);
      if (growthStage(plot) === 4) {
        text(ctx, 'READY', rect.x + rect.w / 2, rect.y + 12, 10, '#ffe9a8', 'center', 'bold');
      }
    } else {
      // Empty plot: faint furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 1;
      for (let f = 0; f < 3; f += 1) {
        ctx.beginPath();
        ctx.moveTo(rect.x + 8, rect.y + 20 + f * 22);
        ctx.lineTo(rect.x + rect.w - 8, rect.y + 20 + f * 22);
        ctx.stroke();
      }
    }
    // Hover highlight.
    if (state.hover && state.hover.bed === bedIndex && state.hover.plot === p) {
      ctx.strokeStyle = state.tool === 'water' ? '#7ec8ff' : '#ffe9a8';
      ctx.lineWidth = 2;
      rr(ctx, rect.x - 1, rect.y - 1, rect.w + 2, rect.h + 2, 7);
      ctx.stroke();
    }
  }
  text(ctx, `Bed ${bedIndex + 1}`, bx + BED_W / 2, BED_Y + BED_H + 16, 12, '#cfc4e8', 'center');
}

function drawTap(ctx, state, lo) {
  const r = lo.tap;
  // A brass tap on a little standpipe at the beds' edge.
  ctx.fillStyle = '#5d4a72';
  rr(ctx, r.x + 28, r.y + 18, 28, 52, 6);
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(r.x + 14, r.y + 8, 56, 10);
  ctx.beginPath(); ctx.arc(r.x + 70, r.y + 18, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c84a';
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('TAP', r.x + 42, r.y + 13);
  text(ctx, 'refill (R)', r.x + 42, r.y + 66, 10, '#cfc4e8', 'center');
  if (state.water <= 3) {
    ctx.fillStyle = '#ff9d76';
    ctx.beginPath(); ctx.arc(r.x + 78, r.y + 6, 7, 0, Math.PI * 2); ctx.fill();
    text(ctx, '!', r.x + 78, r.y + 6, 11, '#1b1030', 'center', 'bold');
  }
}

function drawGardener(ctx, state) {
  const mx = state.mouse.x;
  const my = state.mouse.y;
  if (mx < 0 || my < 0) return;
  // The gardener stays in the garden, never drawn over the panels.
  if (mx < 244 || mx > 1036 || my > 632) return;
  const x = Math.max(240, Math.min(VIEW_W - 40, mx));
  const y = Math.max(270, Math.min(640, my));
  const bob = Math.sin(state.time * 2.2) * 2;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 34, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak.
  ctx.fillStyle = '#4a6fa5';
  ctx.beginPath();
  ctx.moveTo(x, y - 26 + bob);
  ctx.quadraticCurveTo(x - 20, y + 30, x - 14, y + 32);
  ctx.lineTo(x + 14, y + 32);
  ctx.quadraticCurveTo(x + 20, y + 30, x, y - 26 + bob);
  ctx.fill();
  // Head + wide-brim hat.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(x, y - 30 + bob, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e4a7a';
  ctx.beginPath(); ctx.ellipse(x, y - 38 + bob, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 10, y - 52 + bob, 20, 14);
  // What the gardener holds depends on the tool — the watering can is the
  // star: brass, tilted, dripping when it is in use.
  const hx = x + 16;
  const hy = y - 8 + bob;
  if (state.tool === TOOLS.WATER) {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(-0.35);
    ctx.fillStyle = '#c9a227';
    rr(ctx, -12, -8, 26, 18, 5);
    ctx.fill();
    ctx.fillRect(12, -4, 16, 4);
    ctx.fillStyle = '#e8c84a';
    ctx.fillRect(-16, -12, 6, 10);
    ctx.restore();
    if (state.watering) {
      ctx.fillStyle = 'rgba(140, 200, 255, 0.9)';
      for (let i = 0; i < 5; i += 1) {
        const dy = ((state.time * 260 + i * 18) % 60);
        ctx.beginPath();
        ctx.arc(hx + 30 + Math.sin(i * 2.1) * 3, hy + 6 + dy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    text(ctx, `💧 ${state.water}/${CAN_CAPACITY}`, x, y + 48, 11, '#bfe0ff', 'center', 'bold');
  } else if (state.tool === TOOLS.SEED) {
    const crop = cropById(state.selectedCrop);
    ctx.fillStyle = crop ? crop.leaf : '#9fe870';
    rr(ctx, hx - 8, hy - 14, 20, 28, 3);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(hx - 5, hy - 9, 14, 4);
    text(ctx, crop ? crop.name : '', x, y + 48, 11, '#e8f7d9', 'center', 'bold');
  } else if (state.tool === TOOLS.HARVEST) {
    ctx.fillStyle = '#8d6238';
    ctx.beginPath();
    ctx.arc(hx, hy, 12, 0, Math.PI);
    ctx.fill();
    ctx.fillRect(hx - 12, hy - 2, 24, 10);
    ctx.fill();
    ctx.fillStyle = '#ff5d73';
    ctx.beginPath(); ctx.arc(hx - 4, hy - 6, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b388ff';
    ctx.beginPath(); ctx.arc(hx + 4, hy - 6, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = '#c8ccd4';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hx, hy - 14); ctx.lineTo(hx + 8, hy + 10); ctx.stroke();
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath(); ctx.moveTo(hx + 8, hy + 10); ctx.lineTo(hx + 16, hy + 2); ctx.lineTo(hx + 12, hy + 14); ctx.closePath(); ctx.fill();
  }
}

function drawLeftPanel(ctx, state, lo) {
  ctx.fillStyle = 'rgba(16, 12, 36, 0.82)';
  rr(ctx, 12, 76, 220, 556, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(200, 180, 255, 0.25)';
  ctx.lineWidth = 1;
  rr(ctx, 12, 76, 220, 556, 12);
  ctx.stroke();
  text(ctx, '🌱 SEED LIBRARY', 24, 96, 14, '#ffe9a8', 'left', 'bold');
  text(ctx, 'click packet, then bed', 24, 114, 10, '#b8aee0', 'left');
  for (const rect of lo.seeds) {
    const crop = cropById(rect.id);
    const selected = state.selectedCrop === crop.id;
    ctx.fillStyle = selected ? 'rgba(255, 215, 106, 0.25)' : 'rgba(255,255,255,0.05)';
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 2;
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.stroke();
    }
    // Packet art: a little sprout.
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(rect.x + 20, rect.y + 26, 7, 4, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(rect.x + 28, rect.y + 24, 7, 4, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(rect.x + 24, rect.y + 16, 5, 0, Math.PI * 2); ctx.fill();
    text(ctx, crop.name, rect.x + 42, rect.y + 14, 12, '#f4f0ff', 'left', 'bold');
    text(ctx, `${crop.days}d · sells ${sellPrice(state, crop)}c${crop.id === 'starberry' && isFestivalWindow(state) ? ' ★2x' : ''}`, rect.x + 42, rect.y + 30, 10, '#b8aee0', 'left');
    // Owned count + buy price.
    text(ctx, `×${state.seeds[crop.id]}`, rect.x + rect.w - 52, rect.y + 14, 13, '#ffe9a8', 'left', 'bold');
    text(ctx, `buy ${crop.seedCost}c`, rect.x + rect.w - 52, rect.y + 30, 10, '#8fd6a8', 'left');
  }
  // Water can meter.
  const my = 440;
  text(ctx, '💧 WATERING CAN', 24, my, 12, '#bfe0ff', 'left', 'bold');
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  rr(ctx, 24, my + 12, 196, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#5db9ff';
  rr(ctx, 24, my + 12, 196 * (state.water / CAN_CAPACITY), 14, 7);
  ctx.fill();
  text(ctx, `${state.water} / ${CAN_CAPACITY} — refill at the tap (R)`, 24, my + 42, 10, '#b8aee0', 'left');
  // Coins.
  text(ctx, `🪙 ${state.coins} coins`, 24, my + 74, 16, '#ffd76a', 'left', 'bold');
  text(ctx, `earned this season: ${state.earned}`, 24, my + 96, 10, '#b8aee0', 'left');
  text(ctx, 'Keys: 1–4 tools · Space end day', 24, my + 122, 10, '#8f86b8', 'left');
  text(ctx, 'R refill can · M mute', 24, my + 138, 10, '#8f86b8', 'left');
}

function drawCalendar(ctx, state) {
  const x0 = 1060;
  const y0 = 76;
  ctx.fillStyle = 'rgba(16, 12, 36, 0.82)';
  rr(ctx, x0 - 14, y0 - 12, 222, 190, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(200, 180, 255, 0.25)';
  rr(ctx, x0 - 14, y0 - 12, 222, 190, 12);
  ctx.stroke();
  text(ctx, `📅 ${SEASON_NAME}`, x0, y0 + 4, 12, '#ffe9a8', 'left', 'bold');
  text(ctx, `Day ${state.day} of ${SEASON_DAYS}`, x0 + 196, y0 + 4, 11, '#cfc4e8', 'right');
  const cell = 27;
  const gap = 3;
  for (let d = 1; d <= SEASON_DAYS; d += 1) {
    const col = (d - 1) % 7;
    const row = Math.floor((d - 1) / 7);
    const cx = x0 + col * (cell + gap);
    const cy = y0 + 22 + row * (cell + gap);
    if (d === state.day) {
      ctx.fillStyle = '#ffd76a';
      rr(ctx, cx, cy, cell, cell, 5);
      ctx.fill();
      ctx.fillStyle = '#1b1030';
    } else if (d < state.day) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      rr(ctx, cx, cy, cell, cell, 5);
      ctx.fill();
      ctx.fillStyle = '#8f86b8';
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      rr(ctx, cx, cy, cell, cell, 5);
      ctx.fill();
      ctx.fillStyle = '#e8e2ff';
    }
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(d), cx + cell / 2, cy + cell / 2 + (d === FESTIVAL_DAY ? -3 : 0));
    if (d === FESTIVAL_DAY) {
      ctx.fillStyle = d === state.day ? '#1b1030' : '#ffd76a';
      ctx.font = `9px ${FONT}`;
      ctx.fillText('★', cx + cell / 2, cy + cell - 6);
    }
  }
  text(ctx, `★ Day ${FESTIVAL_DAY}: Moon Festival —`, x0, y0 + 152, 10, '#ffd76a', 'left');
  text(ctx, 'Starberries pay double, growth ×2', x0, y0 + 166, 10, '#cfc4e8', 'left');
}

function drawRightPanel(ctx, state) {
  drawCalendar(ctx, state);
  const x0 = 1060;
  // Harvest basket.
  let y0 = 288;
  ctx.fillStyle = 'rgba(16, 12, 36, 0.82)';
  rr(ctx, x0 - 14, y0 - 12, 222, 172, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(200, 180, 255, 0.25)';
  rr(ctx, x0 - 14, y0 - 12, 222, 172, 12);
  ctx.stroke();
  text(ctx, '🧺 HARVEST BASKET', x0, y0 + 6, 13, '#ffe9a8', 'left', 'bold');
  let row = 0;
  let any = false;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id];
    if (n <= 0) continue;
    any = true;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(x0 + 8, y0 + 28 + row * 20, 5, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${crop.name} ×${n}`, x0 + 20, y0 + 28 + row * 20, 11, '#f4f0ff', 'left');
    row += 1;
  }
  if (!any) text(ctx, 'Nothing picked yet —', x0, y0 + 30, 11, '#b8aee0', 'left');
  if (!any) text(ctx, 'harvest a READY crop.', x0, y0 + 48, 11, '#b8aee0', 'left');
  text(ctx, `Total picked: ${state.totalHarvested}`, x0, y0 + 148, 11, '#cfc4e8', 'left');
  // Goals.
  y0 = 462;
  ctx.fillStyle = 'rgba(16, 12, 36, 0.82)';
  rr(ctx, x0 - 14, y0 - 12, 222, 170, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(200, 180, 255, 0.25)';
  rr(ctx, x0 - 14, y0 - 12, 222, 170, 12);
  ctx.stroke();
  text(ctx, '📜 SEED LIBRARY GOALS', x0, y0 + 6, 13, '#ffe9a8', 'left', 'bold');
  GOALS.forEach((goal, i) => {
    const done = !!state.goalsDone[goal.id];
    const gy = y0 + 28 + i * 32;
    ctx.fillStyle = done ? '#8fd6a8' : '#ffd76a';
    ctx.beginPath(); ctx.arc(x0 + 7, gy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = done ? '#1b1030' : '#1b1030';
    ctx.font = `bold 9px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(done ? '✓' : '·', x0 + 7, gy);
    ctx.fillStyle = done ? '#8fd6a8' : '#f4f0ff';
    ctx.font = `11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(goal.text, x0 + 20, gy - 5);
    ctx.fillStyle = '#b8aee0';
    ctx.font = `10px ${FONT}`;
    ctx.fillText(`reward ${goal.reward} coins`, x0 + 20, gy + 9);
  });
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(10, 8, 26, 0.85)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(28, 32, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1b1030';
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('◐', 28, 32);
  text(ctx, 'LUMEN ROOFTOP', 50, 26, 20, '#ffe9a8', 'left', 'bold');
  text(ctx, 'a moonlit rooftop garden · tended by Wren', 50, 46, 11, '#b8aee0', 'left');
  const weather = weatherToday(state);
  text(ctx, `Night ${state.day} / ${SEASON_DAYS}`, 640, 24, 15, '#f4f0ff', 'center', 'bold');
  text(ctx, `${MOON_NAMES[moonPhase(state.day)]} · ${WEATHER_LABEL[weather]}`, 640, 44, 11, '#cfc4e8', 'center');
  if (isFestivalDay(state)) {
    text(ctx, '★ MOON FESTIVAL TONIGHT ★', 900, 24, 14, '#ffd76a', 'center', 'bold');
  } else if (isFestivalWindow(state)) {
    text(ctx, '★ Festival week: Starberries ×2', 900, 24, 12, '#ffd76a', 'center');
  }
  text(ctx, `🪙 ${state.coins}`, 1150, 26, 16, '#ffd76a', 'right', 'bold');
  text(ctx, `${plantedCount(state)} planted · ${readyCount(state)} ready`, 1150, 46, 11, '#cfc4e8', 'right');
}

function drawBottomBar(ctx, state, lo) {
  ctx.fillStyle = 'rgba(10, 8, 26, 0.85)';
  ctx.fillRect(0, 636, VIEW_W, 84);
  for (const rect of lo.tools) {
    const selected = state.tool === rect.tool;
    ctx.fillStyle = selected ? 'rgba(255, 215, 106, 0.3)' : 'rgba(255,255,255,0.06)';
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 9);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 2;
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 9);
      ctx.stroke();
    }
    const key = { seed: '1', water: '2', harvest: '3', trowel: '4' }[rect.tool];
    text(ctx, `[${key}] ${TOOL_LABEL[rect.tool]}`, rect.x + rect.w / 2, rect.y + rect.h / 2, 12, '#f4f0ff', 'center', selected ? 'bold' : '');
  }
  // Message line, centred in the free space between the tools and End Day.
  const msg = state.time < state.messageUntil || state.message ? state.message : '';
  if (msg) text(ctx, msg, 872, 676, 13, '#e8e2ff', 'center');
  // End Day button.
  const r = lo.endDay;
  ctx.fillStyle = state.over ? '#555' : '#7a5fd0';
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  text(ctx, state.over ? 'Season over' : '🌙 End the Night  [Space]', r.x + r.w / 2, r.y + r.h / 2, 13, '#fff', 'center', 'bold');
  if (state.over) {
    // Season summary overlay.
    ctx.fillStyle = 'rgba(8, 6, 20, 0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = 'rgba(16, 12, 36, 0.95)';
    rr(ctx, 390, 170, 500, 360, 16);
    ctx.fill();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 2;
    rr(ctx, 390, 170, 500, 360, 16);
    ctx.stroke();
    text(ctx, '🌙 THE SEASON ENDS', 640, 210, 24, '#ffe9a8', 'center', 'bold');
    text(ctx, `${SEASON_NAME} — 28 nights of moonlight`, 640, 240, 13, '#cfc4e8', 'center');
    text(ctx, '★'.repeat(Math.max(1, state.stars)) + '☆'.repeat(3 - Math.max(1, state.stars)), 640, 282, 30, '#ffd76a', 'center');
    text(ctx, `Coins earned: ${state.earned}`, 640, 330, 16, '#f4f0ff', 'center');
    text(ctx, `Crops harvested: ${state.totalHarvested}  ·  Starberries: ${state.starberries}`, 640, 360, 14, '#cfc4e8', 'center');
    text(ctx, `Goals completed: ${Object.keys(state.goalsDone).length} of ${GOALS.length}`, 640, 388, 14, '#cfc4e8', 'center');
    text(ctx, 'Press R to tend the rooftop again.', 640, 440, 13, '#8f86b8', 'center');
    text(ctx, 'The Seed Library thanks you, Wren.', 640, 486, 13, '#ffe9a8', 'center');
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Fireflies drift over the beds.
  for (const f of state.fireflies) {
    const fx = f.x + Math.sin(state.time * f.speed + f.phase) * 14;
    const fy = f.y + Math.cos(state.time * f.speed * 0.8 + f.phase) * 8;
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(state.time + f.phase));
    ctx.fillStyle = '#d8ff9e';
    ctx.beginPath(); ctx.arc(fx, fy, f.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Floating coin text.
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = 'center';
  for (const fl of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - fl.age / 1.4);
    ctx.fillStyle = fl.color;
    ctx.fillText(fl.text, fl.x, fl.y - fl.age * 34);
  }
  ctx.globalAlpha = 1;
}

export function drawGame(ctx, state) {
  const lo = layout(state);
  drawSky(ctx, state);
  drawRooftop(ctx);
  for (let b = 0; b < BEDS; b += 1) drawBed(ctx, state, b, lo);
  drawTap(ctx, state, lo);
  // A couple of potted herbs frame the beds.
  drawPot(ctx, 232, 600, '#9fe870');
  drawPot(ctx, 1010, 600, '#b388ff');
  drawGardener(ctx, state);
  drawParticles(ctx, state);
  drawLeftPanel(ctx, state, lo);
  drawRightPanel(ctx, state);
  drawTopBar(ctx, state);
  drawBottomBar(ctx, state, lo);
  return lo;
}

function drawPot(ctx, x, y, color) {
  ctx.fillStyle = '#8d6238';
  ctx.beginPath();
  ctx.moveTo(x - 16, y);
  ctx.lineTo(x + 16, y);
  ctx.lineTo(x + 12, y + 22);
  ctx.lineTo(x - 12, y + 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x - 8, y - 8, 7, 12, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 8, y - 10, 7, 12, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x, y - 16, 6, 12, 0, 0, Math.PI * 2); ctx.fill();
}
