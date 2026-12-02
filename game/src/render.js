// Kebun Atap — the full-resolution overlay: the 512x288 world is upscaled 2x,
// pixel-crisp, then the HUD, the selection outline, the tooltip and the floating
// harvest text are drawn at 1024x576 so every label stays razor sharp.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, TOOLS, SEASONS, SEASON_STYLE } from './config.js';
import { setSeed } from './random.js';
import { drawWorld, bedDiamondMain, gardenerFeetMain } from './world.js';
import { seasonOf, bedById, cropLabel, growthPercent, stageOf } from './state.js';

const INK = '#2b1d17';
const CREAM = '#e8dcc0';
const CREAM_HI = '#f7ecd0';
const GOLD = '#ffd94a';

const off = document.createElement('canvas');
off.width = WORLD_W;
off.height = WORLD_H;
const octx = off.getContext('2d');

let frameCount = 0;

export function renderFrame(mainCtx, gameState) {
  frameCount += 1;
  // The seeded RNG resets every frame: the world never flickers.
  setSeed(20261205 + gameState.totalDays * 7919);
  drawWorld(octx, gameState);
  mainCtx.imageSmoothingEnabled = false;
  mainCtx.drawImage(off, 0, 0, VIEW_W, VIEW_H);
  drawSelection(mainCtx, gameState);
  drawTooltip(mainCtx, gameState);
  drawHud(mainCtx, gameState);
  drawFloaters(mainCtx, gameState);
  drawMessage(mainCtx, gameState);
}

function mpx(ctx, x, y, w, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function notchPath(ctx, x, y, w, h, cut) {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
}

function rpgPanel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(20,14,40,0.35)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetX = 3;
  ctx.shadowOffsetY = 4;
  notchPath(ctx, x, y, w, h, 8);
  ctx.fillStyle = '#6e4a28';
  ctx.fill();
  ctx.restore();
  notchPath(ctx, x, y, w, h, 8);
  ctx.fillStyle = '#6e4a28';
  ctx.fill();
  notchPath(ctx, x + 5, y + 5, w - 10, h - 10, 6);
  ctx.fillStyle = '#a8763e';
  ctx.fill();
  ctx.strokeStyle = '#d9b96a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 6); ctx.lineTo(x + w - 8, y + 6);
  ctx.moveTo(x + 6, y + 8); ctx.lineTo(x + 6, y + h - 8);
  ctx.stroke();
  ctx.strokeStyle = '#4a2f18';
  ctx.beginPath();
  ctx.moveTo(x + 8, y + h - 6); ctx.lineTo(x + w - 8, y + h - 6);
  ctx.moveTo(x + w - 6, y + 8); ctx.lineTo(x + w - 6, y + h - 8);
  ctx.stroke();
  notchPath(ctx, x + 10, y + 10, w - 20, h - 20, 5);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 1;
  ctx.stroke();
  for (const [pxx, pyy] of [[x + 9, y + 9], [x + w - 9, y + 9], [x + 9, y + h - 9], [x + w - 9, y + h - 9]]) {
    ctx.fillStyle = '#d9b96a';
    ctx.beginPath(); ctx.arc(pxx, pyy, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4a2f18';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(pxx, pyy, 2.5, 0, Math.PI * 2); ctx.stroke();
  }
}

function snowflakeIcon(ctx, cx, cy, r, col, lw) {
  ctx.strokeStyle = col;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
  ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
  ctx.moveTo(cx - r * 0.7, cy - r * 0.7); ctx.lineTo(cx + r * 0.7, cy + r * 0.7);
  ctx.moveTo(cx + r * 0.7, cy - r * 0.7); ctx.lineTo(cx - r * 0.7, cy + r * 0.7);
  ctx.stroke();
}

function sunIcon(ctx, cx, cy, r) {
  ctx.fillStyle = '#f2c94a';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c98a2a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#f2c94a';
  ctx.lineWidth = 2;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r + 2), cy + Math.sin(a) * (r + 2));
    ctx.lineTo(cx + Math.cos(a) * (r + 6), cy + Math.sin(a) * (r + 6));
    ctx.stroke();
  }
}

