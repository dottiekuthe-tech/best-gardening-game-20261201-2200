// render.js — every pixel of Sunny Plot: sky, beds, plants at each growth stage,
// the watering can in hand, the seed and harvest inventory, and the season calendar.
// Canvas is 1280x800. All art is drawn with the canvas 2D API; no images are loaded.
'use strict';

const CANVAS_W = 1280;
const CANVAS_H = 800;

const LAYOUT = {
  topBarH: 64,
  sideW: 216,
  gardenX: 236,
  bedYs: [96, 290, 484],
  bedH: 176,
  plotW: 244,
  plotGap: 16,
  bottomBarY: 712,
  endDayBtn: { x: 1130, y: 724, w: 128, h: 56 },
  pauseBtn: { x: 1052, y: 724, w: 66, h: 56 },
};

function plotRect(bed, idx) {
  return {
    x: LAYOUT.gardenX + idx * (LAYOUT.plotW + LAYOUT.plotGap),
    y: LAYOUT.bedYs[bed],
    w: LAYOUT.plotW,
    h: LAYOUT.bedH,
  };
}

function bedRect(bed) {
  return { x: LAYOUT.gardenX - 12, y: LAYOUT.bedYs[bed] - 12, w: 4 * LAYOUT.plotW + 3 * LAYOUT.plotGap + 24, h: LAYOUT.bedH + 24 };
}

// --- tiny drawing helpers ---

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, ang, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function text(ctx, str, x, y, size, color, align, bold) {
  ctx.fillStyle = color || '#333';
  ctx.font = (bold ? 'bold ' : '') + size + 'px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function shadow(ctx, x, y, w, h, r) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  roundRect(ctx, x + 3, y + 4, w, h, r);
  ctx.fill();
  ctx.restore();
}

// --- the watering can (drawn in hand, at the cursor, and in the tool panel) ---

function drawWateringCan(ctx, x, y, s, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt || 0);
  ctx.scale(s, s);
  // body
  ctx.fillStyle = '#4aa3c7';
  roundRect(ctx, -22, -14, 44, 34, 10);
  ctx.fill();
  ctx.fillStyle = '#7cc4e0';
  roundRect(ctx, -18, -10, 36, 12, 6);
  ctx.fill();
  // spout
  ctx.strokeStyle = '#4aa3c7';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(20, -4);
  ctx.quadraticCurveTo(40, -6, 46, -22);
  ctx.stroke();
  // rose head
  ctx.fillStyle = '#3a8ab0';
  circle(ctx, 48, -24, 8);
  // handle
  ctx.strokeStyle = '#3a8ab0';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-22, -8);
  ctx.quadraticCurveTo(-38, -14, -34, 2);
  ctx.quadraticCurveTo(-30, 14, -20, 12);
  ctx.stroke();
  // droplets
  ctx.fillStyle = '#7cc4e0';
  circle(ctx, 52, -10, 3);
  circle(ctx, 58, 2, 2.5);
  circle(ctx, 46, 8, 2);
  ctx.restore();
}

// --- plants: one recognisable drawing per crop, per growth stage ---

