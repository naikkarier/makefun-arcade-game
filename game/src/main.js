// Boot Neon Shardfall: size the canvas to the window, build the game, stage
// a screenshot scene when the address asks for one, and run the frame loop.

import { VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { createSoundBank } from './audio.js';
import { createInput } from './input.js';
import { createGame, gameStatusLine, updateGame } from './game.js';
import { drawGame } from './render.js';
import { readSeedParam, readShotParam, stageShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

function fitCanvasToWindow() {
  const scale = Math.min(window.innerWidth / VIEW_WIDTH, window.innerHeight / VIEW_HEIGHT);
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  canvas.style.width = `${Math.floor(VIEW_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_HEIGHT * scale)}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - VIEW_WIDTH * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - VIEW_HEIGHT * scale) / 2)}px`;
  canvas.style.position = 'fixed';
}

window.addEventListener('resize', fitCanvasToWindow);
fitCanvasToWindow();

const input = createInput(canvas, VIEW_WIDTH, VIEW_HEIGHT);
const sounds = createSoundBank();
const seed = readSeedParam();
const game = createGame(input, sounds, seed);

const shotName = readShotParam();
if (shotName) {
  stageShotScene(game, shotName, seed || 7);
  for (let step = 0; step < 6; step++) updateGame(game, 1 / 60);
}

// A small handle for automated playtests: read the state, never drive by it.
window.__shardfall = game;

let lastFrameAt = performance.now();
let lastStatus = '';
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastFrameAt) / 1000));
  lastFrameAt = now;
  updateGame(game, dt);
  ctx.save();
  if (game.shake > 0) {
    const jitter = game.shake * 0.4;
    ctx.translate((Math.random() - 0.5) * jitter, (Math.random() - 0.5) * jitter);
  }
  drawGame(ctx, game);
  ctx.restore();
  const line = gameStatusLine(game);
  if (line !== lastStatus) {
    statusLine.textContent = line;
    lastStatus = line;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
