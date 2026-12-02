// state.js — the garden's state and rules: planting, watering, weeds, pests,
// overnight growth, weather, the shop and the season summary. No drawing here.
'use strict';

const BED_COUNT = 3;
const PLOTS_PER_BED = 4;
const WEED_CHANCE = 0.14;   // per empty or watered plot, each night
const PEST_CHANCE = 0.12;   // per ripe crop, each night
const WILT_PENALTY = 0.18;  // growth lost by a thirsty crop on a heatwave day

function emptyPlot() {
  return { crop: null, growth: 0, watered: false, weed: false, pest: false, justPlanted: false };
}

function newGameState() {
  const beds = [];
  for (let b = 0; b < BED_COUNT; b++) {
    const plots = [];
    for (let p = 0; p < PLOTS_PER_BED; p++) plots.push(emptyPlot());
    beds.push(plots);
  }
  return {
    screen: 'title', // title | play | pause | summary
    day: 1,
    coins: STARTING_COINS,
    earned: 0,
    harvested: 0,
    planted: 0,
    wateredCount: 0,
    weedsPulled: 0,
    pestsChased: 0,
    seeds: { radish: 3, lettuce: 2, sunflower: 1, tomato: 0, corn: 0, pumpkin: 0 },
    harvest: { radish: 0, lettuce: 0, sunflower: 0, tomato: 0, corn: 0, pumpkin: 0 },
    beds,
    tool: 'water', // plant | water | harvest | hoe
    selectedSeed: 'radish',
    weather: 'sunny',
    message: 'Welcome to Sunny Plot! Plant a seed to begin.',
    messageAge: 0,
    dayLog: [],
    lastNight: null, // overnight report shown after End Day
    score: 0,
    grade: '',
  };
}

function setMessage(state, text) {
  state.message = text;
  state.messageAge = 0;
}

function plotAt(state, bed, idx) {
  return state.beds[bed][idx];
}

function allPlots(state) {
  const out = [];
  for (let b = 0; b < BED_COUNT; b++) {
    for (let p = 0; p < PLOTS_PER_BED; p++) out.push(state.beds[b][p]);
  }
  return out;
}

// --- player actions (each returns true when something happened) ---

function plantSeed(state, bed, idx) {
  const plot = plotAt(state, bed, idx);
  const crop = CROPS[state.selectedSeed];
  if (plot.crop) { setMessage(state, 'That plot is already planted. Harvest it first!'); SoundFX.error(); return false; }
  if (plot.weed) { setMessage(state, 'Pull the weed first — use the hoe.'); SoundFX.error(); return false; }
  if ((state.seeds[crop.id] || 0) <= 0) {
    setMessage(state, 'No ' + crop.name + ' seeds left — buy more in the seed shop!');
    SoundFX.error();
    return false;
  }
  state.seeds[crop.id]--;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.watered = false;
  plot.pest = false;
  plot.justPlanted = true;
  state.planted++;
  setMessage(state, 'Planted ' + crop.name + '! Water it so it grows.');
  SoundFX.plant();
  return true;
}

function waterPlot(state, bed, idx) {
  const plot = plotAt(state, bed, idx);
  if (!plot.crop) { setMessage(state, 'Nothing to water here — plant a seed first.'); SoundFX.error(); return false; }
  if (plot.watered) { setMessage(state, 'Already watered today. It will drink overnight.'); return false; }
  plot.watered = true;
  plot.justPlanted = false;
  state.wateredCount++;
  setMessage(state, 'Splish splash! ' + CROPS[plot.crop].name + ' is watered and happy.');
  SoundFX.water();
  return true;
}

function harvestPlot(state, bed, idx) {
  const plot = plotAt(state, bed, idx);
  if (!plot.crop) { setMessage(state, 'Nothing to harvest here.'); SoundFX.error(); return false; }
  if (plot.growth < 1) {
    const crop = CROPS[plot.crop];
    setMessage(state, crop.name + ' is only ' + STAGE_NAMES[growthStage(plot.growth)] + ' — let it ripen first!');
    SoundFX.error();
    return false;
  }
  const crop = CROPS[plot.crop];
  let value = crop.sellPrice;
  if (plot.pest) value = Math.max(1, Math.round(value / 2));
  state.coins += value;
  state.earned += value;
  state.harvested++;
  state.harvest[crop.id]++;
  const wasPesty = plot.pest;
  state.beds[bed][idx] = emptyPlot();
  setMessage(state, 'Harvested ' + crop.name + ' for ' + value + ' coins!' + (wasPesty ? ' (Pests nibbled it — half price.)' : ''));
  SoundFX.harvest();
  setTimeout(() => SoundFX.coin(), 120);
  return true;
}

function hoePlot(state, bed, idx) {
  const plot = plotAt(state, bed, idx);
  if (plot.weed) {
    plot.weed = false;
    state.weedsPulled++;
    setMessage(state, 'Weed pulled! The soil can breathe again.');
    SoundFX.weed();
    return true;
  }
  if (plot.pest && plot.crop) {
    plot.pest = false;
    state.pestsChased++;
    setMessage(state, 'Pests chased off! Your ' + CROPS[plot.crop].name + ' is safe.');
    SoundFX.pest();
    return true;
  }
  if (!plot.crop) { setMessage(state, 'Nothing to clear here.'); SoundFX.error(); return false; }
  setMessage(state, 'This plot is clean already.');
  return false;
}

