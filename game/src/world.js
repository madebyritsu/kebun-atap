// Kebun Atap — the rooftop world, drawn on a 512x288 offscreen canvas and upscaled 2x.
// Adapted from visual benchmark v5.8 (locked): the same iso island, plaster slab,
// layered iso city and string lights; only the sky, weather and plants change
// with the season. Every draw call here runs with the seeded RNG reset, so the
// same state always paints the same pixels.
import { OX, OY, HW, HH, TW, TH, GRID, SEASON_STYLE, CROPS } from './config.js';
import { rnd, pick, shade } from './random.js';
import { stageOf } from './state.js';

const SHADOW = 'rgba(30,22,55,0.28)';
const SNOW = '#e8eef7';
const SNOW_SH = '#c9d4e8';

const PAL = {
  deck: ['#a8763e', '#b0824a', '#96682f', '#ab7d46'],
  deckLine: 'rgba(90,60,25,0.35)',
  terra: ['#b5654a', '#a85a40', '#bd7050'],
  terraIn: '#d98a5a', terraDot: '#8f452c',
  bedWoodL: '#8a6238', bedWoodR: '#6e4a28',
  soilDry: '#5a4632', soilWet: '#3a2a1e',
  skin: '#e8b88a', skinShade: '#c98f5e',
  shirt: '#5a7d8a', shirtShade: '#42606c',
  pants: '#6b5a4a', apron: '#c9a86a', apronShade: '#a8894f',
  hat: '#d9b96a', hatShade: '#b89a4a', hatBand: '#8a6a3a',
  boot: '#5a4636', scarf: '#c25a34', scarfHi: '#e8dcc0',
  can: '#2e8a9a', canLight: '#5ec8d8', canDark: '#1e5a68',
  water: '#7fb8d9', waterHi: '#b8e8f8',
  acBody: '#b8b8ae', acDark: '#8a8a80',
  barrel: '#8a6238', barrelBand: '#4a4a42',
  post: '#7a5a2e', rail: '#b0824a', railHi: '#d9b96a',
  wire: '#5a4632', bulb: '#ffd98a', bulbGlow: 'rgba(255,200,120,0.6)',
};

export function tileTop(i, j) {
  return [OX + (i - j) * HW, OY + (i + j) * HH];
}

function diaPath(o, cx, cy) {
  o.beginPath();
  o.moveTo(cx, cy);
  o.lineTo(cx + HW, cy + HH);
  o.lineTo(cx, cy + TH);
  o.lineTo(cx - HW, cy + HH);
  o.closePath();
}

function px(o, x, y, w, h, col) {
  o.fillStyle = col;
  o.fillRect(Math.round(x), Math.round(y), w, h);
}

function cloud(o, x, y, s, col, alpha) {
  o.save();
  o.globalAlpha = alpha;
  o.fillStyle = col;
  o.fillRect(x, y, 42 * s, 7 * s);
  o.fillRect(x + 12 * s, y - 6 * s, 34 * s, 7 * s);
  o.fillRect(x + 28 * s, y + 2 * s, 30 * s, 6 * s);
  o.fillRect(x + 6 * s, y + 5 * s, 52 * s, 4 * s);
  o.restore();
}

// Water pour, drawn unscaled (after every bed) so the stream lands exactly
// on the plants: from the can's rose head down onto the middle of the bed's
// soil. The gardener sprite is scaled (see gardenerScale), so the spout's
// on-screen spot is the local offset times that scale.
function gardenerScale(gameState) {
  // Back beds (A/B) sit at the far edge of the roof, so the gardener reads
  // small and gets lost among the tall plants and the selection diamond.
  // He is drawn 1.35x there instead of 1.2x — same tile, same bed, just
  // more present. Front/middle beds keep 1.2x. (v6.5: Summer fix.)
  return (gameState.gardenerBedId === 'A' || gameState.gardenerBedId === 'B') ? 1.35 : 1.2;
}
const SPOUT_DX = -36, SPOUT_DY = -23; // rose-head offset from the gardener's feet

function drawWaterPour(o, gameState) {
  const bed = gameState.beds.find((b) => b.id === gameState.gardenerBedId) || gameState.beds[3];
  const [gtx, gty] = tileTop(bed.i0 + bed.w, bed.j0);
  const FX = gtx;
  const FY = gty + 16;
  const [btx, bty] = tileTop(bed.i0, bed.j0);
  const bby = tileTop(bed.i0 + bed.w, bed.j0 + bed.h)[1];
  const soilCx = btx;
  const soilCy = Math.round((bty + bby) / 2);
  const scale = gardenerScale(gameState);
  const spoutX = Math.round(FX + SPOUT_DX * scale);
  const spoutY = Math.round(FY + SPOUT_DY * scale);
  // nine bigger drops arcing from the spout down onto the soil centre, so
  // the watering action reads at a glance even when the gardener is small
  // (v6.5: Summer fix — the arc is the action's clearest tell).
  for (let k = 0; k < 9; k++) {
    const t = (k + 1) / 9;
    const dx = Math.round(spoutX + (soilCx - spoutX) * t);
    const dy = Math.round(spoutY + (soilCy + 3 - spoutY) * t + Math.sin(t * Math.PI) * 1.5);
    px(o, dx, dy, 4, 4, PAL.waterHi);
    px(o, dx + 1, dy + 1, 2, 2, '#ffffff');
  }
  // glints on the wet foliage
  px(o, soilCx - 5, soilCy - 3, 2, 2, '#ffffff');
  px(o, soilCx + 6, soilCy, 2, 2, '#ffffff');
  px(o, soilCx + 2, soilCy + 4, 2, 2, '#b8e8f8');
  px(o, soilCx - 9, soilCy - 5, 2, 2, '#ffffff');
  px(o, soilCx + 9, soilCy + 2, 2, 2, '#b8e8f8');
  // splash on the soil centre
  px(o, soilCx - 2, soilCy + 1, 4, 3, PAL.waterHi);
  px(o, soilCx + 4, soilCy + 3, 4, 3, PAL.water);
  px(o, soilCx + 1, soilCy + 5, 4, 3, PAL.waterHi);
  px(o, soilCx - 3, soilCy + 4, 3, 3, '#ffffff');
  px(o, soilCx + 7, soilCy + 6, 3, 3, '#ffffff');
  px(o, soilCx + 2, soilCy + 2, 2, 2, '#ffffff');
  px(o, soilCx - 6, soilCy + 6, 3, 3, PAL.water);
  px(o, soilCx + 9, soilCy + 5, 3, 3, PAL.waterHi);
}

const FAR_BUILDINGS = [[8, 28, 26, 50], [42, 18, 20, 60], [70, 36, 24, 42], [100, 24, 18, 54],
  [180, 30, 22, 48], [210, 20, 16, 58], [240, 34, 20, 44], [290, 26, 24, 52],
  [330, 16, 18, 62], [360, 32, 22, 46], [430, 30, 24, 48], [465, 20, 18, 58], [490, 38, 22, 40]];
const MID_BUILDINGS = [[0, 60, 16, 20], [18, 54, 22, 26], [48, 46, 16, 34], [72, 58, 26, 22], [104, 48, 18, 32],
  [330, 50, 20, 30], [358, 58, 24, 22], [392, 44, 16, 36], [418, 56, 26, 24], [452, 50, 20, 30], [478, 58, 20, 22]];

