// Kebun Atap — shared constants: iso geometry (locked from visual benchmark v5.8),
// the four season palettes, the crop catalogue and the tool list.
// Everything the renderer and the game logic both need lives here, in one place.
export const VIEW_W = 1024;
export const VIEW_H = 576;
export const WORLD_W = 512;
export const WORLD_H = 288;

// Iso diorama geometry — DO NOT CHANGE (locked v5.8).
export const OX = 256;
export const OY = 20;
export const HW = 18; // half tile width
export const HH = 9; // half tile height
export const TW = 36;
export const TH = 18;
export const GRID = 9;
export const SLAB = 44;

export const SEASON_DAYS = 7; // days per season; the calendar advances every 7 days
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const WEATHERS = ['Sunny', 'Rain', 'Golden', 'Snow'];

// Growth stages every crop passes through, in order.
export const STAGES = ['Seed', 'Sprout', 'Blooming', 'Ripe'];

// Crop catalogue: name, seasons it thrives in, days to ripen when watered,
// coins earned per harvest, and the colour set the renderer uses.
export const CROPS = {
  strawberry: {
    label: 'Strawberry', seasons: ['Spring'], daysToRipe: 3, coins: 6,
    leaf: ['#4a6b3e', '#5a7d4a', '#6b8f5a', '#7ba05b'], fruit: '#c25a34', fruitHi: '#e88a5a',
  },
  sweetBerry: {
    label: 'Sweet Berry', seasons: ['Spring'], daysToRipe: 3, coins: 6,
    leaf: ['#4a6b3e', '#5a7d4a', '#6b8f5a', '#7ba05b'], fruit: '#c25a34', fruitHi: '#e88a5a',
  },
  tomato: {
    label: 'Tomato', seasons: ['Summer'], daysToRipe: 4, coins: 8,
    leaf: ['#4a6b3e', '#5a7d4a', '#6b8f5a', '#7ba05b'], fruit: '#c25a34', fruitHi: '#e88a5a',
  },
  sunflower: {
    label: 'Sunflower', seasons: ['Summer'], daysToRipe: 4, coins: 9,
    leaf: ['#4a6b3e', '#5a7d4a', '#6b8f5a', '#7ba05b'], fruit: '#f2d06a', fruitHi: '#f7e3a1',
  },
  pumpkin: {
    label: 'Pumpkin', seasons: ['Autumn'], daysToRipe: 5, coins: 12,
    leaf: ['#7a6b2e', '#8a7a3a', '#6b5a28', '#9a8a4a'], fruit: '#d97a2a', fruitHi: '#f2a85a',
  },
  frostKale: {
    label: 'Frost Kale', seasons: ['Winter'], daysToRipe: 4, coins: 10,
    leaf: ['#3a5a4a', '#4a6b5a', '#2e4a3e'], fruit: '#7ba05b', fruitHi: '#a8c8a0',
  },
  frostHerb: {
    label: 'Frost Herb', seasons: ['Winter'], daysToRipe: 3, coins: 7,
    leaf: ['#7ba05b', '#6b8f5a', '#8ab06a'], fruit: '#e8dcc0', fruitHi: '#ffffff',
  },
  flower: {
    label: 'Marigold', seasons: ['Spring', 'Autumn'], daysToRipe: 3, coins: 5,
    leaf: ['#4a6b3e', '#5a7d4a', '#6b8f5a', '#7ba05b'], fruit: '#f2d06a', fruitHi: '#f7e3a1',
  },
};

// One crop the player may plant in each season (the seed packet cycles with the season).
export const SEASON_CROP = {
  Spring: 'strawberry',
  Summer: 'tomato',
  Autumn: 'pumpkin',
  Winter: 'frostKale',
};

// Tools on the hotbar, in slot order. Slot 5 (Cloche) protects one bed from winter frost.
export const TOOLS = [
  { id: 'can', label: 'Watering Can', key: '1' },
  { id: 'trowel', label: 'Trowel', key: '2' },
  { id: 'shears', label: 'Shears', key: '3' },
  { id: 'seeds', label: 'Seeds', key: '4' },
  { id: 'cloche', label: 'Cloche', key: '5' },
];