function rainIcon(ctx, cx, cy) {
  ctx.fillStyle = '#7a8a9a';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a9ad8';
  ctx.lineWidth = 2;
  for (const dx of [-6, 0, 6]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy + 8);
    ctx.lineTo(cx + dx - 2, cy + 14);
    ctx.stroke();
  }
}

function drawSelection(ctx, gameState) {
  const bed = bedById(gameState, gameState.selectedBedId);
  if (!bed) return;
  const d = bedDiamondMain(bed);
  ctx.strokeStyle = 'rgba(255,217,74,0.30)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(d.top[0], d.top[1]); ctx.lineTo(d.right[0], d.right[1]);
  ctx.lineTo(d.bottom[0], d.bottom[1]); ctx.lineTo(d.left[0], d.left[1]);
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(d.top[0], d.top[1]); ctx.lineTo(d.right[0], d.right[1]);
  ctx.lineTo(d.bottom[0], d.bottom[1]); ctx.lineTo(d.left[0], d.left[1]);
  ctx.closePath(); ctx.stroke();
}

function drawTooltip(ctx, gameState) {
  const bed = bedById(gameState, gameState.selectedBedId);
  if (!bed) return;
  const plot = bed.plots.find((p) => p.crop) || bed.plots[0];
  const label = cropLabel(plot);
  const pct = plot.crop ? growthPercent(plot) : 0;
  const d = bedDiamondMain(bed);
  const tw = 170, th = 40;
  // The tooltip lives in the empty sky at the side of the island nearest the
  // bed, never over the gardener or the beds. The gold diamond already marks
  // the bed, so no leader line crosses the garden; a small gold dot marks the
  // bed's top vertex instead.
  // Locked to the left, under the season panel, in every season — the
  // player's eye always finds the crop status in the same place.
  const tx = 24;
  const ty = 140;
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(d.top[0], d.top[1], 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(20,16,28,0.85)';
  ctx.fillRect(tx, ty, tw, th);
  ctx.strokeStyle = '#8a6238';
  ctx.lineWidth = 3;
  ctx.strokeRect(tx + 1.5, ty + 1.5, tw - 3, th - 3);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1;
  ctx.strokeRect(tx + 4.5, ty + 4.5, tw - 9, th - 9);
  ctx.fillStyle = GOLD;
  for (const [pxx, pyy] of [[tx + 4, ty + 4], [tx + tw - 4, ty + 4], [tx + 4, ty + th - 4], [tx + tw - 4, ty + th - 4]]) {
    ctx.beginPath(); ctx.arc(pxx, pyy, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#f7e3c4';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(plot.crop ? `${label} · ${pct}%` : `${bed.label} · Empty`, tx + tw / 2, ty + 13);
  ctx.fillStyle = '#2b1d17';
  ctx.fillRect(tx + 15, ty + 26, 140, 7);
  const grad = ctx.createLinearGradient(tx + 15, 0, tx + 155, 0);
  grad.addColorStop(0, '#5a9a6a');
  grad.addColorStop(1, '#4a9ad8');
  ctx.fillStyle = grad;
  ctx.fillRect(tx + 16, ty + 27, Math.round(138 * pct / 100), 5);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillRect(tx + 16, ty + 27, Math.round(138 * pct / 100), 2);
  ctx.textAlign = 'left';
}

function drawHud(ctx, gameState) {
  const season = seasonOf(gameState);
  const style = SEASON_STYLE[season];
  // Game title, top centre — pill fitted to the text, lifted clear of the posts.
  ctx.font = 'bold 13px monospace';
  const titleText = 'ROOFTOP GARDEN';
  const titleW = Math.ceil(ctx.measureText(titleText).width) + 30;
  const titleX = Math.round(VIEW_W / 2 - titleW / 2);
  const titleY = 7;
  ctx.fillStyle = 'rgba(20,16,28,0.55)';
  ctx.fillRect(titleX, titleY, titleW, 22);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1;
  ctx.strokeRect(titleX + 0.5, titleY + 0.5, titleW - 1, 21);
  ctx.fillStyle = '#f7e3c4';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(titleText, VIEW_W / 2, titleY + 11);
  ctx.textAlign = 'left';

  // Top-left: season calendar panel — badge, season + day, weather, 4 season chips.
  rpgPanel(ctx, 16, 16, 260, 104);
  const badgeColors = { Spring: '#7ba05b', Summer: '#e8a83a', Autumn: '#c25a34', Winter: '#a8c8e8' };
  notchPath(ctx, 30, 30, 44, 44, 6);
  ctx.fillStyle = badgeColors[season];
  ctx.fill();
  ctx.strokeStyle = '#4a5a3a';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (season === 'Winter') snowflakeIcon(ctx, 52, 52, 13, '#ffffff', 2.5);
  else if (season === 'Summer') sunIcon(ctx, 52, 52, 10);
  else if (season === 'Autumn') {
    ctx.fillStyle = '#f2d06a';
    ctx.beginPath(); ctx.arc(52, 52, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c25a34';
    ctx.beginPath(); ctx.arc(52, 55, 5, 0, Math.PI * 2); ctx.fill();
  } else {
    // Spring badge — a sprout: stem + two leaves. v6.3 drew two white dots
    // over a green blob, which read as a face at badge size.
    ctx.fillStyle = '#4a6b3e';
    ctx.fillRect(50, 50, 4, 14);
    ctx.fillStyle = '#e8f2c8';
    ctx.beginPath(); ctx.ellipse(45, 50, 7, 4, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(59, 50, 7, 4, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a8d88a';
    ctx.beginPath(); ctx.ellipse(45, 50, 4, 2, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(59, 50, 4, 2, 0.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = INK;
  ctx.font = 'bold 18px monospace';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`${season.toUpperCase()} · DAY ${gameState.day}`, 86, 50);
  if (gameState.weather === 'Rain') rainIcon(ctx, 92, 68);
  else if (gameState.weather === 'Snow') snowflakeIcon(ctx, 92, 68, 6, '#4a5a8a', 1.5);
  else sunIcon(ctx, 92, 68, 6);
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px monospace';
  ctx.fillText(gameState.weather.toUpperCase(), 106, 73);
  // season chips: the calendar — current season highlighted in gold
  const chipW = 52, chipH = 18, chipY = 92, chipX0 = 30;
  SEASONS.forEach((name, idx) => {
    const cx = chipX0 + idx * (chipW + 6);
    const current = name === season;
    ctx.fillStyle = current ? GOLD : '#d8c8a8';
    ctx.fillRect(cx, chipY, chipW, chipH);
    ctx.strokeStyle = current ? INK : '#a8894f';
    ctx.lineWidth = current ? 2 : 1;
    ctx.strokeRect(cx + 0.5, chipY + 0.5, chipW - 1, chipH - 1);
    ctx.fillStyle = INK;
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name.slice(0, 3).toUpperCase(), cx + chipW / 2, chipY + chipH / 2 + 0.5);
    ctx.textAlign = 'left';
  });

  // Top-right: coins, water barrel level, seeds + harvest + best.
  rpgPanel(ctx, 748, 16, 260, 104);
  // Dimensional gold coin, r=10 (dia 20px): warm gold fill, thin dark-gold outer
  // rim, amber inner emboss ring, cream shine arc upper-left. The '$' lives
  // ONLY in the coin (centred with textBaseline='middle'); the number is bare
  // so it can never read doubled. Coin centre y=44, number middle-aligned.
  const coinX = 778, coinY = 44, coinR = 10;
  ctx.fillStyle = '#f2c94a';
  ctx.beginPath(); ctx.arc(coinX, coinY, coinR, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a6a1f';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(coinX, coinY, coinR - 0.5, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#c8921a';
  ctx.beginPath(); ctx.arc(coinX, coinY, coinR - 3, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,250,230,0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(coinX, coinY, coinR - 2, Math.PI * 1.05, Math.PI * 1.45); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('$', coinX, coinY + 0.5);
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(`${gameState.coins}`, 800, coinY);
  ctx.textBaseline = 'alphabetic';
  // water drop icon + glass-tube bar, drop + bar + percent on one centre line (y=72)
  // (lowered 5px from y=67 so the coin row above no longer crowds it)
  ctx.fillStyle = '#4a9ad8';
  ctx.beginPath();
  ctx.moveTo(774, 65);
  ctx.quadraticCurveTo(781, 73, 779, 76);
  ctx.quadraticCurveTo(777, 79, 774, 79);
  ctx.quadraticCurveTo(771, 79, 769, 76);
  ctx.quadraticCurveTo(767, 73, 774, 65);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(771, 71, 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d8e8f2';
  ctx.fillRect(790, 65, 150, 14);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(791, 66, 148, 12);
  ctx.fillStyle = '#4a7ab8';
  ctx.fillRect(792, 67, Math.round(146 * gameState.water / 100), 10);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(792, 68, Math.round(146 * gameState.water / 100), 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(791, 66); ctx.lineTo(939, 66); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`${gameState.water}%`, 946, 77);
  // inventory row: seeds, harvest, best — raised for a balanced bottom padding
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = INK;
  ctx.fillText(`Seeds ${gameState.seeds}  Harvest ${gameState.harvest}  Best ${gameState.best}`, 774, 100);

  drawHotbar(ctx, gameState);
  drawNextDayButton(ctx, gameState);
}

function drawHotbar(ctx, gameState) {
  const slot = 64, gap = 8, x0 = 326, dockY = 490;
  ctx.save();
  ctx.shadowColor = 'rgba(20,14,40,0.35)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetX = 3;
  ctx.shadowOffsetY = 3;
  notchPath(ctx, x0, dockY, 372, 76, 8);
  ctx.fillStyle = '#5a3a20';
  ctx.fill();
  ctx.restore();
  notchPath(ctx, x0, dockY, 372, 76, 8);
  ctx.fillStyle = '#5a3a20';
  ctx.fill();
  ctx.strokeStyle = '#8a6238';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0 + 8, dockY + 2); ctx.lineTo(x0 + 364, dockY + 2);
  ctx.moveTo(x0 + 2, dockY + 8); ctx.lineTo(x0 + 2, dockY + 68);
  ctx.stroke();
  ctx.strokeStyle = '#3a2410';
  ctx.beginPath();
  ctx.moveTo(x0 + 8, dockY + 74); ctx.lineTo(x0 + 364, dockY + 74);
  ctx.moveTo(x0 + 370, dockY + 8); ctx.lineTo(x0 + 370, dockY + 68);
  ctx.stroke();
  // active tool label above its slot
  const activeIndex = TOOLS.findIndex((t) => t.id === gameState.selectedTool);
  const activeLabel = TOOLS[activeIndex].label;
  const labelX = 336 + activeIndex * (slot + gap) + slot / 2 - 55;
  ctx.fillStyle = 'rgba(20,16,28,0.85)';
  ctx.fillRect(labelX, 462, 110, 20);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1;
  ctx.strokeRect(labelX + 0.5, 462.5, 109, 19);
  ctx.fillStyle = '#f7e3c4';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(activeLabel, labelX + 55, 473);
  ctx.textAlign = 'left';
  const icons = [iconCan, iconTrowel, iconShears, iconSeeds, iconCloche];
  for (let i = 0; i < 5; i++) {
    const x = 336 + i * (slot + gap);
    const y = i === activeIndex ? dockY - 6 : dockY + 6;
    if (i === activeIndex) {
      ctx.fillStyle = 'rgba(255,217,74,0.35)';
      ctx.fillRect(x - 4, y - 4, slot + 8, slot + 8);
    }
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(x, y, slot, slot);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, slot - 2, slot - 2);
    ctx.strokeStyle = 'rgba(60,40,20,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + slot - 2); ctx.lineTo(x + 2, y + 2); ctx.lineTo(x + slot - 2, y + 2);
    ctx.stroke();
    if (i === activeIndex) {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 2, y + 2, slot - 4, slot - 4);
    }
    icons[i](ctx, x + 10, y + 10);
    ctx.fillStyle = '#2b1d17';
    ctx.fillRect(x + 3, y + 3, 18, 18);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 3.5, y + 3.5, 17, 17);
    ctx.fillStyle = CREAM_HI;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), x + 12, y + 13);
    ctx.textAlign = 'left';
  }
}

function iconCan(ctx, ix, iy) {
  ctx.strokeStyle = '#1e3a4a';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(ix + 30, iy + 18); ctx.lineTo(ix + 40, iy + 8); ctx.stroke();
  ctx.strokeStyle = '#4a9ad8';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(ix + 30, iy + 18); ctx.lineTo(ix + 40, iy + 8); ctx.stroke();
  mpx(ctx, ix + 38, iy + 4, 7, 5, '#2e6a9a');
  mpx(ctx, ix + 39, iy + 5, 2, 2, '#a8d8f0');
  mpx(ctx, ix + 41, iy + 12, 2, 3, '#a8d8f0');
  mpx(ctx, ix + 43, iy + 16, 2, 3, '#a8d8f0');
  mpx(ctx, ix + 2, iy + 18, 4, 12, '#2e6a9a');
  mpx(ctx, ix + 2, iy + 16, 8, 3, '#2e6a9a');
  mpx(ctx, ix + 6, iy + 16, 24, 18, '#4a9ad8');
  ctx.strokeStyle = '#1e3a4a';
  ctx.lineWidth = 2;
  ctx.strokeRect(ix + 6.5, iy + 16.5, 23, 17);
  mpx(ctx, ix + 6, iy + 16, 24, 4, '#a8d8f0');
  mpx(ctx, ix + 6, iy + 30, 24, 4, '#2e6a9a');
}

function iconTrowel(ctx, ix, iy) {
  ctx.save();
  ctx.translate(ix + 20, iy + 18);
  ctx.rotate(-Math.PI / 4);
  ctx.fillStyle = '#d8d8d0';
  ctx.fillRect(-7, -14, 14, 20);
  ctx.strokeStyle = '#1e3a4a';
  ctx.lineWidth = 2;
  ctx.strokeRect(-7, -14, 14, 20);
  ctx.strokeStyle = '#8a8a80';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 4); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#5a3a20';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(ix + 26, iy + 28); ctx.lineTo(ix + 38, iy + 40); ctx.stroke();
  ctx.strokeStyle = '#c98a4a';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(ix + 26, iy + 28); ctx.lineTo(ix + 38, iy + 40); ctx.stroke();
  mpx(ctx, ix + 36, iy + 38, 5, 5, '#5a3a20');
}

function iconShears(ctx, ix, iy) {
  ctx.save();
  ctx.translate(ix + 22, iy + 22);
  ctx.rotate(0.6);
  ctx.fillStyle = '#d8d8d0';
  ctx.fillRect(-2, -14, 4, 22);
  ctx.strokeStyle = '#1e3a4a';
  ctx.lineWidth = 1;
  ctx.strokeRect(-2, -14, 4, 22);
  ctx.restore();
  ctx.save();
  ctx.translate(ix + 22, iy + 22);
  ctx.rotate(-0.6);
  ctx.fillStyle = '#d8d8d0';
  ctx.fillRect(-2, -14, 4, 22);
  ctx.strokeStyle = '#1e3a4a';
  ctx.lineWidth = 1;
  ctx.strokeRect(-2, -14, 4, 22);
  ctx.restore();
  ctx.fillStyle = '#8a8a80';
  ctx.beginPath(); ctx.arc(ix + 22, iy + 22, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(ix + 22, iy + 22, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c25a34';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(ix + 14, iy + 36, 6, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(ix + 30, iy + 36, 6, 0, Math.PI * 2); ctx.stroke();
}

function iconSeeds(ctx, ix, iy) {
  mpx(ctx, ix + 8, iy + 6, 28, 32, '#f2e8d0');
  ctx.strokeStyle = '#1e3a4a';
  ctx.lineWidth = 2;
  ctx.strokeRect(ix + 8.5, iy + 6.5, 27, 31);
  mpx(ctx, ix + 8, iy + 6, 28, 7, '#7ba05b');
  mpx(ctx, ix + 21, iy + 18, 2, 8, '#5a7d4a');
  mpx(ctx, ix + 16, iy + 16, 5, 3, '#6b8f5a');
  mpx(ctx, ix + 23, iy + 15, 5, 3, '#6b8f5a');
  ctx.fillStyle = '#c25a34';
  ctx.beginPath(); ctx.arc(ix + 26, iy + 30, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ix + 24, iy + 28, 1.5, 0, Math.PI * 2); ctx.fill();
  mpx(ctx, ix + 14, iy + 32, 2, 2, '#5a4636');
  mpx(ctx, ix + 18, iy + 35, 2, 2, '#5a4636');
}

function iconCloche(ctx, ix, iy) {
  ctx.fillStyle = 'rgba(160,200,230,0.6)';
  ctx.beginPath(); ctx.arc(ix + 22, iy + 34, 16, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7fb8d9';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ix + 22, iy + 34, 16, Math.PI, 0); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(ix + 14, iy + 28); ctx.lineTo(ix + 20, iy + 20); ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(ix + 22, iy + 17, 2, 0, Math.PI * 2); ctx.fill();
  mpx(ctx, ix + 21, iy + 28, 2, 6, '#6b8f5a');
  mpx(ctx, ix + 6, iy + 34, 32, 6, '#8a6238');
  ctx.strokeStyle = '#1e3a4a';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(ix + 6.5, iy + 34.5, 31, 5);
}

export function nextDayButtonRect() {
  return { x: 16, y: 528, w: 200, h: 32 };
}

function drawNextDayButton(ctx, gameState) {
  const r = nextDayButtonRect();
  ctx.fillStyle = 'rgba(20,16,28,0.85)';
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
  ctx.fillStyle = '#f7e3c4';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NEXT DAY  (Enter)', r.x + r.w / 2, r.y + r.h / 2 + 1);
  ctx.textAlign = 'left';
  // hint line on a dark pill so it stays readable over the neighbour rooftops
  ctx.fillStyle = 'rgba(20,16,28,0.7)';
  ctx.fillRect(12, 504, 306, 18);
  ctx.fillStyle = 'rgba(247,227,196,0.95)';
  ctx.font = '11px monospace';
  ctx.fillText('1-5 Tools · Click a bed to use it · R Restart', 16, 516);
}

function drawFloaters(ctx, gameState) {
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const floater of gameState.floaters) {
    const alpha = Math.min(1, floater.timer / 30);
    const rise = (90 - floater.timer) * 0.4;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#2b1d17';
    ctx.strokeText(floater.text, floater.x, floater.y - rise);
    ctx.fillStyle = '#ffd94a';
    ctx.fillText(floater.text, floater.x, floater.y - rise);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawMessage(ctx, gameState) {
  if (!gameState.message || gameState.messageTimer <= 0) return;
  ctx.font = 'bold 14px monospace';
  const w = ctx.measureText(gameState.message).width + 28;
  const x = (VIEW_W - w) / 2;
  const y = 132;
  ctx.fillStyle = 'rgba(20,16,28,0.85)';
  ctx.fillRect(x, y, w, 26);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 25);
  ctx.fillStyle = '#f7e3c4';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(gameState.message, VIEW_W / 2, y + 14);
  ctx.textAlign = 'left';
}