function drawSky(o, style, raining) {
  const sky = o.createLinearGradient(0, 0, 0, 288);
  if (raining) {
    // Fresh overcast: grey-blue, lighter toward the horizon; no sun.
    const overcast = ['#6e8fa8', '#7d9bb0', '#8fa9b8', '#a8b8bd', '#c0c4bc'];
    sky.addColorStop(0, overcast[0]);
    sky.addColorStop(0.35, overcast[1]);
    sky.addColorStop(0.6, overcast[2]);
    sky.addColorStop(0.8, overcast[3]);
    sky.addColorStop(1, overcast[4]);
  } else {
    sky.addColorStop(0, style.sky[0]);
    sky.addColorStop(0.35, style.sky[1]);
    sky.addColorStop(0.6, style.sky[2]);
    sky.addColorStop(0.8, style.sky[3]);
    sky.addColorStop(1, style.sky[4]);
  }
  o.fillStyle = sky;
  o.fillRect(0, 0, 512, 288);
  if (!raining) {
    const [sx, sy] = style.sunPos;
    const glowR = style.sunGlow || 50;
    const glow = o.createRadialGradient(sx, sy, 3, sx, sy, glowR);
    glow.addColorStop(0, 'rgba(255,240,200,0.75)');
    glow.addColorStop(1, 'rgba(247,234,208,0)');
    o.fillStyle = glow;
    o.fillRect(sx - glowR, sy - glowR, glowR * 2, glowR * 2);
    o.fillStyle = style.sun;
    o.beginPath();
    o.arc(sx, sy, style.sunR || 7, 0, Math.PI * 2);
    o.fill();
    // Summer glare ring: a second, wider halo so the midday sun reads fierce.
    if (style.sunGlow && style.sunGlow > 60) {
      o.strokeStyle = 'rgba(255,250,220,0.5)';
      o.lineWidth = 2;
      o.beginPath();
      o.arc(sx, sy, (style.sunR || 7) + 5, 0, Math.PI * 2);
      o.stroke();
    }
  }
  // Rain clouds read grey-blue; dry-season clouds keep the season colour.
  const cloudCol = raining ? '#b8c4cc' : style.cloud;
  const cloudAlpha = raining ? 0.9 : style.cloudAlpha;
  cloud(o, 185, 30, 0.8, cloudCol, cloudAlpha);
  cloud(o, 335, 30, 0.7, cloudCol, cloudAlpha * 0.85);
}

function drawCity(o, style) {
  // Far layer: distant skyscrapers, one leaning tower, a water tank, antennas.
  o.fillStyle = style.cityFar;
  o.globalAlpha = style.cityAlpha;
  for (const [bx, by, bw, bh] of FAR_BUILDINGS) o.fillRect(bx, by, bw, bh);
  o.beginPath();
  o.moveTo(403, 22); o.lineTo(423, 22); o.lineTo(420, 78); o.lineTo(400, 78);
  o.closePath(); o.fill();
  o.fillRect(298, 18, 8, 6);
  o.beginPath(); o.moveTo(297, 18); o.lineTo(302, 14); o.lineTo(307, 18); o.closePath(); o.fill();
  o.fillRect(299, 24, 1, 2);
  o.fillRect(304, 24, 1, 2);
  o.strokeStyle = style.cityFar;
  o.lineWidth = 1;
  o.beginPath(); o.moveTo(191, 30); o.lineTo(191, 18); o.stroke();
  o.beginPath(); o.moveTo(339, 16); o.lineTo(339, 6); o.stroke();
  o.globalAlpha = 1;
  for (const [bx, by] of [[52, 18], [339, 6], [474, 20]]) {
    o.fillStyle = 'rgba(255,90,90,0.35)';
    o.beginPath(); o.arc(bx, by, 4, 0, Math.PI * 2); o.fill();
    o.fillStyle = '#ff5a5a';
    o.fillRect(bx - 1, by - 1, 2, 2);
  }
  // Middle layer: neighbouring apartments with snow roofs and chimneys.
  o.fillStyle = style.cityMid;
  o.globalAlpha = style.midAlpha;
  for (const [bx, by, bw, bh] of MID_BUILDINGS) o.fillRect(bx, by, bw, 80 - by);
  if (style.snow) {
    o.globalAlpha = 0.5;
    o.fillStyle = SNOW;
    for (const [bx, by, bw] of MID_BUILDINGS) o.fillRect(bx, by, bw, 2);
  }
  o.globalAlpha = style.midAlpha * 0.9;
  o.fillStyle = style.cityMid;
  o.fillRect(56, 41, 3, 5);
  o.fillRect(400, 39, 3, 5);
  o.fillRect(112, 43, 3, 5);
  if (style.snow) {
    o.globalAlpha = 0.5;
    o.fillStyle = SNOW;
    o.fillRect(56, 40, 3, 1);
    o.fillRect(400, 38, 3, 1);
    o.fillRect(112, 42, 3, 1);
  }
  for (const [bx, by, bw] of MID_BUILDINGS) {
    for (let wy = by + 5; wy < 76; wy += 8) {
      for (let wx = bx + 4; wx < bx + bw - 3; wx += 7) {
        const r = rnd();
        if (r > 0.75) {
          o.globalAlpha = 0.55;
          o.fillStyle = '#ffb84a';
          o.fillRect(wx, wy, 2, 3);
        } else if (r > 0.6) {
          o.globalAlpha = 0.45;
          o.fillStyle = '#8a8ab0';
          o.fillRect(wx, wy, 2, 3);
        }
      }
    }
  }
  o.globalAlpha = 1;
  const haze = o.createLinearGradient(0, 58, 0, 104);
  haze.addColorStop(0, 'rgba(200,200,230,0)');
  haze.addColorStop(0.5, style.haze);
  haze.addColorStop(1, 'rgba(200,200,230,0)');
  o.fillStyle = haze;
  o.fillRect(0, 58, 512, 46);
}

function drawNeighborPeaks(o, style) {
  // The bottom band of the frame used to be dead mist with two flat grey
  // diamonds. v6.5 fills it with the city below the rooftop: a distant
  // rooftop silhouette band along the bottom edge (left and right of the
  // hotbar), then two smaller, richer neighbouring rooftops in the corners.
  // All coordinates are fixed — no rnd()/pick() here — so the seeded RNG
  // sequence for the deck and plants drawn after this is untouched.
  // Distant rooftop silhouettes, left and right of the hotbar dock.
  const sil = shade(style.cityMid, -30);
  const silRoofs = [
    [0, 244, 52], [50, 238, 60], [108, 246, 48], [154, 240, 36],
    [330, 242, 48], [376, 236, 58], [432, 244, 44], [474, 238, 38],
  ];
  o.fillStyle = sil;
  for (const [rx, ry, rw] of silRoofs) o.fillRect(rx, ry, rw, 288 - ry);
  o.globalAlpha = 0.5;
  o.fillStyle = '#ffb84a';
  for (const [rx, ry, rw] of silRoofs) {
    o.fillRect(rx + 8, ry + 10, 2, 3);
    o.fillRect(rx + rw - 12, ry + 12, 2, 3);
  }
  o.globalAlpha = 0.45;
  o.fillStyle = '#a8b8d8';
  for (const [rx, ry, rw] of silRoofs) o.fillRect(rx + Math.floor(rw / 2) - 1, ry + 20, 2, 3);
  o.globalAlpha = 1;
  // Two lower neighbouring rooftops peeking in at the extreme bottom corners,
  // drawn in the same 2:1 iso projection. The centre behind the dock stays mist.
  // Smaller than v6.4 (half-width 44, not 54) and detailed — chimney, water
  // tank and two rows of lit windows per face — so they read as apartments,
  // not flat slabs.
  const roof = style.snow ? '#8a7a9a' : '#7a6a82';
  const faceL = style.snow ? '#7a6a8e' : '#6a5a72';
  const faceR = style.snow ? '#6a5a7e' : '#5a4a62';
  for (const [tx, ty] of [[14, 238], [498, 234]]) {
    o.fillStyle = roof;
    o.beginPath();
    o.moveTo(tx, ty); o.lineTo(tx + 44, ty + 22); o.lineTo(tx, ty + 44); o.lineTo(tx - 44, ty + 22);
    o.closePath(); o.fill();
    o.fillStyle = faceL;
    o.beginPath();
    o.moveTo(tx - 44, ty + 22); o.lineTo(tx, ty + 44); o.lineTo(tx, ty + 66); o.lineTo(tx - 44, ty + 44);
    o.closePath(); o.fill();
    o.fillStyle = faceR;
    o.beginPath();
    o.moveTo(tx + 44, ty + 22); o.lineTo(tx, ty + 44); o.lineTo(tx, ty + 66); o.lineTo(tx + 44, ty + 44);
    o.closePath(); o.fill();
    if (style.snow) {
      o.globalAlpha = 0.55;
      o.strokeStyle = SNOW;
      o.lineWidth = 3;
      o.beginPath();
      o.moveTo(tx, ty); o.lineTo(tx + 44, ty + 22);
      o.moveTo(tx, ty); o.lineTo(tx - 44, ty + 22);
      o.stroke();
    } else {
      // pale roof-edge highlight so the diamond reads as a roof, not a flat slab
      o.globalAlpha = 0.5;
      o.strokeStyle = '#c9b8d8';
      o.lineWidth = 1;
      o.beginPath();
      o.moveTo(tx, ty); o.lineTo(tx + 44, ty + 22);
      o.moveTo(tx, ty); o.lineTo(tx - 44, ty + 22);
      o.stroke();
    }
    // chimney on the right slope, water tank on the left slope
    o.globalAlpha = 1;
    o.fillStyle = '#8a4a3a';
    o.fillRect(tx + 8, ty + 6, 5, 8);
    o.fillStyle = '#5a3630';
    o.fillRect(tx + 7, ty + 5, 7, 2);
    o.fillStyle = '#7a6a5a';
    o.fillRect(tx - 14, ty + 8, 8, 6);
    o.fillStyle = '#5a4a42';
    o.fillRect(tx - 14, ty + 8, 8, 2);
    // two rows of lit windows on each face (full-width band ty+44..ty+66)
    o.globalAlpha = 0.65;
    o.fillStyle = '#ffb84a';
    for (const wy of [ty + 50, ty + 60]) {
      for (const wx of [tx - 36, tx - 24, tx - 12, tx + 12, tx + 24, tx + 36]) {
        o.fillRect(wx, wy, 2, 3);
      }
    }
    o.globalAlpha = 0.55;
    o.fillStyle = '#a8b8d8';
    o.fillRect(tx - 30, ty + 55, 2, 3);
    o.fillRect(tx + 30, ty + 55, 2, 3);
    o.globalAlpha = 1;
  }
  const mist = o.createLinearGradient(0, 180, 0, 288);
  mist.addColorStop(0, 'rgba(168,154,184,0)');
  mist.addColorStop(1, style.mist);
  o.fillStyle = mist;
  o.fillRect(0, 180, 512, 108);
}