function drawCrop(ctx, crop, stage, cx, baseY, s, t) {
  const sway = Math.sin(t / 700 + cx / 90) * 1.5;
  if (stage === 0) {
    // Seeds: three little dots in the soil.
    ctx.fillStyle = '#5d3a1a';
    circle(ctx, cx - 10, baseY - 4, 3.5);
    circle(ctx, cx + 2, baseY - 2, 3.5);
    circle(ctx, cx + 12, baseY - 5, 3.5);
    ctx.fillStyle = '#7a4a22';
    circle(ctx, cx - 10, baseY - 5, 1.5);
    circle(ctx, cx + 2, baseY - 3, 1.5);
    circle(ctx, cx + 12, baseY - 6, 1.5);
    return;
  }
  const h = [0, 26, 48, 66, 78][stage] * s;
  const top = baseY - h;
  // Stem
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 5 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - h * 0.6, cx + sway, top);
  ctx.stroke();
  // Leaves along the stem
  const leafCount = stage + 1;
  for (let i = 0; i < leafCount; i++) {
    const ly = baseY - (h * (i + 1)) / (leafCount + 1);
    leaf(ctx, cx, ly, 26 * s, -0.9, crop.leaf);
    leaf(ctx, cx, ly + 6, 26 * s, Math.PI + 0.9, crop.leaf);
  }
  if (stage < 3) return;
  // Fruit / flower, per crop shape.
  const fx = cx + sway;
  const fy = stage === 4 ? top + 6 : top + 18;
  if (crop.fruitShape === 'root') {
    ctx.fillStyle = crop.fruit;
    circle(ctx, fx - 8, baseY - 8, stage === 4 ? 13 : 8);
    circle(ctx, fx + 9, baseY - 6, stage === 4 ? 11 : 7);
    ctx.fillStyle = '#c22f45';
    circle(ctx, fx - 11, baseY - 12, 3);
  } else if (crop.fruitShape === 'leaves') {
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      leaf(ctx, fx, fy + 8, 30 * s, a, i % 2 ? crop.leaf : crop.fruit);
    }
    circle(ctx, fx, fy + 6, 10 * s);
  } else if (crop.fruitShape === 'flower') {
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(0, -16 * s, 6 * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#7a4a12';
    circle(ctx, fx, fy, 13 * s);
    ctx.fillStyle = '#a87c2a';
    circle(ctx, fx - 4, fy - 3, 2);
    circle(ctx, fx + 5, fy + 2, 2);
    circle(ctx, fx + 1, fy - 6, 2);
  } else if (crop.fruitShape === 'round') {
    ctx.fillStyle = crop.fruit;
    circle(ctx, fx - 12, fy + 8, stage === 4 ? 12 : 8);
    circle(ctx, fx + 12, fy + 2, stage === 4 ? 11 : 7);
    circle(ctx, fx, fy + 14, stage === 4 ? 10 : 6);
    ctx.fillStyle = '#ff8a8a';
    circle(ctx, fx - 15, fy + 4, 3);
    circle(ctx, fx + 9, fy - 1, 3);
  } else if (crop.fruitShape === 'cob') {
    ctx.fillStyle = '#3f7d2e';
    leaf(ctx, fx, fy + 10, 34 * s, -0.5, '#4a9e3f');
    leaf(ctx, fx, fy + 10, 34 * s, Math.PI + 0.5, '#4a9e3f');
    ctx.fillStyle = crop.fruit;
    ctx.save();
    ctx.translate(fx, fy + 4);
    ctx.rotate(0.15);
    roundRect(ctx, -8 * s, -18 * s, 16 * s, 36 * s, 8 * s);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#e0a92e';
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(fx + i * 5, fy - 12);
      ctx.lineTo(fx + i * 5, fy + 18);
      ctx.stroke();
    }
  } else if (crop.fruitShape === 'pumpkin') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(fx, baseY - 16, stage === 4 ? 30 : 20, stage === 4 ? 22 : 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d96f0e';
    ctx.lineWidth = 2.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(fx, baseY - 16, (stage === 4 ? 30 : 20) * Math.abs(i) * 0.5 + 6, stage === 4 ? 22 : 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#5d8a2a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fx, baseY - 36);
    ctx.quadraticCurveTo(fx + 4, baseY - 46, fx + 10, baseY - 44);
    ctx.stroke();
  }
  // Ripe sparkle.
  if (stage === 4) {
    const tw = 0.5 + 0.5 * Math.sin(t / 240 + cx);
    ctx.fillStyle = 'rgba(255,255,255,' + (0.55 + 0.45 * tw) + ')';
    const sx = fx + 26, sy = fy - 14;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 7); ctx.lineTo(sx + 2, sy - 2); ctx.lineTo(sx + 7, sy);
    ctx.lineTo(sx + 2, sy + 2); ctx.lineTo(sx, sy + 7); ctx.lineTo(sx - 2, sy + 2);
    ctx.lineTo(sx - 7, sy); ctx.lineTo(sx - 2, sy - 2); ctx.closePath();
    ctx.fill();
  }
}

function drawWeed(ctx, x, y, s) {
  ctx.strokeStyle = '#2e6b1e';
  ctx.lineWidth = 3.5 * s;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + i * 7, y - 16, x + i * 11, y - 26 - Math.abs(i) * -2);
    ctx.stroke();
  }
  ctx.fillStyle = '#3f8f2a';
  circle(ctx, x - 12, y - 22, 3);
  circle(ctx, x + 10, y - 26, 3);
}

