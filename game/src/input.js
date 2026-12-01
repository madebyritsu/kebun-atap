// Kebun Atap — input: mouse clicks on beds, the hotbar and the Next Day button,
// plus keyboard shortcuts. Clicking a bed uses the selected tool on it.
import { TOOLS } from './config.js';
import { bedDiamondMain } from './world.js';
import { bedById, plantInBed, waterBed, harvestBed, clocheBed, addFloater, setMessage } from './state.js';
import { nextDayButtonRect } from './render.js';
import { sfx, unlockAudio } from './audio.js';
import { gardenerFeetMain } from './world.js';

function pointInDiamond(x, y, d) {
  // A point is inside the diamond when it is under both diagonal edges.
  const relY = (y - d.top[1]) / (d.bottom[1] - d.top[1]);
  if (relY < 0 || relY > 1) return false;
  const half = relY < 0.5
    ? (d.right[0] - d.left[0]) * relY
    : (d.right[0] - d.left[0]) * (1 - relY);
  const cx = (d.left[0] + d.right[0]) / 2;
  return x >= cx - half && x <= cx + half;
}

export function bedAtPoint(gameState, x, y) {
  // Front beds first, so a click on an overlap picks the visible one.
  const ordered = [...gameState.beds].reverse();
  for (const bed of ordered) {
    if (pointInDiamond(x, y, bedDiamondMain(bed))) return bed;
  }
  return null;
}

export function useToolOnBed(gameState, bed) {
  gameState.selectedBedId = bed.id;
  gameState.gardenerBedId = bed.id;
  const [fx, fy] = gardenerFeetMain(gameState);
  const tool = gameState.selectedTool;
  if (tool === 'can') {
    const res = waterBed(gameState, bed);
    if (!res.ok) { setMessage(gameState, res.reason); sfx.error(); return; }
    gameState.gardenerAction = 'water';
    sfx.water();
    addFloater(gameState, 'Watered!', fx, fy - 60);
    return;
  }
  if (tool === 'trowel' || tool === 'seeds') {
    const res = plantInBed(gameState, bed);
    if (!res.ok) { setMessage(gameState, res.reason); sfx.error(); return; }
    gameState.gardenerAction = 'water';
    sfx.plant();
    addFloater(gameState, 'Planted!', fx, fy - 60);
    return;
  }
  if (tool === 'shears') {
    const res = harvestBed(gameState, bed);
    if (!res.ok) { setMessage(gameState, res.reason); sfx.error(); return; }
    gameState.gardenerAction = 'harvest';
    sfx.harvest();
    addFloater(gameState, `+${res.count} ${res.label}  +$${res.earned}`, fx, fy - 60);
    return;
  }
  if (tool === 'cloche') {
    const res = clocheBed(gameState, bed);
    if (!res.ok) { setMessage(gameState, res.reason); sfx.error(); return; }
    sfx.click();
    addFloater(gameState, 'Sheltered!', fx, fy - 60);
  }
}

export function attachInput(canvas, gameState, callbacks) {
  function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return [
      ((clientX - rect.left) / rect.width) * 1024,
      ((clientY - rect.top) / rect.height) * 576,
    ];
  }

  canvas.addEventListener('pointerdown', (ev) => {
    unlockAudio();
    const [x, y] = canvasPoint(ev.clientX, ev.clientY);
    // Hotbar slots
    for (let i = 0; i < 5; i++) {
      const sx = 336 + i * 72;
      const sy = i === TOOLS.findIndex((t) => t.id === gameState.selectedTool) ? 484 : 496;
      if (x >= sx && x < sx + 64 && y >= sy && y < sy + 64) {
        gameState.selectedTool = TOOLS[i].id;
        sfx.click();
        if (callbacks.onAction) callbacks.onAction();
        return;
      }
    }
    // Next Day button
    const btn = nextDayButtonRect();
    if (x >= btn.x && x < btn.x + btn.w && y >= btn.y && y < btn.y + btn.h) {
      callbacks.onNextDay();
      return;
    }
    // A bed on the rooftop
    const bed = bedAtPoint(gameState, x, y);
    if (bed) {
      useToolOnBed(gameState, bed);
      if (callbacks.onAction) callbacks.onAction();
      return;
    }
    // Clicking empty sky just selects nothing.
    gameState.selectedBedId = gameState.selectedBedId;
  });

  window.addEventListener('keydown', (ev) => {
    unlockAudio();
    if (ev.key >= '1' && ev.key <= '5') {
      gameState.selectedTool = TOOLS[Number(ev.key) - 1].id;
      sfx.click();
      return;
    }    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      callbacks.onNextDay();
      return;
    }
    if (ev.key === 'r' || ev.key === 'R') {
      callbacks.onRestart();
      return;
    }
    if (ev.key === 'm' || ev.key === 'M') {
      callbacks.onMute();
    }
  });
}