function applyTool(state, bed, idx) {
  if (state.tool === 'plant') return plantSeed(state, bed, idx);
  if (state.tool === 'water') return waterPlot(state, bed, idx);
  if (state.tool === 'harvest') return harvestPlot(state, bed, idx);
  return hoePlot(state, bed, idx);
}

function buySeeds(state, cropId, count) {
  const crop = CROPS[cropId];
  const n = count || 1;
  const cost = crop.seedPrice * n;
  if (state.coins < cost) {
    setMessage(state, 'Not enough coins for ' + n + ' × ' + crop.name + ' seed (' + cost + ' coins). Harvest something first!');
    SoundFX.error();
    return false;
  }
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + n;
  setMessage(state, 'Bought ' + n + ' × ' + crop.name + ' seed for ' + cost + ' coins.');
  SoundFX.coin();
  return true;
}

function selectSeed(state, cropId) {
  state.selectedSeed = cropId;
  state.tool = 'plant';
  setMessage(state, CROPS[cropId].name + ' seeds selected — click an empty plot to plant. (' + cropId + ' seeds: ' + (state.seeds[cropId] || 0) + ')');
  SoundFX.click();
}

// --- weather and overnight growth ---

function rollWeather(state) {
  const { index } = seasonOf(state.day);
  const r = Math.random();
  if (index === 1 && r < 0.22) return 'heat'; // summer heatwaves
  if (r < 0.28) return 'rain';
  if (r < 0.48) return 'cloudy';
  return 'sunny';
}

function endDay(state) {
  if (state.screen !== 'play') return;
  const log = [];
  const weather = state.weather;
  const { season, index } = seasonOf(state.day);
  let grew = 0;
  let wilted = 0;
  for (const plot of allPlots(state)) {
    if (!plot.crop) continue;
    const crop = CROPS[plot.crop];
    if (plot.watered || weather === 'rain') {
      let gain = (1 / crop.growDays) * seasonMultiplier(crop, state.day) * WEATHERS[weather].growth;
      if (plot.weed) gain *= 0.5;
      plot.growth = Math.min(1, plot.growth + gain);
      if (plot.growth >= 1) grew++;
    } else if (weather === 'heat') {
      plot.growth = Math.max(0, plot.growth - WILT_PENALTY);
      wilted++;
    }
    plot.watered = false;
    plot.justPlanted = false;
  }
  // Weeds creep in overnight.
  let newWeeds = 0;
  for (const plot of allPlots(state)) {
    if (!plot.weed && Math.random() < WEED_CHANCE) { plot.weed = true; newWeeds++; }
  }
  // Pests find ripe crops.
  let newPests = 0;
  for (const plot of allPlots(state)) {
    if (plot.crop && plot.growth >= 1 && !plot.pest && Math.random() < PEST_CHANCE) { plot.pest = true; newPests++; }
  }
  if (grew > 0) log.push(grew + (grew === 1 ? ' crop ripened' : ' crops ripened') + ' overnight.');
  if (wilted > 0) log.push(wilted + ' thirsty ' + (wilted === 1 ? 'crop wilted' : 'crops wilted') + ' in the heat!');
  if (newWeeds > 0) log.push(newWeeds + ' new ' + (newWeeds === 1 ? 'weed' : 'weeds') + ' sprouted.');
  if (newPests > 0) log.push('Pests found ' + newPests + ' ripe ' + (newPests === 1 ? 'crop' : 'crops') + '! Hoe them off.');
  if (weather === 'rain') log.push('Rain watered every bed for free.');
  if (log.length === 0) log.push('A quiet night in the garden.');

  state.day++;
  state.lastNight = { day: state.day - 1, season: season.name, lines: log };
  if (state.day > TOTAL_DAYS) {
    finishSeason(state);
    return;
  }
  const next = seasonOf(state.day);
  state.weather = rollWeather(state);
  state.dayLog = log;
  if (next.index !== index) {
    setMessage(state, 'A new season! Welcome to ' + next.season.name + ' — ' + next.season.name + ' crops grow best now.');
    SoundFX.season();
  } else {
    setMessage(state, 'Day ' + state.day + ' — ' + WEATHERS[state.weather].name + '. ' + WEATHERS[state.weather].blurb);
    SoundFX.newDay();
  }
}

function finishSeason(state) {
  state.screen = 'summary';
  const bonus = state.harvested * 2 + state.weedsPulled + state.pestsChased;
  state.score = state.coins + state.earned + bonus;
  state.grade = state.score >= 320 ? 'S — Master Gardener!' :
    state.score >= 240 ? 'A — Green Thumb!' :
    state.score >= 170 ? 'B — Budding Gardener' :
    state.score >= 100 ? 'C — Sprouting Gardener' : 'D — Keep Digging!';
  SoundFX.season();
}

// Ready-plot count, for the HUD and the title hint.
function readyCount(state) {
  return allPlots(state).filter((p) => p.crop && p.growth >= 1).length;
}

function plantedCount(state) {
  return allPlots(state).filter((p) => p.crop).length;
}