function drawPest(ctx, x, y, t) {
  const bob = Math.sin(t / 300 + x) * 2;
  ctx.fillStyle = '#7a2e8f';
  circle(ctx, x - 6, y + bob, 5);
  circle(ctx, x + 7, y - 3 + bob, 5);
  circle(ctx, x + 1, y - 10 + bob, 4.5);
  ctx.fillStyle = '#fff';
  circle(ctx, x - 7, y - 1 + bob, 1.5);
  circle(ctx, x + 6, y - 4 + bob, 1.5);
  // Warning bubble
  ctx.fillStyle = '#fff';
  circle(ctx, x + 18, y - 24, 11);
  ctx.fillStyle = '#c22f45';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', x + 18, y - 23);
}

// --- background: sky, sun, clouds, hills, fence, grass ---

function drawBackground(ctx, season, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, season.skyTop);
  grad.addColorStop(0.55, season.skyBottom);
  grad.addColorStop(0.56, season.grass);
  grad.addColorStop(1, season.grass);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Sun
  const sunX = 1180, sunY = 40;
  ctx.fillStyle = 'rgba(255, 220, 90, 0.35)';
  circle(ctx, sunX, sunY, 44 + Math.sin(t / 900) * 3);
  ctx.fillStyle = '#ffd94a';
  circle(ctx, sunX, sunY, 30);
  ctx.fillStyle = '#fff3b0';
  circle(ctx, sunX, sunY, 20);
  // Clouds drifting
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 3; i++) {
    const cx = ((t / 60 + i * 430) % (CANVAS_W + 320)) - 160;
    const cy = 26 + i * 16;
    circle(ctx, cx, cy, 18);
    circle(ctx, cx + 22, cy + 4, 14);
    circle(ctx, cx - 24, cy + 5, 13);
  }
  // Hills
  ctx.fillStyle = season.hill;
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.quadraticCurveTo(300, 400, 640, 462);
  ctx.quadraticCurveTo(980, 410, 1280, 458);
  ctx.lineTo(1280, 560);
  ctx.lineTo(0, 560);
  ctx.closePath();
  ctx.fill();
  // Fence along the top of the garden
  ctx.fillStyle = '#b98a5a';
  ctx.fillRect(LAYOUT.gardenX - 12, 66, 4 * LAYOUT.plotW + 3 * LAYOUT.plotGap + 24, 6);
  ctx.fillStyle = '#a1764a';
  for (let x = LAYOUT.gardenX - 4; x < 1268; x += 42) {
    ctx.fillRect(x, 56, 10, 16);
  }
  // Grass tufts and flowers in the margins
  for (let i = 0; i < 26; i++) {
    const gx = 236 + ((i * 173) % 1024);
    const gy = 700 + ((i * 47) % 8);
    ctx.strokeStyle = season.leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 8);
    ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 9);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = season.accent;
      circle(ctx, gx + 14, gy - 4, 3);
      ctx.fillStyle = '#fff';
      circle(ctx, gx + 14, gy - 4, 1.2);
    }
  }
}

