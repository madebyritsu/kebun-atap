// Kebun Atap — boot and main loop. One requestAnimationFrame loop renders the
// world every frame; the day only advances when the player asks for it, so the
// garden is calm to look at and the screenshots stay deterministic.
import { newGameState, seasonOf, nextDay, setMessage } from './state.js';
import { renderFrame } from './render.js';
import { attachInput } from './input.js';
import { applyShot, shotFromUrl } from './shots.js';
import { sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const mainCtx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

let gameState = newGameState();

function syncSeason() {
  gameState.season = seasonOf(gameState);
}

function describeState() {
  const ripe = gameState.beds.flatMap((b) => b.plots).filter((p) => p.crop && p.growth >= 1).length;
  statusLine.textContent = `${seasonOf(gameState)} day ${gameState.day}. ${gameState.harvest} harvested, `
    + `${ripe} ripe crops, ${gameState.seeds} seeds, water ${gameState.water} percent.`;
}

function onNextDay() {
  const res = nextDay(gameState, Math.random);
  syncSeason();
  if (res.seasonChanged) {
    sfx.season();
    setMessage(gameState, `Welcome to ${seasonOf(gameState)}!`);
  } else if (res.raining) {
    sfx.rain();
    setMessage(gameState, 'Rain! The barrel is full and the soil is wet.');
  } else {
    sfx.day();
  }
  if (res.wiltedToday > 0) setMessage(gameState, `${res.wiltedToday} crop(s) froze in the winter cold!`);
  describeState();
}

function onRestart() {
  const best = gameState.best;
  gameState = newGameState();
  gameState.best = best;
  syncSeason();
  setMessage(gameState, 'A fresh rooftop. Plant something!');
  describeState();
}

function onMute() {
  const muted = toggleMute();
  setMessage(gameState, muted ? 'Sound off' : 'Sound on');
}

// A screenshot preset from the URL freezes the garden exactly as the preset
// says; the live game starts in Spring, Day 1, with an empty rooftop.
const shotName = shotFromUrl();
if (shotName) {
  applyShot(gameState, shotName);
  window.__kebunShot = shotName;
} else {
  gameState.selectedTool = 'can';
  gameState.selectedBedId = 'C';
  gameState.gardenerBedId = 'C';
}
syncSeason();
describeState();

attachInput(canvas, gameState, { onNextDay, onRestart, onMute, onAction: describeState });

function loop() {
  // In a screenshot preset the floating text is frozen mid-air: the shot must
  // show it, so its timer never runs down while the page is in shot mode.
  if (!window.__kebunShot) {
    if (gameState.messageTimer > 0) gameState.messageTimer -= 1;
    for (const floater of gameState.floaters) floater.timer -= 1;
    gameState.floaters = gameState.floaters.filter((f) => f.timer > 0);
  }
  syncSeason();
  renderFrame(mainCtx, gameState);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