// Precipitation follows the live weather, never the season alone: a RAIN
// roll in Summer used to show no rain at all while the HUD said RAIN.
function drawWeather(o, style, weather) {
  if (weather === 'Snow') {
    const n = style.snowflakes || 40;
    for (let k = 0; k < n; k++) {
      const x = 10 + rnd() * 492;
      const y = rnd() * 240;
      o.globalAlpha = 0.55 + rnd() * 0.45;
      o.fillStyle = '#ffffff';
      const s = rnd() > 0.7 ? 2 : 1;
      o.fillRect(Math.round(x), Math.round(y), s, s);
    }
    o.globalAlpha = 1;
  }
  if (weather === 'Rain') {
    // Stronger streaks so rain reads at a glance in the cover shot:
    // brighter + longer, same 60 streaks (RNG call count unchanged, so the
    // seeded deck/city drawn after this is pixel-identical to v6.3).
    o.strokeStyle = 'rgba(170,205,235,0.9)';
    o.lineWidth = 1;
    o.beginPath();
    for (let k = 0; k < 60; k++) {
      const x = rnd() * 512;
      const y = rnd() * 220;
      o.moveTo(x, y);
      o.lineTo(x - 3, y + 16);
    }
    o.stroke();
    // Ripples live in the deck layer now (drawRainRipples, called from
    // drawDeck): drawn here, on the sky layer, every ripple outside the deck
    // diamond floated in the air — and every one inside it was hidden under
    // the tiles drawn later.
  }
}

// ---- slab: clean plaster apartment facade (v5.5), top edge flush with the deck ----
function drawSlab(o, style) {
  // left face: warm sandstone (lit side)
  o.save();
  o.beginPath();
  o.moveTo(94, 101); o.lineTo(256, 182); o.lineTo(256, 226); o.lineTo(94, 145);
  o.closePath(); o.clip();
  o.fillStyle = '#b8a88a';
  o.fillRect(94, 101, 162, 125);
  const gradL = o.createLinearGradient(0, 101, 0, 226);
  gradL.addColorStop(0, 'rgba(255,255,255,0.06)');
  gradL.addColorStop(1, 'rgba(0,0,0,0.07)');
  o.fillStyle = gradL;
  o.fillRect(94, 101, 162, 125);
  o.strokeStyle = 'rgba(90,70,50,0.07)';
  o.lineWidth = 1;
  o.beginPath(); o.moveTo(94, 113); o.lineTo(256, 194); o.stroke();
  o.beginPath(); o.moveTo(94, 133); o.lineTo(256, 214); o.stroke();
  o.restore();
  // right face: cool taupe/slate (shadow side, clearly darker)
  o.save();
  o.beginPath();
  o.moveTo(418, 101); o.lineTo(256, 182); o.lineTo(256, 226); o.lineTo(418, 145);
  o.closePath(); o.clip();
  o.fillStyle = '#6e6a72';
  o.fillRect(256, 101, 162, 125);
  const gradR = o.createLinearGradient(0, 101, 0, 226);
  gradR.addColorStop(0, 'rgba(255,255,255,0.05)');
  gradR.addColorStop(1, 'rgba(0,0,0,0.09)');
  o.fillStyle = gradR;
  o.fillRect(256, 101, 162, 125);
  o.strokeStyle = 'rgba(30,30,40,0.08)';
  o.lineWidth = 1;
  o.beginPath(); o.moveTo(418, 113); o.lineTo(256, 194); o.stroke();
  o.beginPath(); o.moveTo(418, 133); o.lineTo(256, 214); o.stroke();
  o.restore();
  // outer corner pillars (subtle vertical trim)
  o.save();
  o.beginPath();
  o.moveTo(94, 101); o.lineTo(256, 182); o.lineTo(256, 226); o.lineTo(94, 145);
  o.closePath(); o.clip();
  o.fillStyle = '#b0a08a';
  o.fillRect(93, 100, 6, 126);
  o.restore();
  o.save();
  o.beginPath();
  o.moveTo(418, 101); o.lineTo(256, 182); o.lineTo(256, 226); o.lineTo(418, 145);
  o.closePath(); o.clip();
  o.fillStyle = '#7a767e';
  o.fillRect(413, 100, 6, 126);
  o.restore();
  // crisp corner bevel where the two faces meet
  o.strokeStyle = 'rgba(232,220,192,0.8)';
  o.lineWidth = 1;
  o.beginPath(); o.moveTo(256, 188); o.lineTo(256, 222); o.stroke();
  // cornice: thick stone-gray trim right below the deck edge
  o.fillStyle = '#8a8a86';
  o.beginPath(); o.moveTo(94, 101); o.lineTo(256, 182); o.lineTo(256, 188); o.lineTo(94, 107); o.closePath(); o.fill();
  o.fillStyle = '#7a7a76';
  o.beginPath(); o.moveTo(418, 101); o.lineTo(256, 182); o.lineTo(256, 188); o.lineTo(418, 107); o.closePath(); o.fill();
  o.strokeStyle = '#b8b8b0'; o.lineWidth = 1;
  o.beginPath(); o.moveTo(94, 101); o.lineTo(256, 182); o.stroke();
  o.beginPath(); o.moveTo(418, 101); o.lineTo(256, 182); o.stroke();
  o.strokeStyle = '#5a5a56';
  o.beginPath(); o.moveTo(94, 107); o.lineTo(256, 188); o.stroke();
  o.beginPath(); o.moveTo(418, 107); o.lineTo(256, 188); o.stroke();
  // floor band: thin subtle separator (2px)
  o.fillStyle = '#a89a7e';
  o.beginPath(); o.moveTo(94, 123); o.lineTo(256, 204); o.lineTo(256, 206); o.lineTo(94, 125); o.closePath(); o.fill();
  o.fillStyle = '#5e5e66';
  o.beginPath(); o.moveTo(418, 123); o.lineTo(256, 204); o.lineTo(256, 206); o.lineTo(418, 125); o.closePath(); o.fill();
  o.strokeStyle = '#c9b89a'; o.lineWidth = 1;
  o.beginPath(); o.moveTo(94, 123); o.lineTo(256, 204); o.stroke();
  o.strokeStyle = '#7a7a82';
  o.beginPath(); o.moveTo(418, 123); o.lineTo(256, 204); o.stroke();
  // concrete plinth at the base
  o.fillStyle = '#a89a7e';
  o.beginPath(); o.moveTo(94, 141); o.lineTo(256, 222); o.lineTo(256, 226); o.lineTo(94, 145); o.closePath(); o.fill();
  o.fillStyle = '#5e5e66';
  o.beginPath(); o.moveTo(418, 141); o.lineTo(256, 222); o.lineTo(256, 226); o.lineTo(418, 145); o.closePath(); o.fill();
  // apartment windows, 3 columns x 2 floors per side; lit ones glow warm.
  // Day seasons light few windows; dusk seasons light most of them.
  const litPattern = style.snow || style.weatherLabel === 'GOLDEN'
    ? [true, true, true, true, true, false, true, true, false, true, false, false]
    : [true, false, true, false, true, false, false, true, false, false, false, false];
  const slots = [
    [126, 125, 1], [175, 149, 1], [223, 173, 1], [126, 144, 1], [175, 168, 1], [223, 192, 1],
    [385, 127, -1], [337, 151, -1], [288, 176, -1], [385, 145, -1], [337, 169, -1], [288, 194, -1],
  ];
  slots.forEach(([wx, wy, dir], idx) => apartmentWindow(o, wx, wy, dir, litPattern[idx]));
  // single thin drainpipe at the extreme right edge
  o.fillStyle = '#2a2a2e';
  o.fillRect(410, 111, 2, 37);
  o.fillStyle = '#4a4a4e';
  o.fillRect(410, 111, 1, 37);
}