// --- top bar: title, coins, weather, season calendar ---

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(60, 42, 20, 0.92)';
  ctx.fillRect(0, 0, CANVAS_W, LAYOUT.topBarH);
  text(ctx, '🌻 Sunny Plot', 18, 33, 30, '#ffd94a', 'left', true);
  text(ctx, 'a cozy garden year', 258, 36, 14, '#ffeecf', 'left');
  // Coins
  ctx.fillStyle = '#fff3c4';
  roundRect(ctx, 400, 12, 150, 40, 20);
  ctx.fill();
  text(ctx, '🪙', 414, 33, 22, '#333', 'left');
  text(ctx, state.coins + ' coins', 444, 33, 19, '#6b4a12', 'left', true);
  // Weather
  const w = WEATHERS[state.weather];
  ctx.fillStyle = '#dff3ff';
  roundRect(ctx, 566, 12, 150, 40, 20);
  ctx.fill();
  text(ctx, w.icon + ' ' + w.name, 581, 33, 18, '#24507a', 'left', true);
  // Season calendar: 15 day cells in 3 season groups
  const { index: curSeason, dayInSeason } = seasonOf(state.day);
  const cellW = 22, cellH = 24, gap = 2;
  let cx = 724;
  text(ctx, seasonName(state.day) + ' · Day ' + dayInSeason + ' of ' + DAYS_PER_SEASON, cx, 12, 11, '#ffeecf', 'left', true);
  for (let s = 0; s < 3; s++) {
    for (let d = 1; d <= DAYS_PER_SEASON; d++) {
      const dayNum = s * DAYS_PER_SEASON + d;
      const isToday = dayNum === state.day;
      const isPast = dayNum < state.day;
      const x = cx + (s * DAYS_PER_SEASON + (d - 1)) * (cellW + gap) + s * 6;
      const y = 20;
      ctx.fillStyle = isToday ? '#ffd94a' : isPast ? '#7a9a6a' : 'rgba(255,255,255,0.85)';
      roundRect(ctx, x, y, cellW, cellH, 6);
      ctx.fill();
      if (isToday) {
        ctx.strokeStyle = '#c22f45';
        ctx.lineWidth = 2.5;
        roundRect(ctx, x, y, cellW, cellH, 6);
        ctx.stroke();
      }
      text(ctx, String(d), x + cellW / 2, y + cellH / 2 + 1, 12, isPast ? '#eafaf0' : '#4a3a22', 'center', true);
    }
  }
  // Season labels under the cells
  for (let s = 0; s < 3; s++) {
    const x = cx + s * (DAYS_PER_SEASON * (cellW + gap) + 6) + (DAYS_PER_SEASON * (cellW + gap)) / 2 - 3;
    text(ctx, SEASONS[s].label, x, 56, 10, s === curSeason ? '#ffd94a' : '#cfe8c0', 'center', true);
  }
  // Day counter on the far right
  text(ctx, 'Day ' + state.day + ' / ' + TOTAL_DAYS, 1248, 33, 20, '#fff', 'right', true);
}

// --- sidebar: tools, seed shop ---

const TOOL_DEFS = [
  { id: 'plant', name: 'Trowel — Plant', hint: 'Click a plot to plant the selected seed', key: 'T' },
  { id: 'water', name: 'Watering Can', hint: 'Click a crop to water it', key: 'W' },
  { id: 'harvest', name: 'Harvest Basket', hint: 'Click a ripe crop to harvest & sell', key: 'B' },
  { id: 'hoe', name: 'Hoe — Weed & Pests', hint: 'Click a plot to pull weeds / chase pests', key: 'H' },
];

function drawSidebar(ctx, state) {
  const x = 8, w = LAYOUT.sideW - 16;
  // Tools
  text(ctx, 'TOOLS', x + 4, 84, 13, '#fff', 'left', true);
  let y = 96;
  for (const tool of TOOL_DEFS) {
    const selected = state.tool === tool.id;
    shadow(ctx, x, y, w, 48, 10);
    ctx.fillStyle = selected ? '#ffd94a' : '#fff8e6';
    roundRect(ctx, x, y, w, 48, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#c22f45';
      ctx.lineWidth = 2.5;
      roundRect(ctx, x, y, w, 48, 10);
      ctx.stroke();
    }
    if (tool.id === 'water') drawWateringCan(ctx, x + 30, y + 26, 0.55, -0.15);
    else if (tool.id === 'plant') { text(ctx, '🌱', x + 30, y + 26, 24, '#333', 'center'); }
    else if (tool.id === 'harvest') { text(ctx, '🧺', x + 30, y + 26, 24, '#333', 'center'); }
    else { text(ctx, '🪓', x + 30, y + 26, 24, '#333', 'center'); }
    text(ctx, tool.name, x + 56, y + 19, 14, '#4a3a22', 'left', true);
    text(ctx, '[' + tool.key + ']' + (selected ? '  ★ IN HAND' : ''), x + 56, y + 37, 11, selected ? '#c22f45' : '#8a7a5a', 'left', true);
    y += 56;
  }
  // Seed shop / seed inventory
  y += 8;
  text(ctx, 'SEED SHOP', x + 4, y + 6, 13, '#fff', 'left', true);
  y += 22;
  for (const id of CROP_LIST) {
    const crop = CROPS[id];
    const owned = state.seeds[id] || 0;
    const selected = state.selectedSeed === id && state.tool === 'plant';
    const afford = state.coins >= crop.seedPrice;
    shadow(ctx, x, y, w, 46, 9);
    ctx.fillStyle = selected ? '#ffe9a8' : '#fff8e6';
    roundRect(ctx, x, y, w, 46, 9);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#c22f45';
      ctx.lineWidth = 2;
      roundRect(ctx, x, y, w, 46, 9);
      ctx.stroke();
    }
    ctx.fillStyle = crop.fruit;
    circle(ctx, x + 20, y + 23, 11);
    ctx.fillStyle = crop.leaf;
    leaf(ctx, x + 20, y + 14, 12, -0.7, crop.leaf);
    text(ctx, crop.name, x + 38, y + 15, 14, '#4a3a22', 'left', true);
    text(ctx, 'own ' + owned + ' · ' + crop.seedPrice + 'c', x + 38, y + 33, 12, afford ? '#6b7a2a' : '#c22f45', 'left');
    text(ctx, 'Buy', x + w - 34, y + 23, 12, afford ? '#2f7d3a' : '#b0a090', 'center', true);
    ctx.strokeStyle = afford ? '#2f7d3a' : '#c9bda8';
    ctx.lineWidth = 1.5;
    roundRect(ctx, x + w - 56, y + 10, 44, 26, 7);
    ctx.stroke();
    y += 52;
  }
  text(ctx, 'Seeds in store: click a row to buy one.', x + 4, y + 4, 11, '#fff', 'left');
}