// The five raised beds on the rooftop, in draw order (back to front).
// i0/j0 are the bed's back corner in grid coords; w/h its footprint in tiles.
export const BEDS = [
  { id: 'A', i0: 1, j0: 1, w: 2, h: 2, label: 'Bed A' },
  { id: 'B', i0: 6, j0: 1, w: 2, h: 2, label: 'Bed B' },
  { id: 'E', i0: 4, j0: 3, w: 1, h: 2, label: 'Bed E' },
  { id: 'C', i0: 1, j0: 6, w: 2, h: 2, label: 'Bed C' },
  { id: 'D', i0: 6, j0: 6, w: 2, h: 2, label: 'Bed D' },
];

// Palette per season. The iso city, the slab and the deck stay the same in every
// season (locked v5.8); only sky, light, weather and the plants change.
export const SEASON_STYLE = {
  Spring: {
    sky: ['#8ad0d8', '#a8d8e8', '#c8e8d8', '#e8f2d8', '#f2e8c8'],
    sun: '#fff2c8', sunPos: [360, 20], sunR: 7, sunGlow: 50, cloud: '#ffffff', cloudAlpha: 0.85,
    cityFar: '#5a6a8a', cityMid: '#6a7a92', cityAlpha: 0.45, midAlpha: 0.58,
    haze: 'rgba(200,220,200,0.35)', mist: 'rgba(200,220,200,0.4)',
    rain: false, rainDrops: 0, snow: false, snowflakes: 0,
    deckTint: 0, soilWetTint: '#3a2a1e', vignette: 'rgba(40,60,30,0.10)',
    motes: '#ffe8a8', gardenerScarf: false, greenhouse: false,
    weatherLabel: 'SUNNY', weatherIcon: 'sun',
  },
  Summer: {
    // Hot midday: pale washed-out blue-white sky, a fierce sun with a wide
    // warm glare, and a warm haze on the horizon — clearly hotter than Spring.
    sky: ['#6ac8f2', '#9adcf8', '#c8ecf8', '#ffe8a8', '#ffd98a'],
    sun: '#fffbe8', sunPos: [420, 14], sunR: 10, sunGlow: 78, cloud: '#ffffff', cloudAlpha: 0.55,
    cityFar: '#4a5a7a', cityMid: '#5a6a82', cityAlpha: 0.42, midAlpha: 0.55,
    haze: 'rgba(255,220,150,0.45)', mist: 'rgba(255,225,160,0.4)',
    rain: false, rainDrops: 0, snow: false, snowflakes: 0,
    deckTint: 0, soilWetTint: '#2e2118', vignette: 'rgba(60,50,10,0.08)',
    motes: '#fff2a8', gardenerScarf: false, greenhouse: false,
    weatherLabel: 'SUNNY', weatherIcon: 'sun',
  },
  Autumn: {
    sky: ['#e8a85a', '#e89a6a', '#d98a7a', '#b87a9a', '#8a6a9a'],
    sun: '#ffd98a', sunPos: [120, 24], sunR: 7, sunGlow: 50, cloud: '#d8a89a', cloudAlpha: 0.7,
    cityFar: '#6a4a5a', cityMid: '#7a5a62', cityAlpha: 0.4, midAlpha: 0.5,
    haze: 'rgba(230,180,140,0.35)', mist: 'rgba(230,180,140,0.4)',
    rain: false, rainDrops: 0, snow: false, snowflakes: 0,
    deckTint: 0, soilWetTint: '#3a2a1e', vignette: 'rgba(80,40,20,0.14)',
    motes: '#ffd98a', gardenerScarf: false, greenhouse: false,
    weatherLabel: 'GOLDEN', weatherIcon: 'sun',
  },
  Winter: {
    sky: ['#2e3a6a', '#4a5a8a', '#6a7aa8', '#8a94b8', '#a89ab8'],
    sun: '#f7ead0', sunPos: [150, 16], sunR: 7, sunGlow: 50, cloud: '#c9c4d8', cloudAlpha: 0.7,
    cityFar: '#2a2a48', cityMid: '#4a4a72', cityAlpha: 0.45, midAlpha: 0.5,
    haze: 'rgba(200,200,230,0.35)', mist: 'rgba(168,154,184,0.6)',
    rain: false, rainDrops: 0, snow: true, snowflakes: 40,
    deckTint: 0, soilWetTint: '#3a2a1e', vignette: 'rgba(30,20,60,0.16)',
    motes: '#ffd98a', gardenerScarf: true, greenhouse: true,
    weatherLabel: 'SNOW', weatherIcon: 'snow',
  },
};