function apartmentWindow(o, wpx, wpy, dir, lit) {
  const w = 9, h = 7, s = dir * w * 0.5;
  o.fillStyle = '#3a2e28';
  o.beginPath();
  o.moveTo(wpx - 1, wpy - 1);
  o.lineTo(wpx + w + 1, wpy + s + 1);
  o.lineTo(wpx + w + 1, wpy + s + h + 1);
  o.lineTo(wpx - 1, wpy + h + 1);
  o.closePath(); o.fill();
  if (lit) {
    const g = o.createLinearGradient(0, wpy - 4, 0, wpy + h + 5);
    g.addColorStop(0, '#ffd97a');
    g.addColorStop(1, '#f0a040');
    o.fillStyle = g;
  } else {
    o.fillStyle = '#2a3a4a';
  }
  o.beginPath();
  o.moveTo(wpx, wpy);
  o.lineTo(wpx + w, wpy + s);
  o.lineTo(wpx + w, wpy + s + h);
  o.lineTo(wpx, wpy + h);
  o.closePath(); o.fill();
  if (!lit) {
    o.strokeStyle = 'rgba(120,140,170,0.5)';
    o.lineWidth = 1;
    o.beginPath();
    o.moveTo(wpx, wpy);
    o.lineTo(wpx + w, wpy + s);
    o.stroke();
  }
  o.strokeStyle = '#3a2e28';
  o.lineWidth = 1;
  o.beginPath();
  o.moveTo(wpx, wpy + h / 2);
  o.lineTo(wpx + w, wpy + s + h / 2);
  o.stroke();
  o.fillStyle = '#c9b8a0';
  o.beginPath();
  o.moveTo(wpx - 1, wpy + h + 2);
  o.lineTo(wpx + w + 1, wpy + s + h + 2);
  o.lineTo(wpx + w + 1, wpy + s + h + 3);
  o.lineTo(wpx - 1, wpy + h + 3);
  o.closePath(); o.fill();
}

// ---- deck tiles (9x9, back to front) ----
function drawDeck(o, style, raining) {
  const tiles = [];
  for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) tiles.push([i, j]);
  tiles.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
  for (const [i, j] of tiles) {
    const [cx, cy] = tileTop(i, j);
    const border = (i === 0 || i === GRID - 1 || j === 0 || j === GRID - 1);
    if (border) {
      const base = pick(PAL.terra);
      o.fillStyle = base;
      diaPath(o, cx, cy); o.fill();
      o.fillStyle = PAL.terraIn;
      o.globalAlpha = 0.55;
      o.beginPath();
      o.moveTo(cx, cy + 5); o.lineTo(cx + 10, cy + 10);
      o.lineTo(cx, cy + 15); o.lineTo(cx - 10, cy + 10);
      o.closePath(); o.fill();
      o.globalAlpha = 1;
      o.fillStyle = PAL.terraDot;
      o.fillRect(cx - 1, cy + 9, 2, 2);
    } else {
      const base = pick(PAL.deck);
      o.fillStyle = base;
      diaPath(o, cx, cy); o.fill();
      o.strokeStyle = PAL.deckLine;
      o.lineWidth = 1;
      o.beginPath(); o.moveTo(cx - 7, cy + 3); o.lineTo(cx + 13, cy + 13); o.stroke();
      o.beginPath(); o.moveTo(cx - 13, cy + 7); o.lineTo(cx + 7, cy + 17); o.stroke();
      o.fillStyle = 'rgba(70,45,20,0.4)';
      o.fillRect(cx + 4, cy + 8, 2, 2);
    }
    if (border && style.snow && (i + j) % 4 === 0) {
      // organic snow mounds on some border tiles (varied blobs, never repeated)
      const blobs = 3 + Math.floor(rnd() * 3);
      for (let m = 0; m < blobs; m++) {
        const mx = cx - 9 + rnd() * 18;
        const my = cy + 3 + rnd() * 9;
        const mw = 3 + rnd() * 5;
        const mh = 2 + rnd() * 3;
        o.globalAlpha = 0.7 + rnd() * 0.25;
        o.fillStyle = pick([SNOW, '#ffffff', SNOW_SH]);
        o.fillRect(Math.round(mx), Math.round(my), Math.round(mw), Math.round(mh));
      }
      o.globalAlpha = 1;
    }
    if (border && style.weatherLabel === 'GOLDEN' && (i + j) % 3 === 0) {
      // fallen autumn leaves resting on the terrace edge
      for (let m = 0; m < 3; m++) {
        px(o, cx - 8 + rnd() * 16, cy + 4 + rnd() * 10, 2, 2, pick(['#d97a2a', '#c25a34', '#f2d06a']));
      }
    }
    if (!border && !raining && style.weatherLabel === 'SUNNY' && (i + j) % 5 === 0) {
      // tiny spring daisies sprouting between the deck boards (dry days only)
      px(o, cx - 2, cy + 8, 2, 2, '#ffffff');
      px(o, cx - 1, cy + 7, 1, 1, '#f2d06a');
    }
  }
  // Rain wets the deck: darkened tiles plus small puddles with a sky sheen.
  if (raining) { drawRainPuddles(o); drawRainRipples(o); }
}

// Rain puddles on fixed open-deck spots (never under a bed), so the seeded
// RNG sequence — and every plant drawn after it — is untouched.
const PUDDLES = [
  { tile: [0, 5], w: 12, h: 4 }, // left deck wood
  { tile: [4, 8], w: 14, h: 5 }, // front-centre deck wood
  { tile: [8, 3], w: 12, h: 4 }, // right deck wood
  { tile: [8, 8], w: 14, h: 5 }, // front-bottom terracotta edge
];

function drawRainPuddles(o) {
  for (const { tile, w, h } of PUDDLES) {
    const [cx, cy] = tileTop(tile[0], tile[1]);
    const pxc = cx, pyc = cy + HH; // tile centre
    // wet darkening over the whole tile
    o.fillStyle = 'rgba(30,50,80,0.22)';
    diaPath(o, cx, cy);
    o.fill();
    // the puddle: sky-blue sheen, pale core, thin ripple ring
    o.fillStyle = 'rgba(150,190,220,0.55)';
    o.beginPath(); o.ellipse(pxc, pyc, w / 2, h / 2, 0, 0, Math.PI * 2); o.fill();
    o.fillStyle = 'rgba(220,235,245,0.7)';
    o.beginPath(); o.ellipse(pxc - 1, pyc - 1, w / 2 - 2, h / 2 - 1, 0, 0, Math.PI * 2); o.fill();
    o.strokeStyle = 'rgba(230,242,250,0.8)';
    o.lineWidth = 1;
    o.beginPath(); o.ellipse(pxc, pyc, w / 2 + 2, h / 2 + 1, 0, 0, Math.PI * 2); o.stroke();
  }
}