// --- garden beds and plots ---

function drawBeds(ctx, state, ui, t) {
  for (let b = 0; b < BED_COUNT; b++) {
    const br = bedRect(b);
    ctx.fillStyle = 'rgba(90, 55, 25, 0.55)';
    roundRect(ctx, br.x, br.y, br.w, br.h, 16);
    ctx.fill();
    ctx.fillStyle = '#8a5a33';
    roundRect(ctx, br.x + 4, br.y + 4, br.w - 8, br.h - 8, 13);
    ctx.fill();
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      const plot = state.beds[b][p];
      const r = plotRect(b, p);
      const hovered = ui.hoverBed === b && ui.hoverPlot === p;
      // Soil
      ctx.fillStyle = plot.watered ? '#5f3d22' : '#9c6b3f';
      roundRect(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fill();
      ctx.fillStyle = plot.watered ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.10)';
      for (let f = 0; f < 4; f++) {
        roundRect(ctx, r.x + 14, r.y + 18 + f * 40, r.w - 28, 7, 3.5);
        ctx.fill();
      }
      // Watered shimmer
      if (plot.watered) {
        ctx.fillStyle = 'rgba(140, 200, 255, 0.5)';
        circle(ctx, r.x + 30, r.y + 24, 4);
        circle(ctx, r.x + r.w - 34, r.y + 44, 3);
        circle(ctx, r.x + 60, r.y + r.h - 22, 3);
        text(ctx, '💧 watered', r.x + r.w - 12, r.y + 18, 12, '#bfe3ff', 'right', true);
      }
      // Plant
      if (plot.crop) {
        const crop = CROPS[plot.crop];
        const stage = growthStage(plot.growth);
        const cx = r.x + r.w / 2 + (plot.weed ? -28 : 0);
        const baseY = r.y + r.h - 22;
        drawCrop(ctx, crop, stage, cx, baseY, 1.0, t);
        // Growth bar
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        roundRect(ctx, r.x + 16, r.y + r.h - 12, r.w - 32, 7, 3.5);
        ctx.fill();
        ctx.fillStyle = stage === 4 ? '#ffd94a' : '#7ed957';
        roundRect(ctx, r.x + 16, r.y + r.h - 12, (r.w - 32) * plot.growth, 7, 3.5);
        ctx.fill();
        if (stage === 4) {
          text(ctx, 'READY!', r.x + r.w / 2, r.y + 20, 15, '#fff', 'center', true);
          ctx.fillStyle = 'rgba(194,47,69,0.9)';
          roundRect(ctx, r.x + r.w / 2 - 34, r.y + 8, 68, 24, 12);
          ctx.fill();
          text(ctx, 'READY!', r.x + r.w / 2, r.y + 21, 14, '#fff', 'center', true);
        } else {
          text(ctx, crop.name + ' · ' + STAGE_NAMES[stage], r.x + 14, r.y + 18, 12, '#ffeecf', 'left', true);
        }
      } else {
        text(ctx, plot.weed ? 'weedy soil' : 'empty plot', r.x + r.w / 2, r.y + r.h / 2, 14, 'rgba(255,238,207,0.85)', 'center');
      }
      // Weed and pest
      if (plot.weed) drawWeed(ctx, r.x + r.w - 34, r.y + r.h - 30, 1.0);
      if (plot.pest && plot.crop) drawPest(ctx, r.x + r.w - 30, r.y + 66, t);
      // Hover highlight
      if (hovered) {
        ctx.strokeStyle = '#ffd94a';
        ctx.lineWidth = 3;
        roundRect(ctx, r.x, r.y, r.w, r.h, 12);
        ctx.stroke();
      }
    }
  }
}

