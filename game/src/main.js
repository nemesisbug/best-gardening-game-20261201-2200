// Lumen Rooftop: bootstrap and game loop. The canvas is fixed at 1280×720
// internally and scaled to the window; the loop advances the garden's clock
// and redraws every frame. The live state lives in `game.state` so a restart
// (press R after the season ends) swaps it without re-wiring input.
import { VIEW_W, VIEW_H } from './config.js';
import { newGame } from './state.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const errorEl = document.getElementById('errors');

// Any uncaught error is written into the page, so a headless play-test can
// see it in the DOM instead of only in the console.
window.addEventListener('error', (event) => {
  errorEl.textContent += `ERROR: ${event.message} @ ${event.filename}:${event.lineno}\n`;
});
window.addEventListener('unhandledrejection', (event) => {
  errorEl.textContent += `REJECTION: ${event.reason}\n`;
});

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7') || 7;
const shot = params.get('shot') || '';

function freshState() {
  const s = newGame(seed);
  s.mouse = { x: -1, y: -1 };
  s.hover = null;
  s.watering = false;
  s.frozen = false;
  return s;
}

const game = { state: freshState() };

// A handle for play-testing from the console: window.__lumen.state is the
// live garden (day, coins, plots), window.__lumen.state.day included.
window.__lumen = game;

if (shot) {
  stageShot(shot, game.state);
  // A staged shot is a still frame: freeze the clock where the stager put it.
  game.state.frozen = true;
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

attachInput(canvas, game, () => {
  game.state = freshState();
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const state = game.state;
  if (!state.frozen) state.time += dt;
  // Age particles and floaters.
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    if (p.age >= p.life) state.particles.splice(i, 1);
  }
  for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
    const f = state.floaters[i];
    f.age += dt;
    if (f.age >= 1.4) state.floaters.splice(i, 1);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
  drawGame(ctx, state);
  const planted = state.plots.flat().filter((p) => p.cropId).length;
  statusEl.textContent = `Night ${state.day} of 28. ${planted} crops planted. ${state.coins} coins.`;
  requestAnimationFrame(frame);
}
canvas.width = VIEW_W;
canvas.height = VIEW_H;
requestAnimationFrame(frame);
