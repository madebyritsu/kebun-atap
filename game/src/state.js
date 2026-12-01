// Kebun Atap — game state: beds, crops, water, coins, days and seasons.
// A crop is { crop, growth } where growth runs 0..1; its visible stage is
// growth * 4 floored. Watered soil grows twice as fast; dry soil half as fast.
// Rain waters every bed and refills the barrel for free.
import { BEDS, CROPS, SEASONS, SEASON_CROP, SEASON_DAYS } from './config.js';

const SAVE_KEY = 'kebun-atap-best-harvest-v1';

export function makePlot() {
  return { crop: null, growth: 0, wet: false, cloche: false };
}

export function makeBed(bedDef) {
  return {
    id: bedDef.id,
    label: bedDef.label,
    i0: bedDef.i0,
    j0: bedDef.j0,
    w: bedDef.w,
    h: bedDef.h,
    plots: [makePlot(), makePlot(), makePlot()],
  };
}

export function newGameState() {
  const gameState = {
    seasonIndex: 0, // Spring
    day: 1, // day inside the current season, 1..7
    totalDays: 1,
    coins: 120,
    water: 80, // barrel level, 0..100
    seeds: 12,
    harvest: 0,
    best: 0,
    selectedBedId: 'C',
    selectedTool: 'can',
    weather: 'Sunny',
    message: '',
    messageTimer: 0,
    floaters: [], // { text, x, y, timer }
    beds: BEDS.map(makeBed),
    gardenerBedId: 'C',
    gardenerAction: 'water', // 'water' | 'harvest' | 'idle'
    wilted: 0,
  };
  try {
    const saved = window.localStorage.getItem(SAVE_KEY);
    if (saved !== null) gameState.best = Number(saved) || 0;
  } catch {
    gameState.best = 0;
  }
  return gameState;
}

export function seasonOf(gameState) {
  return SEASONS[gameState.seasonIndex];
}

export function seasonCropOf(gameState) {
  return SEASON_CROP[seasonOf(gameState)];
}

export function stageOf(plot) {
  if (!plot.crop) return -1;
  if (plot.growth >= 1) return 3;
  return Math.min(3, Math.floor(plot.growth * 4));
}

export function isRipe(plot) {
  return plot.crop !== null && plot.growth >= 1;
}

export function cropLabel(plot) {
  return plot.crop ? CROPS[plot.crop].label : 'Empty Bed';
}

export function growthPercent(plot) {
  return Math.round(plot.growth * 100);
}

export function bedById(gameState, bedId) {
  return gameState.beds.find((bed) => bed.id === bedId);
}

// Plant the season's crop in the first empty plot of a bed.
export function plantInBed(gameState, bed) {
  if (gameState.seeds <= 0) return { ok: false, reason: 'No seeds left — harvest to earn more!' };
  const plot = bed.plots.find((p) => p.crop === null);
  if (!plot) return { ok: false, reason: 'This bed is full' };
  plot.crop = seasonCropOf(gameState);
  plot.growth = 0;
  plot.wet = false;
  gameState.seeds -= 1;
  return { ok: true, crop: plot.crop };
}

// Water every plot of a bed. Costs 10 water from the barrel.
export function waterBed(gameState, bed) {
  if (gameState.water < 10) return { ok: false, reason: 'Barrel empty — wait for rain!' };
  if (!bed.plots.some((p) => p.crop)) return { ok: false, reason: 'Nothing planted here yet' };
  gameState.water = Math.max(0, gameState.water - 10);
  for (const plot of bed.plots) if (plot.crop) plot.wet = true;
  return { ok: true };
}

// Harvest every ripe plot of a bed.
export function harvestBed(gameState, bed) {
  const ripe = bed.plots.filter(isRipe);
  if (ripe.length === 0) return { ok: false, reason: 'Nothing ripe here yet' };
  let earned = 0;
  let gainedSeeds = 0;
  let firstLabel = '';
  for (const plot of ripe) {
    const def = CROPS[plot.crop];
    earned += def.coins;
    gainedSeeds += 1;
    firstLabel = def.label;
    plot.crop = null;
    plot.growth = 0;
    plot.wet = false;
    plot.cloche = false;
  }
  gameState.coins += earned;
  gameState.harvest += ripe.length;
  gameState.seeds += gainedSeeds;
  if (gameState.harvest > gameState.best) {
    gameState.best = gameState.harvest;
    try {
      window.localStorage.setItem(SAVE_KEY, String(gameState.best));
    } catch {
      // storage unavailable (private mode): best score just lives for the session
    }
  }
  return { ok: true, count: ripe.length, earned, label: firstLabel };
}

// Put a glass cloche over one bed: its crops survive the winter frost.
export function clocheBed(gameState, bed) {
  const plot = bed.plots.find((p) => p.crop && !p.cloche);
  if (!plot) return { ok: false, reason: 'Plant something first, then cover it' };
  plot.cloche = true;
  return { ok: true };
}

// End the day: crops grow, rain may fall, the season may turn.
export function nextDay(gameState, rng) {
  gameState.totalDays += 1;
  gameState.day += 1;
  const seasonChanged = gameState.day > SEASON_DAYS;
  if (seasonChanged) {
    gameState.day = 1;
    gameState.seasonIndex = (gameState.seasonIndex + 1) % SEASONS.length;
  }
  const season = seasonOf(gameState);
  const raining = season === 'Summer' ? rng() < 0.45 : season === 'Spring' ? rng() < 0.35 : false;
  gameState.weather = raining ? 'Rain' : season === 'Autumn' ? 'Golden' : season === 'Winter' ? 'Snow' : 'Sunny';
  if (raining) {
    gameState.water = 100;
    for (const bed of gameState.beds) for (const plot of bed.plots) if (plot.crop) plot.wet = true;
  }
  let wiltedToday = 0;
  for (const bed of gameState.beds) {
    for (const plot of bed.plots) {
      if (!plot.crop) continue;
      const def = CROPS[plot.crop];
      const inSeason = def.seasons.includes(season);
      if (!inSeason && season === 'Winter' && !plot.cloche) {
        // Out-of-season crops freeze in winter unless sheltered under a cloche.
        plot.crop = null;
        plot.growth = 0;
        plot.wet = false;
        wiltedToday += 1;
        continue;
      }
      if (!inSeason) continue; // dormant out of season: no growth, no death
      const rate = (plot.wet ? 2 : 0.5) / def.daysToRipe;
      plot.growth = Math.min(1, plot.growth + rate);
      if (!raining) plot.wet = false; // soil dries out overnight unless it rained
    }
  }
  gameState.wilted = wiltedToday;
  gameState.seeds += 1; // the rooftop sparrows drop one seed a day
  return { seasonChanged, raining, wiltedToday };
}

export function addFloater(gameState, text, x, y) {
  gameState.floaters.push({ text, x, y, timer: 90 });
}

export function setMessage(gameState, text) {
  gameState.message = text;
  gameState.messageTimer = 150;
}