// --- bottom bar: message, harvest inventory, End Day ---

function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(60, 42, 20, 0.92)';
  ctx.fillRect(0, LAYOUT.bottomBarY, CANVAS_W, CANVAS_H - LAYOUT.bottomBarY);
  // Message (truncated so it never runs into the harvest inventory)
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  let msg = '💬 ' + state.message;
  while (msg.length > 4 && ctx.measureText(msg).width > 520) msg = msg.slice(0, -2) + '…';
  text(ctx, msg, 18, LAYOUT.bottomBarY + 26, 16, '#ffeecf', 'left');
  if (state.dayLog.length > 0) {
    text(ctx, 'Last night: ' + state.dayLog.join(' '), 18, LAYOUT.bottomBarY + 56, 13, '#cfe8c0', 'left');
  }
  // Harvest inventory chips
  let hx = 560;
  text(ctx, 'HARVEST', hx - 8, LAYOUT.bottomBarY + 18, 11, '#ffeecf', 'left', true);
  hx = 560;
  for (const id of CROP_LIST) {
    const n = state.harvest[id] || 0;
    const crop = CROPS[id];
    ctx.fillStyle = n > 0 ? '#fff8e6' : 'rgba(255,248,230,0.25)';
    roundRect(ctx, hx, LAYOUT.bottomBarY + 30, 62, 40, 9);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    circle(ctx, hx + 14, LAYOUT.bottomBarY + 50, 8);
    text(ctx, '×' + n, hx + 28, LAYOUT.bottomBarY + 50, 14, '#4a3a22', 'left', true);
    hx += 68;
  }
  text(ctx, 'earned ' + state.earned + 'c', hx + 6, LAYOUT.bottomBarY + 50, 13, '#ffd94a', 'left', true);
  // Pause button
  shadow(ctx, LAYOUT.pauseBtn.x, LAYOUT.pauseBtn.y, LAYOUT.pauseBtn.w, LAYOUT.pauseBtn.h, 12);
  ctx.fillStyle = '#fff8e6';
  roundRect(ctx, LAYOUT.pauseBtn.x, LAYOUT.pauseBtn.y, LAYOUT.pauseBtn.w, LAYOUT.pauseBtn.h, 12);
  ctx.fill();
  text(ctx, '⏸', LAYOUT.pauseBtn.x + 33, LAYOUT.pauseBtn.y + 28, 20, '#4a3a22', 'center');
  // End Day button
  shadow(ctx, LAYOUT.endDayBtn.x, LAYOUT.endDayBtn.y, LAYOUT.endDayBtn.w, LAYOUT.endDayBtn.h, 12);
  ctx.fillStyle = '#ffd94a';
  roundRect(ctx, LAYOUT.endDayBtn.x, LAYOUT.endDayBtn.y, LAYOUT.endDayBtn.w, LAYOUT.endDayBtn.h, 12);
  ctx.fill();
  text(ctx, '🌙 End Day', LAYOUT.endDayBtn.x + 64, LAYOUT.endDayBtn.y + 22, 16, '#6b4a12', 'center', true);
  text(ctx, '[Space]', LAYOUT.endDayBtn.x + 64, LAYOUT.endDayBtn.y + 42, 11, '#8a6a2a', 'center');
}

// --- hover tooltip and the watering can in hand ---

