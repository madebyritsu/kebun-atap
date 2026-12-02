// Kebun Atap — deterministic screenshot presets.
// ?shot=spring|summer|autumn|winter&seed=1 rebuilds the exact same garden every
// time, so the four screenshots are reproducible renders of the game's own code.
// Each shot is a different season AND a visibly further-grown garden: the beds
// fill up, the crops ripen, the gardener moves — never one scene recolored.
import { CROPS } from './config.js';

function setPlot(bed, plotIndex, cropId, growth, wet, cloche) {
  const plot = bed.plots[plotIndex];
  plot.crop = cropId;
  plot.growth = growth;
  plot.wet = wet;
  plot.cloche = !!cloche;
}

function bedById(gameState, bedId) {
  return gameState.beds.find((b) => b.id === bedId);
}

export const SHOT_NAMES = ['spring', 'summer', 'autumn', 'winter'];

export function applyShot(gameState, shotName) {
  // Start from an empty garden so every shot is fully determined by this file.
  for (const bed of gameState.beds) {
    for (const plot of bed.plots) {
      plot.crop = null;
      plot.growth = 0;
      plot.wet = false;
      plot.cloche = false;
    }
  }
  gameState.floaters = [];
  gameState.message = '';
  gameState.messageTimer = 0;
  gameState.selectedTool = 'can';
  gameState.gardenerAction = 'water';

  if (shotName === 'spring') {
    // Cover — Spring, Day 4, rain. Every required element is on screen:
    // beds at all four growth stages, the gardener watering with the can,
    // seed + harvest inventory, and the season calendar.
    gameState.seasonIndex = 0;
    gameState.day = 4;
    gameState.totalDays = 4;
    gameState.weather = 'Rain';
    gameState.coins = 120;
    gameState.water = 100; // rain refills the barrel (brief §3: Spring barrel full)
    gameState.seeds = 12;
    gameState.harvest = 3;
    gameState.best = 3;
    gameState.selectedBedId = 'C';
    gameState.gardenerBedId = 'C';
    const bedA = bedById(gameState, 'A');
    setPlot(bedA, 0, 'tomato', 1.0, true, false); // ripe
    setPlot(bedA, 1, 'tomato', 0.55, true, false); // blooming
    setPlot(bedA, 2, 'tomato', 0.3, true, false); // sprout
    const bedB = bedById(gameState, 'B');
    setPlot(bedB, 0, 'strawberry', 1.0, false, false);
    setPlot(bedB, 1, 'strawberry', 0.6, false, false);
    setPlot(bedB, 2, 'strawberry', 0.05, false, false); // seed
    const bedC = bedById(gameState, 'C');
    setPlot(bedC, 0, 'sweetBerry', 0.6, true, false);
    setPlot(bedC, 1, 'sweetBerry', 0.7, true, false);
    setPlot(bedC, 2, 'sweetBerry', 0.4, true, false);
    const bedD = bedById(gameState, 'D');
    setPlot(bedD, 0, 'flower', 0.9, false, false);
    setPlot(bedD, 1, 'flower', 0.6, false, false);
    setPlot(bedD, 2, 'flower', 0.25, false, false);
    const bedE = bedById(gameState, 'E');
    setPlot(bedE, 0, 'frostKale', 0.7, false, false);
    setPlot(bedE, 1, 'frostKale', 0.5, false, true);
    setPlot(bedE, 2, 'flower', 0.45, false, false);
    return;
  }

  if (shotName === 'summer') {
    // Summer, Day 18 — sunny. The barrel is at 65% and the unwatered soil
    // reads warm and dry, the summer crops are lush and tall, the gardener
    // waters Bed A.
    gameState.seasonIndex = 1;
    gameState.day = 18;
    gameState.totalDays = 11;
    gameState.weather = 'Sunny';
    gameState.coins = 184;
    gameState.water = 65;
    gameState.seeds = 9;
    gameState.harvest = 8;
    gameState.best = 8;
    gameState.selectedBedId = 'A';
    gameState.gardenerBedId = 'A';
    const bedA = bedById(gameState, 'A');
    setPlot(bedA, 0, 'tomato', 1.0, true, false);
    setPlot(bedA, 1, 'tomato', 0.9, true, false);
    setPlot(bedA, 2, 'sunflower', 1.0, true, false);
    const bedB = bedById(gameState, 'B');
    setPlot(bedB, 0, 'sunflower', 0.95, false, false);
    setPlot(bedB, 1, 'tomato', 0.8, false, false);
    setPlot(bedB, 2, 'tomato', 0.65, false, false);
    const bedC = bedById(gameState, 'C');
    setPlot(bedC, 0, 'tomato', 0.75, false, false);
    setPlot(bedC, 1, 'tomato', 0.7, false, false);
    setPlot(bedC, 2, 'sunflower', 0.6, false, false);
    const bedD = bedById(gameState, 'D');
    setPlot(bedD, 0, 'sunflower', 1.0, false, false);
    setPlot(bedD, 1, 'sunflower', 0.85, false, false);
    setPlot(bedD, 2, 'flower', 0.7, false, false);
    const bedE = bedById(gameState, 'E');
    setPlot(bedE, 0, 'tomato', 0.6, false, false);
    setPlot(bedE, 1, 'tomato', 0.55, false, false);
    setPlot(bedE, 2, 'sunflower', 0.5, false, false);
    return;
  }

  if (shotName === 'autumn') {
    // Autumn, Day 32 — golden hour. The gardener harvests a ripe pumpkin bed
    // while the floating harvest text is on screen.
    gameState.seasonIndex = 2;
    gameState.day = 32;
    gameState.totalDays = 18;
    gameState.weather = 'Golden';
    gameState.coins = 246;
    gameState.water = 55;
    gameState.seeds = 7;
    gameState.harvest = 14;
    gameState.best = 14;
    gameState.selectedBedId = 'D';
    gameState.gardenerBedId = 'D';
    gameState.gardenerAction = 'harvest';
    gameState.selectedTool = 'shears';
    const bedA = bedById(gameState, 'A');
    setPlot(bedA, 0, 'pumpkin', 1.0, false, false);
    setPlot(bedA, 1, 'pumpkin', 0.9, false, false);
    setPlot(bedA, 2, 'pumpkin', 0.7, false, false);
    const bedB = bedById(gameState, 'B');
    setPlot(bedB, 0, 'pumpkin', 1.0, false, false);
    setPlot(bedB, 1, 'flower', 0.9, false, false);
    setPlot(bedB, 2, 'flower', 0.6, false, false);
    const bedC = bedById(gameState, 'C');
    setPlot(bedC, 0, 'pumpkin', 0.8, false, false);
    setPlot(bedC, 1, 'pumpkin', 0.65, false, false);
    setPlot(bedC, 2, 'flower', 0.5, false, false);
    const bedD = bedById(gameState, 'D');
    setPlot(bedD, 0, 'pumpkin', 1.0, false, false);
    setPlot(bedD, 1, 'pumpkin', 1.0, false, false);
    setPlot(bedD, 2, 'pumpkin', 0.85, false, false);
    const bedE = bedById(gameState, 'E');
    setPlot(bedE, 0, 'pumpkin', 0.75, false, false);
    setPlot(bedE, 1, 'flower', 0.7, false, false);
    setPlot(bedE, 2, 'pumpkin', 0.6, false, false);
    gameState.floaters = [{ text: '+3 Pumpkin  +$36', x: 620, y: 235, timer: 90 }];
    return;
  }

  // winter — Winter, Day 46, cozy dusk. Snow, string lights, the gardener in a
  // red scarf, and frost kale sheltered under glass cloches in the greenhouse bed.
  gameState.seasonIndex = 3;
  gameState.day = 46;
  gameState.totalDays = 25;
  gameState.weather = 'Snow';
  gameState.coins = 312;
  gameState.water = 70;
  gameState.seeds = 6;
  gameState.harvest = 21;
    gameState.best = 21;
  gameState.selectedBedId = 'E';
  gameState.gardenerBedId = 'E';
  const bedA = bedById(gameState, 'A');
  setPlot(bedA, 0, 'frostKale', 1.0, false, true);
  setPlot(bedA, 1, 'frostKale', 0.9, false, true);
  setPlot(bedA, 2, 'frostKale', 0.7, false, false);
  const bedB = bedById(gameState, 'B');
  setPlot(bedB, 0, 'frostHerb', 1.0, false, true);
  setPlot(bedB, 1, 'frostHerb', 0.85, false, true);
  setPlot(bedB, 2, 'frostHerb', 0.6, false, false);
  const bedC = bedById(gameState, 'C');
  setPlot(bedC, 0, 'frostHerb', 0.85, true, false);
  setPlot(bedC, 1, 'frostHerb', 0.7, true, false);
  setPlot(bedC, 2, 'frostHerb', 0.5, true, false);
  const bedD = bedById(gameState, 'D');
  setPlot(bedD, 0, 'frostKale', 0.9, false, true);
  setPlot(bedD, 1, 'frostKale', 0.8, false, true);
  setPlot(bedD, 2, 'frostKale', 0.6, false, false);
  const bedE = bedById(gameState, 'E');
  setPlot(bedE, 0, 'frostKale', 0.85, false, true);
  setPlot(bedE, 1, 'frostKale', 0.7, false, true);
  setPlot(bedE, 2, 'frostHerb', 0.6, false, false);
}

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot && SHOT_NAMES.includes(shot)) return shot;
  return null;
}
