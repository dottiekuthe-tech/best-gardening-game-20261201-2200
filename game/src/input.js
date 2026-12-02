// input.js — mouse and keyboard controls for Sunny Plot.
// Clicks hit-test the plots, the tool buttons, the seed shop, and the End Day button.
'use strict';

function canvasPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (CANVAS_W / rect.width),
    y: (event.clientY - rect.top) * (CANVAS_H / rect.height),
  };
}

function plotHit(x, y) {
  if (x < LAYOUT.gardenX - 12 || y < LAYOUT.topBarH) return null;
  for (let b = 0; b < BED_COUNT; b++) {
    const r = plotRect(b, 0);
    if (y < r.y || y > r.y + LAYOUT.bedH) continue;
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      const pr = plotRect(b, p);
      if (x >= pr.x && x <= pr.x + pr.w) return { bed: b, plot: p };
    }
  }
  return null;
}

function toolHit(x, y) {
  if (x < 8 || x > LAYOUT.sideW - 8) return null;
  let ty = 96;
  for (const tool of TOOL_DEFS) {
    if (y >= ty && y <= ty + 48) return tool.id;
    ty += 56;
  }
  return null;
}

function seedRowHit(x, y) {
  if (x < 8 || x > LAYOUT.sideW - 8) return null;
  let ry = 96 + 4 * 56 + 8 + 22;
  for (const id of CROP_LIST) {
    if (y >= ry && y <= ry + 46) return { id, buyZone: x > LAYOUT.sideW - 64 };
    ry += 52;
  }
  return null;
}

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function handleClick(state, ui, x, y) {
  SoundFX.ensure();
  if (state.screen === 'title') {
    state.screen = 'play';
    setMessage(state, 'Day 1 of spring! Pick a seed (1–6), then click a plot to plant.');
    SoundFX.newDay();
    return;
  }
  if (state.screen === 'summary') {
    if (inRect(x, y, { x: 490, y: 600, w: 300, h: 56 })) {
      Object.assign(state, newGameState(), { screen: 'play' });
      setMessage(state, 'A fresh garden year! Plant your first seed.');
    }
    return;
  }
  if (state.screen === 'pause') {
    state.screen = 'play';
    return;
  }
  // Playing.
  if (inRect(x, y, LAYOUT.endDayBtn)) { endDay(state); return; }
  if (inRect(x, y, LAYOUT.pauseBtn)) { state.screen = 'pause'; return; }
  const tool = toolHit(x, y);
  if (tool) {
    state.tool = tool;
    if (tool === 'plant') setMessage(state, 'Trowel ready — click an empty plot to plant ' + CROPS[state.selectedSeed].name + '.');
    else if (tool === 'water') setMessage(state, 'Watering can in hand — click a crop to water it.');
    else if (tool === 'harvest') setMessage(state, 'Basket ready — click a ripe crop to harvest it.');
    else setMessage(state, 'Hoe ready — click a plot to pull weeds or chase pests.');
    SoundFX.click();
    return;
  }
  const seed = seedRowHit(x, y);
  if (seed) {
    if (seed.buyZone) buySeeds(state, seed.id, 1);
    else selectSeed(state, seed.id);
    return;
  }
  const hit = plotHit(x, y);
  if (hit) applyTool(state, hit.bed, hit.plot);
}

function handleKey(state, event) {
  const key = event.key.toLowerCase();
  if (state.screen === 'title') {
    if (key === 'enter' || key === ' ') {
      state.screen = 'play';
      setMessage(state, 'Day 1 of spring! Pick a seed (1–6), then click a plot to plant.');
      SoundFX.ensure();
      SoundFX.newDay();
    }
    return;
  }
  if (state.screen === 'summary') {
    if (key === 'r') {
      Object.assign(state, newGameState(), { screen: 'play' });
      setMessage(state, 'A fresh garden year! Plant your first seed.');
      SoundFX.newDay();
    }
    return;
  }
  if (key === 'p' || key === 'escape') {
    state.screen = state.screen === 'pause' ? 'play' : 'pause';
    SoundFX.click();
    return;
  }
  if (state.screen === 'pause') return;
  if (key === 'm') {
    const muted = SoundFX.toggleMute();
    setMessage(state, muted ? 'Sound off.' : 'Sound on.');
    return;
  }
  if (key === ' ') { endDay(state); return; }
  if (key === 'w') { state.tool = 'water'; setMessage(state, 'Watering can in hand — click a crop to water it.'); SoundFX.click(); return; }
  if (key === 'b') { state.tool = 'harvest'; setMessage(state, 'Basket ready — click a ripe crop to harvest it.'); SoundFX.click(); return; }
  if (key === 'h') { state.tool = 'hoe'; setMessage(state, 'Hoe ready — click a plot to pull weeds or chase pests.'); SoundFX.click(); return; }
  if (key === 't') { state.tool = 'plant'; setMessage(state, 'Trowel ready — click an empty plot to plant ' + CROPS[state.selectedSeed].name + '.'); SoundFX.click(); return; }
  for (const id of CROP_LIST) {
    if (key === CROPS[id].key) { selectSeed(state, id); return; }
  }
}

function updateHover(state, ui, x, y) {
  ui.mouseX = x;
  ui.mouseY = y;
  const hit = state.screen === 'play' ? plotHit(x, y) : null;
  ui.hoverBed = hit ? hit.bed : null;
  ui.hoverPlot = hit ? hit.plot : null;
}