function drawHover(ctx, state, ui) {
  if (ui.hoverBed === null || ui.hoverBed === undefined) return;
  const plot = state.beds[ui.hoverBed][ui.hoverPlot];
  const r = plotRect(ui.hoverBed, ui.hoverPlot);
  let lines = [];
  if (plot.crop) {
    const crop = CROPS[plot.crop];
    lines = [crop.name + ' — ' + STAGE_NAMES[growthStage(plot.growth)],
      'Growth ' + Math.round(plot.growth * 100) + '% · sells for ' + crop.sellPrice + 'c',
      plot.watered ? 'Watered ✓ (grows tonight)' : 'Thirsty — water it!',
      plot.weed ? 'Weeds are slowing it down!' : '',
      plot.pest ? 'Pests are nibbling it!' : ''].filter(Boolean);
  } else {
    lines = [plot.weed ? 'Weedy empty plot — hoe it!' : 'Empty plot — plant a seed here!'];
  }
  const w = 250, h = 20 + lines.length * 20;
  let x = Math.min(ui.mouseX + 16, CANVAS_W - w - 8);
  let y = Math.min(ui.mouseY + 16, CANVAS_H - h - 8);
  ctx.fillStyle = 'rgba(40,28,12,0.94)';
  roundRect(ctx, x, y, w, h, 9);
  ctx.fill();
  lines.forEach((ln, i) => text(ctx, ln, x + 12, y + 18 + i * 20, 13, '#ffeecf', 'left'));
}

function drawInHand(ctx, state, ui, t) {
  if (state.tool !== 'water') return;
  const x = ui.mouseX, y = ui.mouseY;
  if (x < LAYOUT.gardenX || y < LAYOUT.topBarH || y > LAYOUT.bottomBarY) return;
  drawWateringCan(ctx, x, y - 6, 0.9, -0.25 + Math.sin(t / 500) * 0.05);
  // Falling droplets from the spout
  ctx.fillStyle = 'rgba(124, 196, 224, 0.85)';
  const dropY = ((t / 90) % 26);
  circle(ctx, x + 44, y + 6 + dropY, 2.5);
  circle(ctx, x + 50, y + 14 + ((t / 110 + 9) % 26), 2);
}

// --- title, pause and summary screens ---

