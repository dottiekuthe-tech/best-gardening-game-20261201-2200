// main.js — Sunny Plot bootstrap: canvas setup, the animation loop, and the
// ?stage= presets that stage a fixed garden for screenshots (title / play / late / summary).
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let state = newGameState();
const ui = { mouseX: -1, mouseY: -1, hoverBed: null, hoverPlot: null };

// Stage a fixed garden state for screenshots. The game itself is fully playable;
// these presets only set up a scene so a screenshot shows the garden at its best.
function stageScene(name) {
  if (name === 'title') {
    state = newGameState();
    state.screen = 'title';
    return;
  }
  if (name === 'play') {
    state = newGameState();
    state.screen = 'play';
    state.day = 2;
    state.weather = 'sunny';
    state.coins = 62;
    state.earned = 34;
    state.tool = 'water';
    state.selectedSeed = 'tomato';
    state.message = 'Day 2 — water the thirsty crops so they grow tonight!';
    state.seeds = { radish: 4, lettuce: 3, sunflower: 2, tomato: 2, corn: 1, pumpkin: 1 };
    state.harvest = { radish: 2, lettuce: 1, sunflower: 0, tomato: 1, corn: 0, pumpkin: 0 };
    const plant = (b, p, id, growth, watered, weed, pest) => {
      const plot = state.beds[b][p];
      plot.crop = id; plot.growth = growth; plot.watered = watered; plot.weed = weed; plot.pest = pest;
    };
    plant(0, 0, 'radish', 1, true, false, false);      // ripe
    plant(0, 1, 'lettuce', 0.55, true, false, false);  // young
    plant(0, 2, 'sunflower', 0.22, false, false, false); // sprout
    plant(0, 3, 'tomato', 0.05, false, false, false);  // seed
    plant(1, 0, 'corn', 0.75, true, false, false);     // growing
    plant(1, 1, 'tomato', 1, true, false, true);       // ripe, pests
    plant(1, 2, 'lettuce', 0.9, false, true, false);   // almost ripe, weedy
    plant(1, 3, 'radish', 0.4, true, false, false);    // young
    plant(2, 0, 'pumpkin', 0.5, true, false, false);   // growing
    plant(2, 1, 'sunflower', 1, true, false, false);   // ripe
    plant(2, 2, 'corn', 0.3, false, false, false);     // young
    plant(2, 3, 'tomato', 0.62, true, false, false);   // growing
    // Park the watering can in hand over a thirsty plot.
    const r = plotRect(0, 2);
    ui.mouseX = r.x + r.w / 2;
    ui.mouseY = r.y + r.h / 2;
    ui.hoverBed = 0;
    ui.hoverPlot = 2;
    return;
  }
  if (name === 'late') {
    state = newGameState();
    state.screen = 'play';
    state.day = 13;
    state.weather = 'rain';
    state.coins = 214;
    state.earned = 186;
    state.harvested = 11;
    state.tool = 'water';
    state.selectedSeed = 'pumpkin';
    state.message = 'Day 13 — autumn rain! Everything is watered; press B and harvest the ripe pumpkins.';
    state.seeds = { radish: 2, lettuce: 1, sunflower: 1, tomato: 3, corn: 2, pumpkin: 4 };
    state.harvest = { radish: 4, lettuce: 3, sunflower: 2, tomato: 2, corn: 1, pumpkin: 0 };
    const plant = (b, p, id, growth, watered, weed, pest) => {
      const plot = state.beds[b][p];
      plot.crop = id; plot.growth = growth; plot.watered = watered; plot.weed = weed; plot.pest = pest;
    };
    plant(0, 0, 'pumpkin', 1, true, false, false);
    plant(0, 1, 'pumpkin', 0.85, true, false, false);
    plant(0, 2, 'corn', 1, true, false, false);
    plant(0, 3, 'tomato', 1, true, false, true);
    plant(1, 0, 'sunflower', 1, true, false, false);
    plant(1, 1, 'corn', 0.9, true, false, false);
    plant(1, 2, 'pumpkin', 0.7, true, false, false);
    plant(1, 3, 'lettuce', 1, true, false, false);
    plant(2, 0, 'tomato', 0.65, true, false, false);
    plant(2, 1, 'pumpkin', 1, true, false, false);
    plant(2, 2, 'radish', 1, true, false, false);
    plant(2, 3, 'sunflower', 0.45, true, true, false);
    const r = plotRect(0, 0);
    ui.mouseX = r.x + r.w / 2;
    ui.mouseY = r.y + r.h / 2;
    ui.hoverBed = 0;
    ui.hoverPlot = 0;
    return;
  }
  if (name === 'summary') {
    state = newGameState();
    state.day = TOTAL_DAYS + 1;
    state.coins = 268;
    state.earned = 231;
    state.harvested = 14;
    state.planted = 19;
    state.wateredCount = 42;
    state.weedsPulled = 9;
    state.pestsChased = 4;
    finishSeason(state);
    return;
  }
}

const params = new URLSearchParams(window.location.search);
const stage = params.get('stage');
if (stage) stageScene(stage);

// Wire up input.
canvas.addEventListener('click', (event) => {
  const pos = canvasPos(canvas, event);
  handleClick(state, ui, pos.x, pos.y);
});
canvas.addEventListener('mousemove', (event) => {
  const pos = canvasPos(canvas, event);
  updateHover(state, ui, pos.x, pos.y);
});
window.addEventListener('keydown', (event) => {
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(event.key)) event.preventDefault();
  handleKey(state, event);
});

// The animation loop. Growth is turn-based (per day), so the loop only animates.
function frame(t) {
  state.messageAge++;
  drawGame(ctx, state, ui, t || 0);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