// Rain ripples on the deck floor, drawn in the deck layer (after the tiles,
// so they stay visible) and constrained inside the deck diamond: top
// (256,20), left/right (94/418,101), bottom (256,182). Half-width at height
// y is (y-20)*2 above the middle, (182-y)*2 below it; the 10px inset keeps
// the widest ellipse (rx 7) fully on the deck, with its 1.5px height inside
// the diamond's vertical span too.
function drawRainRipples(o) {
  o.strokeStyle = 'rgba(200,225,245,0.5)';
  o.lineWidth = 1;
  for (let k = 0; k < 8; k++) {
    const y = 36 + rnd() * 130; // 36..166
    const halfW = y <= 101 ? (y - 20) * 2 : (182 - y) * 2;
    const x = 256 + (rnd() * 2 - 1) * Math.max(0, halfW - 10);
    o.beginPath();
    o.ellipse(x, y, 4 + rnd() * 3, 1.5, 0, 0, Math.PI * 2);
    o.stroke();
  }
}

// ---- parapet on the two back edges + string lights ----
function drawParapet(o, style) {
  const lightsOn = style.snow || style.weatherLabel === 'GOLDEN';
  function parapetEdge(ax, ay, bx, by) {
    o.fillStyle = '#7a6a5a';
    o.beginPath();
    o.moveTo(ax, ay - 7); o.lineTo(bx, by - 7); o.lineTo(bx, by); o.lineTo(ax, ay);
    o.closePath(); o.fill();
    o.fillStyle = '#a8a8a0';
    o.beginPath();
    o.moveTo(ax, ay - 7); o.lineTo(bx, by - 7); o.lineTo(bx, by - 5); o.lineTo(ax, ay - 5);
    o.closePath(); o.fill();
    if (style.snow) {
      o.fillStyle = SNOW;
      o.beginPath();
      o.moveTo(ax, ay - 8); o.lineTo(bx, by - 8); o.lineTo(bx, by - 7); o.lineTo(ax, ay - 7);
      o.closePath(); o.fill();
    }
    o.strokeStyle = 'rgba(60,45,35,0.5)';
    o.lineWidth = 1;
    o.beginPath(); o.moveTo(ax, ay - 1); o.lineTo(bx, by - 1); o.stroke();
  }
  parapetEdge(256, 20, 94, 101);
  parapetEdge(256, 20, 418, 101);
  function post(x, y) {
    px(o, x - 1, y - 8, 2, 5, PAL.post);
    px(o, x - 2, y - 9, 4, 2, shade(PAL.post, 20));
    if (style.snow) px(o, x - 1, y - 10, 2, 1, SNOW);
    return [x, y - 8];
  }
  const topsA = [post(256, 20), ...[[224, 36], [191, 52], [159, 69], [126, 85]].map(([x, y]) => post(x, y))];
  const topsB = [post(256, 20), ...[[288, 36], [321, 52], [353, 69], [386, 85]].map(([x, y]) => post(x, y))];
  function stringLights(tops) {
    for (let k = 0; k < tops.length - 1; k++) {
      const [x0, y0] = tops[k], [x1, y1] = tops[k + 1];
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + 6;
      o.strokeStyle = PAL.wire;
      o.lineWidth = 1;
      o.beginPath();
      for (let t = 0; t <= 1.001; t += 0.1) {
        const qx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1;
        const qy = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1;
        if (t === 0) o.moveTo(qx, qy); else o.lineTo(qx, qy);
      }
      o.stroke();
      for (const t of [0.25, 0.42, 0.6, 0.78]) {
        const qx = Math.round((1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1);
        const qy = Math.round((1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1);
        if (lightsOn) {
          o.fillStyle = PAL.bulbGlow;
          o.fillRect(qx - 5, qy - 5, 12, 12);
          o.fillStyle = 'rgba(255,220,150,0.85)';
          o.fillRect(qx - 3, qy - 3, 8, 8);
        }
        px(o, qx - 2, qy - 1, 3, 3, lightsOn ? PAL.bulb : '#8a7a5a');
      }
    }
  }
  stringLights(topsA);
  stringLights(topsB);
}

// ---- plants, one per plot, drawn at the crop's current growth stage ----
function leafCluster(o, cx, cy, r, palette, count) {
  for (let k = 0; k < (count || 16); k++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * r;
    const x = Math.round(cx + Math.cos(a) * d);
    const y = Math.round(cy + Math.sin(a) * d * 0.6 - r * 0.35);
    const s = rnd() > 0.6 ? 3 : 2;
    px(o, x, y, s, s, pick(palette));
  }
  for (let k = 0; k < 4; k++) {
    px(o, Math.round(cx - r * 0.5 + rnd() * r * 0.5), Math.round(cy - r * 0.6 + rnd() * r * 0.4), 2, 2, '#9ab86a');
  }
}

function fruit(o, x, y, col, hi) {
  px(o, x, y, 2, 2, col);
  px(o, x, y, 1, 1, hi);
}

function drawCrop(o, cropId, stage, pcx, pcy, style, cloche) {
  const def = CROPS[cropId];
  if (!def) return;
  if (stage === 0) {
    // Seed: a few dark dots pressed into the soil.
    px(o, pcx - 2, pcy, 2, 2, '#2e2118');
    px(o, pcx + 1, pcy + 1, 2, 2, '#2e2118');
    px(o, pcx, pcy - 2, 1, 1, '#4a3626');
    return;
  }
  if (stage === 1) {
    // Sprout: taller, brighter — two upright leaves + a stem, clearly alive.
    px(o, pcx - 1, pcy - 7, 2, 7, '#5a7d4a');
    px(o, pcx - 4, pcy - 8, 4, 3, def.leaf[3] || def.leaf[1]);
    px(o, pcx + 1, pcy - 8, 4, 3, def.leaf[2]);
    px(o, pcx - 3, pcy - 5, 3, 2, def.leaf[3] || def.leaf[2]);
    px(o, pcx + 1, pcy - 5, 3, 2, def.leaf[1]);
    px(o, pcx, pcy - 2, 2, 3, '#5a7d4a');
    return;
  }
  if (cropId === 'tomato' || cropId === 'sunflower') {
    if (stage === 2) {
      leafCluster(o, pcx, pcy - 4, 11, def.leaf, 26);
      if (cropId === 'sunflower') {
        // small sunflower head: four yellow petals around a brown centre
        px(o, pcx - 1, pcy - 18, 2, 2, '#f2d06a');
        px(o, pcx - 1, pcy - 12, 2, 2, '#f2d06a');
        px(o, pcx - 4, pcy - 15, 2, 2, '#f2d06a');
        px(o, pcx + 2, pcy - 15, 2, 2, '#f2d06a');
        px(o, pcx - 1, pcy - 15, 2, 2, '#8a5a2a');
      }
    } else {
      if (cropId === 'tomato') {
        px(o, pcx - 1, pcy - 16, 2, 16, PAL.post);
        px(o, pcx - 4, pcy - 14, 8, 2, PAL.post);
        leafCluster(o, pcx, pcy - 8, 13, def.leaf, 30);
      } else {
        // tall sunflower: stem, leaves, then a big petalled head
        px(o, pcx - 1, pcy - 18, 2, 18, '#5a7d4a');
        leafCluster(o, pcx, pcy - 2, 11, def.leaf, 24);
        const hx = pcx, hy = pcy - 22;
        for (const [dx, dy] of [[0, -6], [0, 6], [-6, 0], [6, 0], [-4, -4], [4, -4], [-4, 4], [4, 4]]) {
          px(o, hx + dx - 1, hy + dy - 1, 3, 3, '#f2d06a');
        }
        px(o, hx - 2, hy - 2, 5, 5, '#8a5a2a');
        px(o, hx - 1, hy - 1, 2, 2, '#f7e3a1');
      }
      fruit(o, pcx - 6, pcy - 6, def.fruit, def.fruitHi);
      fruit(o, pcx + 3, pcy - 2, def.fruit, def.fruitHi);
      fruit(o, pcx - 2, pcy + 4, def.fruit, def.fruitHi);
      // ripe sparkle
      px(o, pcx + 6, pcy - 12, 2, 2, '#ffffff');
      px(o, pcx - 8, pcy - 10, 1, 1, '#ffffff');
    }
    return;
  }
  if (cropId === 'pumpkin') {
    if (stage === 2) {
      leafCluster(o, pcx, pcy, 12, def.leaf, 26);
      // small green pumpkin starting to turn orange
      px(o, pcx - 3, pcy - 2, 6, 4, '#c98a3a');
      px(o, pcx - 1, pcy - 4, 2, 3, '#5a7d4a');
    } else {
      // ripe pumpkin: ridged orange body, pale highlight, green stem
      leafCluster(o, pcx, pcy, 13, def.leaf, 28);
      px(o, pcx - 7, pcy - 1, 14, 8, '#a34d1e');
      px(o, pcx - 6, pcy, 12, 6, '#d97a2a');
      px(o, pcx - 3, pcy, 4, 2, '#f2a85a');
      px(o, pcx - 2, pcy, 1, 6, '#b85c1e');
      px(o, pcx + 2, pcy, 1, 6, '#b85c1e');
      px(o, pcx - 1, pcy - 4, 2, 4, '#5a7d4a');
      px(o, pcx + 8, pcy - 8, 2, 2, '#ffffff');
    }
    return;
  }
  // strawberry, frost kale, frost herb, marigold: leafy clusters
  const radius = stage === 2 ? 11 : 15;
  leafCluster(o, pcx, pcy, radius, def.leaf, stage === 2 ? 26 : 36);
  if (stage === 2) {
    if (cropId === 'flower') {
      px(o, pcx - 6, pcy - 4, 3, 3, '#f2d06a');
      px(o, pcx + 4, pcy - 3, 3, 3, '#e89ab0');
    }
    if (cropId === 'frostKale' || cropId === 'frostHerb') {
      for (let s = 0; s < 3; s++) px(o, Math.round(pcx - 6 + rnd() * 12), Math.round(pcy - 8 + rnd() * 6), 2, 2, '#ffffff');
    }
    return;
  }
  // ripe
  if (cropId === 'strawberry') {
    fruit(o, pcx - 4, pcy + 2, def.fruit, def.fruitHi);
    fruit(o, pcx + 4, pcy, def.fruit, def.fruitHi);
    fruit(o, pcx, pcy + 4, def.fruit, def.fruitHi);
  } else if (cropId === 'flower') {
    px(o, pcx - 6, pcy - 4, 3, 3, '#f2d06a');
    px(o, pcx - 5, pcy - 5, 1, 1, '#f7e3a1');
    px(o, pcx + 4, pcy - 3, 3, 3, '#e89ab0');
    px(o, pcx + 5, pcy - 4, 1, 1, '#f2b8c8');
    px(o, pcx, pcy + 3, 3, 3, '#e88a5a');
  } else if (cropId === 'frostKale' || cropId === 'frostHerb') {
    for (let s = 0; s < 4; s++) px(o, Math.round(pcx - 6 + rnd() * 12), Math.round(pcy - 8 + rnd() * 6), 2, 2, '#ffffff');
    px(o, pcx + 5, pcy - 6, 2, 2, '#ffffff');
  }
  px(o, pcx + 6, pcy - 10, 2, 2, '#ffffff');
  px(o, pcx - 8, pcy - 8, 1, 1, '#ffffff');
  if (cloche) {
    // glass cloche dome over the sheltered plant
    o.fillStyle = 'rgba(200,220,240,0.35)';
    o.beginPath(); o.arc(pcx, pcy + 2, 10, Math.PI, 0); o.closePath(); o.fill();
    o.strokeStyle = '#e8f2fa';
    o.lineWidth = 1;
    o.beginPath(); o.arc(pcx, pcy + 2, 10, Math.PI, 0); o.stroke();
    px(o, pcx - 10, pcy + 2, 20, 2, '#8a94b8');
    px(o, pcx - 4, pcy - 6, 2, 2, '#ffffff');
  }
}

function drawBed(o, bed, style) {
  const [tx, ty] = tileTop(bed.i0, bed.j0);
  const [bx, by] = tileTop(bed.i0 + bed.w, bed.j0 + bed.h);
  const [lx, ly] = tileTop(bed.i0, bed.j0 + bed.h);
  const [rx, ry] = tileTop(bed.i0 + bed.w, bed.j0);
  const H = 12;
  o.fillStyle = SHADOW;
  o.beginPath();
  o.moveTo(lx + 6, ly + 4); o.lineTo(bx + 6, by + 4);
  o.lineTo(rx + 6, ry + 4); o.lineTo(tx + 6, ty + 4);
  o.closePath(); o.fill();
  o.fillStyle = PAL.bedWoodL;
  o.beginPath(); o.moveTo(lx, ly); o.lineTo(bx, by); o.lineTo(bx, by + H); o.lineTo(lx, ly + H); o.closePath(); o.fill();
  o.fillStyle = PAL.bedWoodR;
  o.beginPath(); o.moveTo(rx, ry); o.lineTo(bx, by); o.lineTo(bx, by + H); o.lineTo(rx, ry + H); o.closePath(); o.fill();
  o.strokeStyle = 'rgba(50,30,15,0.5)';
  o.lineWidth = 1;
  o.beginPath(); o.moveTo(lx, ly + 5); o.lineTo(bx, by + 5); o.stroke();
  o.beginPath(); o.moveTo(rx, ry + 5); o.lineTo(bx, by + 5); o.stroke();
  // soil (inset diamond): wet soil is dark, dry soil pale and cracked
  const anyWet = bed.plots.some((p) => p.crop && p.wet);
  const cx = tx, cy = Math.round((ty + by) / 2);
  o.save();
  o.beginPath();
  o.moveTo(tx, ty + 5); o.lineTo(lx + 8, ly);
  o.lineTo(bx, by - 5); o.lineTo(rx - 8, ry);
  o.closePath();
  o.clip();
  o.fillStyle = anyWet ? PAL.soilWet : PAL.soilDry;
  o.fillRect(lx, ty, rx - lx, by - ty);
  for (let s = 0; s < 22; s++) {
    px(o, lx + 3 + rnd() * (rx - lx - 6), ty + 3 + rnd() * (by - ty - 6), 2, 2,
      anyWet ? pick(['#2e2118', '#4a3626', '#241a12']) : pick(['#6b4a34', '#4a3626', '#7a5a40']));
  }
  if (anyWet) {
    o.fillStyle = 'rgba(160,190,210,0.25)';
    o.fillRect(cx - 14, cy - 4, 28, 3);
  }
  if (style.snow) {
    for (let s = 0; s < 8; s++) px(o, lx + 4 + rnd() * (rx - lx - 8), ty + 4 + rnd() * (by - ty - 8), 2, 2, SNOW);
  }
  o.restore();
  // snow on the wooden rim
  if (style.snow) {
    o.strokeStyle = SNOW;
    o.lineWidth = 2;
    o.beginPath(); o.moveTo(lx, ly - 1); o.lineTo(bx, by - 1); o.stroke();
    o.beginPath(); o.moveTo(rx, ry - 1); o.lineTo(bx, by - 1); o.stroke();
    for (let s = 0; s < 3; s++) {
      const t = rnd();
      const ex = s < 2 ? lx + (bx - lx) * t : rx + (bx - rx) * t;
      const ey = s < 2 ? ly + (by - ly) * t : ry + (by - ry) * t;
      o.globalAlpha = 0.8 + rnd() * 0.2;
      o.fillStyle = pick([SNOW, '#ffffff']);
      o.fillRect(Math.round(ex - 2), Math.round(ey - 3), 3 + Math.floor(rnd() * 3), 2 + Math.floor(rnd() * 2));
    }
    o.globalAlpha = 1;
  }
  // the three plots, spread across the soil diamond
  const slots = [[-12, -5], [10, -6], [0, 5]];
  bed.plots.forEach((plot, idx) => {
    if (!plot.crop) return;
    const [dx, dy] = slots[idx];
    drawCrop(o, plot.crop, stageOf(plot), cx + dx, cy + dy, style, plot.cloche);
  });
}

// ---- the chibi gardener, standing on the tile right of the chosen bed ----
function drawGardener(o, gameState, style) {
  const bed = gameState.beds.find((b) => b.id === gameState.gardenerBedId) || gameState.beds[3];
  const [gtx, gty] = tileTop(bed.i0 + bed.w, bed.j0);
  const FX = gtx;
  const FY = gty + 16;
  const scale = gardenerScale(gameState);
  if (scale > 1.2) {
    // Soft dark halo behind the gardener (back beds only): it separates him
    // from the pale sky, the tall plants and the gold selection diamond
    // crossing behind him. Same shadow colour as the rest of the scene.
    const halo = o.createRadialGradient(FX, FY - 14, 2, FX, FY - 14, 26);
    halo.addColorStop(0, 'rgba(20,14,40,0.18)');
    halo.addColorStop(1, 'rgba(20,14,40,0)');
    o.fillStyle = halo;
    o.beginPath(); o.arc(FX, FY - 14, 26, 0, Math.PI * 2); o.fill();
  }
  o.save();
  o.translate(FX, FY);
  o.scale(scale, scale);
  o.translate(-FX, -FY);
  o.fillStyle = SHADOW;
  o.beginPath(); o.ellipse(FX, FY + 1, 12, 3, 0, 0, Math.PI * 2); o.fill();
  px(o, FX - 6, FY - 4, 6, 4, PAL.boot);
  px(o, FX + 1, FY - 4, 6, 4, PAL.boot);
  px(o, FX - 6, FY - 1, 6, 1, '#3f3125');
  px(o, FX + 1, FY - 1, 6, 1, '#3f3125');
  px(o, FX - 5, FY - 10, 5, 7, PAL.pants);
  px(o, FX + 1, FY - 10, 5, 7, PAL.pants);
  px(o, FX - 7, FY - 20, 15, 11, PAL.shirt);
  px(o, FX + 4, FY - 20, 3, 11, PAL.shirtShade);
  px(o, FX - 4, FY - 19, 8, 10, PAL.apron);
  px(o, FX - 4, FY - 19, 2, 10, PAL.apronShade);
  px(o, FX + 2, FY - 19, 1, 10, PAL.apronShade);
  // left arm hanging down
  px(o, FX + 8, FY - 19, 3, 8, PAL.shirt);
  px(o, FX + 8, FY - 11, 3, 3, PAL.skin);
  // right arm raised to hold the can up over the bed (pouring pose)
  px(o, FX - 9, FY - 23, 3, 4, PAL.shirt);
  px(o, FX - 13, FY - 26, 4, 3, PAL.shirt);
  px(o, FX - 16, FY - 26, 3, 3, PAL.skin);
  // head
  px(o, FX - 6, FY - 30, 13, 10, PAL.skin);
  px(o, FX + 4, FY - 30, 2, 10, PAL.skinShade);
  px(o, FX - 3, FY - 27, 1, 2, '#3a2a1e');
  px(o, FX + 2, FY - 27, 1, 2, '#3a2a1e');
  px(o, FX - 1, FY - 23, 3, 1, '#7a4a30');
  // straw hat: brim + dome + band
  px(o, FX - 9, FY - 31, 19, 2, PAL.hat);
  px(o, FX - 5, FY - 36, 11, 5, PAL.hat);
  px(o, FX + 4, FY - 36, 2, 5, PAL.hatShade);
  px(o, FX - 5, FY - 32, 11, 2, PAL.hatBand);
  // winter scarf (red with cream stripe + tail)
  if (style.gardenerScarf) {
    px(o, FX - 7, FY - 21, 15, 3, PAL.scarf);
    px(o, FX - 7, FY - 20, 15, 1, PAL.scarfHi);
    px(o, FX + 5, FY - 18, 4, 8, PAL.scarf);
    px(o, FX + 5, FY - 11, 4, 2, PAL.scarfHi);
  }
  // Tool-aware hands (v6.5): the gardener holds the tool that matches his
  // action — shears when harvesting, the can when watering. Before v6.5 he
  // always held the can, so the Autumn harvest shot showed him watering a
  // pumpkin he was meant to be cutting.
  if (gameState.gardenerAction === 'harvest') {
    // shears in the raised hand, blades short and open toward the bed
    // (long bright blades read as a white stick across the bed — v6.5 fix 2)
    o.strokeStyle = '#b0b0a8';
    o.lineWidth = 2;
    o.beginPath(); o.moveTo(FX - 19, FY - 25); o.lineTo(FX - 28, FY - 30); o.stroke();
    o.beginPath(); o.moveTo(FX - 19, FY - 25); o.lineTo(FX - 28, FY - 19); o.stroke();
    o.strokeStyle = '#5a6a72';
    o.lineWidth = 1;
    o.beginPath(); o.moveTo(FX - 19, FY - 23); o.lineTo(FX - 27, FY - 18); o.stroke();
    // red finger loops gripped by the raised hand — the clearest shears tell
    px(o, FX - 18, FY - 30, 5, 5, '#c25a34');
    px(o, FX - 17, FY - 29, 2, 2, '#5a2a1a');
    px(o, FX - 18, FY - 24, 5, 5, '#c25a34');
    px(o, FX - 17, FY - 23, 2, 2, '#5a2a1a');
    // gold pivot
    px(o, FX - 20, FY - 26, 3, 3, '#f2c94a');
    px(o, FX - 19, FY - 25, 1, 1, '#8a6a1f');
    // snip glints at the lower blade tip
    px(o, FX - 30, FY - 21, 2, 2, '#ffffff');
    px(o, FX - 26, FY - 16, 2, 2, '#ffffff');
    // a harvested pumpkin carried in the hanging left hand
    px(o, FX + 5, FY - 13, 9, 6, '#d97a2a');
    px(o, FX + 6, FY - 12, 7, 4, '#f2a85a');
    px(o, FX + 8, FY - 12, 1, 5, '#b85c1e');
    px(o, FX + 11, FY - 12, 1, 5, '#b85c1e');
    px(o, FX + 8, FY - 15, 2, 3, '#5a7d4a');
  } else {
    // watering can held up over the bed — big, bright teal, rose head pointing
    // down at the plants (raised 8px so the pour has room to arc)
    px(o, FX - 30, FY - 31, 13, 9, PAL.can);
    px(o, FX - 30, FY - 31, 13, 3, PAL.canLight);
    px(o, FX - 30, FY - 24, 13, 2, PAL.canDark);
    px(o, FX - 29, FY - 30, 3, 2, '#b8e8f8');
    px(o, FX - 32, FY - 30, 2, 5, PAL.canDark);
    px(o, FX - 34, FY - 29, 2, 3, PAL.can);
    px(o, FX - 36, FY - 28, 2, 2, PAL.canLight);
    // spout pointing down toward the bed, with a rose head
    px(o, FX - 33, FY - 27, 3, 2, PAL.can);
    px(o, FX - 35, FY - 25, 3, 2, PAL.canDark);
    px(o, FX - 36, FY - 23, 3, 2, PAL.canLight);
  }
  o.restore();
}

function drawProps(o, style) {
  // rain barrel at (0,1), snow-covered lid in winter
  const [bcx, bcy] = tileTop(0, 1);
  px(o, bcx - 7, bcy + 1, 14, 16, PAL.barrel);
  px(o, bcx - 7, bcy + 1, 3, 16, shade(PAL.barrel, 18));
  px(o, bcx + 4, bcy + 1, 3, 16, shade(PAL.barrel, -18));
  px(o, bcx - 7, bcy + 5, 14, 2, PAL.barrelBand);
  px(o, bcx - 7, bcy + 13, 14, 2, PAL.barrelBand);
  if (style.snow) {
    o.fillStyle = SNOW;
    o.beginPath(); o.ellipse(bcx, bcy + 1, 7, 3, 0, 0, Math.PI * 2); o.fill();
    o.fillStyle = '#ffffff';
    o.beginPath(); o.ellipse(bcx, bcy + 1, 5, 2, 0, 0, Math.PI * 2); o.fill();
  } else {
    o.fillStyle = '#3a5a72';
    o.beginPath(); o.ellipse(bcx, bcy + 1, 6, 2, 0, 0, Math.PI * 2); o.fill();
    o.fillStyle = '#7fb8d9';
    o.beginPath(); o.ellipse(bcx, bcy + 1, 4, 1, 0, 0, Math.PI * 2); o.fill();
  }
  // AC outdoor unit at (1,0)
  const [acx, acy] = tileTop(1, 0);
  o.fillStyle = PAL.acBody;
  o.beginPath();
  o.moveTo(acx, acy - 4); o.lineTo(acx + 10, acy + 1); o.lineTo(acx, acy + 6); o.lineTo(acx - 10, acy + 1);
  o.closePath(); o.fill();
  o.fillStyle = shade(PAL.acBody, -14);
  o.beginPath(); o.moveTo(acx - 10, acy + 1); o.lineTo(acx, acy + 6); o.lineTo(acx, acy + 14); o.lineTo(acx - 10, acy + 9); o.closePath(); o.fill();
  o.fillStyle = PAL.acDark;
  o.beginPath(); o.moveTo(acx + 10, acy + 1); o.lineTo(acx, acy + 6); o.lineTo(acx, acy + 14); o.lineTo(acx + 10, acy + 9); o.closePath(); o.fill();
  if (style.snow) {
    o.globalAlpha = 0.9;
    o.fillStyle = SNOW;
    o.beginPath();
    o.moveTo(acx, acy - 4); o.lineTo(acx + 10, acy + 1); o.lineTo(acx, acy + 6); o.lineTo(acx - 10, acy + 1);
    o.closePath(); o.fill();
    o.globalAlpha = 1;
  }
  o.fillStyle = '#4a4a42';
  o.beginPath(); o.arc(acx + 5, acy + 10, 4, 0, Math.PI * 2); o.fill();
  o.strokeStyle = '#c9c9c0';
  o.lineWidth = 1;
  o.beginPath(); o.moveTo(acx + 5, acy + 10); o.lineTo(acx + 8, acy + 8); o.stroke();
  o.beginPath(); o.moveTo(acx + 5, acy + 10); o.lineTo(acx + 2, acy + 12); o.stroke();
  o.strokeStyle = 'rgba(70,70,62,0.7)';
  o.beginPath(); o.moveTo(acx - 7, acy + 5); o.lineTo(acx - 3, acy + 7); o.stroke();
  o.beginPath(); o.moveTo(acx - 7, acy + 8); o.lineTo(acx - 3, acy + 10); o.stroke();
  // tiny brick chimney on tile (2,0)
  o.fillStyle = '#8a4a3a';
  o.fillRect(294, 35, 12, 14);
  o.fillStyle = '#6a3a30';
  o.fillRect(304, 35, 2, 14);
  o.fillStyle = '#5a3630';
  o.fillRect(294, 40, 12, 1);
  o.fillRect(294, 45, 12, 1);
  o.fillStyle = '#a8a8a0';
  o.fillRect(293, 32, 14, 3);
  if (style.snow) {
    o.fillStyle = SNOW;
    o.fillRect(293, 31, 14, 1);
  }
  o.fillStyle = '#2a2a2e';
  o.fillRect(297, 32, 6, 2);
  // potting table at (7,4)
  const [pcx, pcy] = tileTop(7, 4);
  px(o, pcx - 9, pcy + 6, 2, 10, PAL.bedWoodR);
  px(o, pcx + 7, pcy + 6, 2, 10, PAL.bedWoodR);
  o.fillStyle = PAL.bedWoodL;
  o.beginPath();
  o.moveTo(pcx, pcy - 2); o.lineTo(pcx + 12, pcy + 4); o.lineTo(pcx, pcy + 10); o.lineTo(pcx - 12, pcy + 4);
  o.closePath(); o.fill();
  o.fillStyle = shade(PAL.bedWoodL, 16);
  o.beginPath();
  o.moveTo(pcx, pcy - 2); o.lineTo(pcx + 12, pcy + 4); o.lineTo(pcx, pcy + 6); o.lineTo(pcx - 12, pcy + 4);
  o.closePath(); o.fill();
  px(o, pcx - 7, pcy - 3, 5, 4, '#a34d30');
  px(o, pcx - 6, pcy - 5, 3, 2, '#6b8f5a');
  px(o, pcx + 3, pcy - 3, 5, 4, '#a34d30');
  px(o, pcx + 4, pcy - 6, 3, 3, '#7ba05b');
  // small terracotta pots + a dim lantern on empty corner tiles
  const [p1x, p1y] = tileTop(7, 0);
  px(o, p1x - 3, p1y + 4, 6, 5, '#a34d30');
  px(o, p1x - 4, p1y + 3, 8, 2, '#b85c3e');
  px(o, p1x - 2, p1y + 1, 2, 2, '#6b8f5a');
  px(o, p1x + 1, p1y + 2, 2, 2, '#7ba05b');
  const [l1x, l1y] = tileTop(0, 7);
  if (style.snow || style.weatherLabel === 'GOLDEN') {
    o.fillStyle = 'rgba(255,200,120,0.40)';
    o.fillRect(l1x - 6, l1y - 2, 14, 14);
  }
  px(o, l1x - 3, l1y + 1, 6, 8, '#3a2f45');
  px(o, l1x - 2, l1y + 3, 4, 4, PAL.bulb);
  px(o, l1x - 4, l1y, 8, 2, '#2e2538');
  const [p2x, p2y] = tileTop(8, 2);
  px(o, p2x - 3, p2y + 4, 6, 5, '#a34d30');
  px(o, p2x - 4, p2y + 3, 8, 2, '#b85c3e');
  px(o, p2x - 2, p2y + 1, 2, 2, '#6b8f5a');
}

// ---- the whole world, back to front ----
export function drawWorld(o, gameState) {
  const style = SEASON_STYLE[gameState.season] || SEASON_STYLE.Spring;
  // Live weather drives the precipitation: the HUD and the sky must agree in
  // every season (a RAIN roll in Summer used to show no rain at all).
  const raining = gameState.weather === 'Rain';
  drawSky(o, style, raining);
  drawCity(o, style);
  drawNeighborPeaks(o, style);
  drawWeather(o, style, gameState.weather);
  // soft float shadow under the island
  const fs = o.createRadialGradient(256, 235, 4, 256, 235, 120);
  fs.addColorStop(0, 'rgba(20,14,40,0.32)');
  fs.addColorStop(1, 'rgba(20,14,40,0)');
  o.save();
  o.translate(256, 235);
  o.scale(1, 0.12);
  o.translate(-256, -235);
  o.fillStyle = fs;
  o.beginPath(); o.arc(256, 235, 120, 0, Math.PI * 2); o.fill();
  o.restore();
  drawSlab(o, style);
  drawDeck(o, style, raining);
  drawParapet(o, style);
  drawProps(o, style);
  // beds in depth order, then the gardener LAST: he stands on the near side
  // of his bed, so no bed may ever cover him. (v6.3 drew front bed D after
  // the gardener, which buried him waist-deep whenever he worked bed D —
  // worst in the Autumn harvest shot. His sprite never overlaps a bed he
  // is not working: back-bed gardeners sit above the front beds' top edge.)
  for (const bed of gameState.beds) drawBed(o, bed, style);
  drawGardener(o, gameState, style);
  // water pour last, so it is never hidden under the front bed
  if (gameState.gardenerAction === 'water') drawWaterPour(o, gameState);
  // warm motes drifting near the lights
  for (let k = 0; k < 8; k++) {
    const x = 150 + rnd() * 240;
    const y = 25 + rnd() * 65;
    o.globalAlpha = 0.4 + rnd() * 0.4;
    o.fillStyle = style.motes;
    const s = rnd() > 0.5 ? 2 : 1;
    o.fillRect(Math.round(x), Math.round(y), s, s);
  }
  o.globalAlpha = 1;
  // cool vignette
  const vig = o.createRadialGradient(256, 144, 150, 256, 144, 330);
  vig.addColorStop(0, 'rgba(30,20,60,0)');
  vig.addColorStop(1, style.vignette);
  o.fillStyle = vig;
  o.fillRect(0, 0, 512, 288);
}

// Bed top-diamond corners in main (1024x576) coordinates, for the selection outline.
export function bedDiamondMain(bed) {
  const [tx, ty] = tileTop(bed.i0, bed.j0);
  const [bx, by] = tileTop(bed.i0 + bed.w, bed.j0 + bed.h);
  const [lx, ly] = tileTop(bed.i0, bed.j0 + bed.h);
  const [rx, ry] = tileTop(bed.i0 + bed.w, bed.j0);
  return {
    top: [tx * 2, ty * 2],
    bottom: [bx * 2, by * 2],
    left: [lx * 2, ly * 2],
    right: [rx * 2, ry * 2],
  };
}

// Gardener feet in main coordinates, for floating text placement.
export function gardenerFeetMain(gameState) {
  const bed = gameState.beds.find((b) => b.id === gameState.gardenerBedId) || gameState.beds[3];
  const [gtx, gty] = tileTop(bed.i0 + bed.w, bed.j0);
  return [gtx * 2, (gty + 16) * 2];
}