function drawTitle(ctx, state, t) {
  const season = SEASONS[0];
  drawBackground(ctx, season, t);
  // Demo garden behind the title: a few beds with crops at several stages.
  const demo = demoGardenState();
  drawBeds(ctx, demo, { hoverBed: null, hoverPlot: null, mouseX: -1, mouseY: -1 }, t);
  ctx.fillStyle = 'rgba(40, 28, 12, 0.45)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  shadow(ctx, 290, 150, 700, 470, 24);
  ctx.fillStyle = '#fff8e6';
  roundRect(ctx, 290, 150, 700, 470, 24);
  ctx.fill();
  ctx.fillStyle = '#ffd94a';
  roundRect(ctx, 290, 150, 700, 110, 24);
  ctx.fill();
  ctx.fillStyle = '#fff8e6';
  ctx.fillRect(290, 210, 700, 50);
  text(ctx, '🌻 Sunny Plot', 640, 196, 56, '#6b4a12', 'center', true);
  text(ctx, 'A COZY GARDEN YEAR', 640, 236, 20, '#8a6a2a', 'center', true);
  text(ctx, 'Plant, water and harvest your way through spring, summer', 640, 300, 18, '#4a3a22', 'center');
  text(ctx, 'and autumn. Sell your harvest, buy new seeds, and beat', 640, 326, 18, '#4a3a22', 'center');
  text(ctx, 'the weeds, the pests and the summer heat — 15 days, one garden.', 640, 352, 18, '#4a3a22', 'center');
  text(ctx, '🖱 Click a plot to use your tool   ·   1–6 pick a seed', 640, 400, 16, '#6b4a12', 'center');
  text(ctx, 'W watering can · B harvest basket · H hoe · Space ends the day', 640, 426, 16, '#6b4a12', 'center');
  text(ctx, 'Rain waters for free · Crops grow best in their favourite season', 640, 452, 16, '#6b4a12', 'center');
  // Start button
  const pulse = 1 + Math.sin(t / 300) * 0.03;
  ctx.save();
  ctx.translate(640, 520);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#2f7d3a';
  roundRect(ctx, -150, -30, 300, 60, 16);
  ctx.fill();
  text(ctx, '▶  Start Gardening', 0, 2, 24, '#fff', 'center', true);
  ctx.restore();
  text(ctx, 'Click anywhere or press Enter', 640, 580, 14, '#8a7a5a', 'center');
  drawWateringCan(ctx, 1050, 560, 1.1, -0.2);
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(40, 28, 12, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#fff8e6';
  roundRect(ctx, 440, 300, 400, 180, 20);
  ctx.fill();
  text(ctx, '⏸ Paused', 640, 350, 36, '#4a3a22', 'center', true);
  text(ctx, 'Press P or click to keep gardening.', 640, 400, 16, '#6b4a12', 'center');
  text(ctx, 'M toggles sound.', 640, 430, 14, '#8a7a5a', 'center');
}

function drawSummary(ctx, state) {
  drawBackground(ctx, SEASONS[2], 0);
  ctx.fillStyle = 'rgba(40, 28, 12, 0.5)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  shadow(ctx, 330, 90, 620, 600, 24);
  ctx.fillStyle = '#fff8e6';
  roundRect(ctx, 330, 90, 620, 600, 24);
  ctx.fill();
  ctx.fillStyle = '#ffd94a';
  roundRect(ctx, 330, 90, 620, 96, 24);
  ctx.fill();
  ctx.fillStyle = '#fff8e6';
  ctx.fillRect(330, 150, 620, 36);
  text(ctx, '🍂 Season Summary', 640, 130, 40, '#6b4a12', 'center', true);
  text(ctx, 'The garden year is over — autumn has come.', 640, 166, 16, '#8a6a2a', 'center');
  const rows = [
    ['Final coins', state.coins + ' 🪙'],
    ['Coins earned from harvests', state.earned + ' 🪙'],
    ['Crops harvested', String(state.harvested)],
    ['Seeds planted', String(state.planted)],
    ['Beds watered', String(state.wateredCount)],
    ['Weeds pulled', String(state.weedsPulled)],
    ['Pests chased off', String(state.pestsChased)],
    ['Final score', String(state.score)],
  ];
  let y = 230;
  for (const [label, value] of rows) {
    text(ctx, label, 380, y, 19, '#4a3a22', 'left');
    text(ctx, value, 900, y, 19, '#6b4a12', 'right', true);
    ctx.strokeStyle = 'rgba(120,100,60,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(380, y + 16);
    ctx.lineTo(900, y + 16);
    ctx.stroke();
    y += 38;
  }
  text(ctx, 'Grade: ' + state.grade, 640, y + 14, 26, '#c22f45', 'center', true);
  ctx.fillStyle = '#2f7d3a';
  roundRect(ctx, 490, 600, 300, 56, 16);
  ctx.fill();
  text(ctx, '↻  Play Again  [R]', 640, 629, 20, '#fff', 'center', true);
}

// A fixed, pretty garden used behind the title screen.
function demoGardenState() {
  const s = newGameState();
  s.screen = 'play';
  const plant = (b, p, id, growth, watered, weed, pest) => {
    const plot = s.beds[b][p];
    plot.crop = id; plot.growth = growth; plot.watered = watered; plot.weed = weed; plot.pest = pest;
  };
  plant(0, 0, 'radish', 1, true, false, false);
  plant(0, 1, 'lettuce', 0.55, true, false, false);
  plant(0, 2, 'sunflower', 0.22, false, false, false);
  plant(0, 3, 'tomato', 0, false, false, false);
  plant(1, 0, 'corn', 0.75, true, false, false);
  plant(1, 1, 'tomato', 1, true, false, true);
  plant(1, 2, 'lettuce', 0.9, false, true, false);
  plant(1, 3, 'radish', 0.4, true, false, false);
  plant(2, 0, 'pumpkin', 0.5, true, false, false);
  plant(2, 1, 'sunflower', 1, true, false, false);
  plant(2, 2, 'corn', 0.3, false, false, false);
  plant(2, 3, 'tomato', 0.62, true, false, false);
  s.coins = 86;
  s.earned = 54;
  s.harvest = { radish: 3, lettuce: 2, sunflower: 1, tomato: 2, corn: 0, pumpkin: 0 };
  s.seeds = { radish: 4, lettuce: 3, sunflower: 2, tomato: 2, corn: 1, pumpkin: 1 };
  return s;
}

// --- main draw entry ---

function drawGame(ctx, state, ui, t) {
  if (state.screen === 'title') { drawTitle(ctx, state, t); return; }
  if (state.screen === 'summary') { drawSummary(ctx, state); return; }
  const { season } = seasonOf(state.day);
  drawBackground(ctx, season, t);
  drawBeds(ctx, state, ui, t);
  drawTopBar(ctx, state);
  drawSidebar(ctx, state);
  drawBottomBar(ctx, state);
  drawHover(ctx, state, ui);
  drawInHand(ctx, state, ui, t);
  if (state.screen === 'pause') drawPause(ctx);
}
