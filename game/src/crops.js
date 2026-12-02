// crops.js — the plants, seasons and weather of Sunny Plot.
// Every crop is an original design: its own name, palette, shape, schedule and price.
'use strict';

const SEASONS = [
  { name: 'Spring', days: 5, skyTop: '#bfe8ff', skyBottom: '#eafaf0', grass: '#7cc46a', hill: '#8fd07e', leaf: '#5da24e', accent: '#ff9ecf', label: 'SPRING' },
  { name: 'Summer', days: 5, skyTop: '#8fd4ff', skyBottom: '#fff3c4', grass: '#5fb84f', hill: '#79c95f', leaf: '#3f8f3a', accent: '#ffcf3f', label: 'SUMMER' },
  { name: 'Autumn', days: 5, skyTop: '#ffd9a0', skyBottom: '#ffeecf', grass: '#c9a44a', hill: '#d8b25e', leaf: '#b07a2e', accent: '#ff7a3f', label: 'AUTUMN' },
];

const DAYS_PER_SEASON = 5;
const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON; // 15 days: a full garden year
const STARTING_COINS = 40;

// growDays: days of watering needed to ripen. likedSeason grows 1.5x, other seasons 0.7x.
const CROPS = {
  radish: {
    id: 'radish', name: 'Radish', key: '1', seedPrice: 3, sellPrice: 8, growDays: 2,
    likedSeason: 0, blurb: 'Quick and crunchy. Loves spring.',
    sprout: '#7ed957', leaf: '#3f9e4d', fruit: '#e84a5f', fruitShape: 'root',
  },
  lettuce: {
    id: 'lettuce', name: 'Lettuce', key: '2', seedPrice: 4, sellPrice: 10, growDays: 2,
    likedSeason: 0, blurb: 'Leafy and fast. Loves spring.',
    sprout: '#9be15d', leaf: '#5cb85c', fruit: '#8fd14f', fruitShape: 'leaves',
  },
  sunflower: {
    id: 'sunflower', name: 'Sunflower', key: '3', seedPrice: 6, sellPrice: 16, growDays: 3,
    likedSeason: 1, blurb: 'Tall, sunny and proud. Loves summer.',
    sprout: '#7ed957', leaf: '#3f9e4d', fruit: '#ffc93f', fruitShape: 'flower',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', key: '4', seedPrice: 8, sellPrice: 22, growDays: 4,
    likedSeason: 1, blurb: 'Juicy red globes. Loves summer.',
    sprout: '#7ed957', leaf: '#2f7d3a', fruit: '#ef3b4c', fruitShape: 'round',
  },
  corn: {
    id: 'corn', name: 'Corn', key: '5', seedPrice: 9, sellPrice: 26, growDays: 5,
    likedSeason: 1, blurb: 'Tall golden stalks. Loves summer.',
    sprout: '#8fd14f', leaf: '#4a9e3f', fruit: '#ffd23f', fruitShape: 'cob',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', key: '6', seedPrice: 12, sellPrice: 38, growDays: 6,
    likedSeason: 2, blurb: 'Slow, big and worth it. Loves autumn.',
    sprout: '#7ed957', leaf: '#2f7d3a', fruit: '#ff8c1a', fruitShape: 'pumpkin',
  },
};

const CROP_LIST = ['radish', 'lettuce', 'sunflower', 'tomato', 'corn', 'pumpkin'];

const WEATHERS = {
  sunny: { name: 'Sunny', icon: '☀', growth: 1.0, blurb: 'A bright day. Crops grow as usual.' },
  rain: { name: 'Rainy', icon: '☂', growth: 1.0, blurb: 'Rain waters every bed for free!' },
  cloudy: { name: 'Cloudy', icon: '☁', growth: 0.75, blurb: 'Grey skies. Crops grow a little slower.' },
  heat: { name: 'Heatwave', icon: '♨', growth: 1.25, blurb: 'Scorching sun! Crops grow fast but thirsty beds wilt.' },
};

// Growth stage shown for a crop at progress 0..1 (0 = just sown).
function growthStage(progress) {
  if (progress <= 0) return 0; // seed
  if (progress < 0.34) return 1; // sprout
  if (progress < 0.67) return 2; // young plant
  if (progress < 1) return 3; // growing, fruit forming
  return 4; // ripe and ready
}

const STAGE_NAMES = ['Seed', 'Sprout', 'Young', 'Growing', 'Ready!'];

// Which season index a day number (1-based) belongs to, and the day inside it.
function seasonOf(day) {
  const idx = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return { season: SEASONS[idx], index: idx, dayInSeason: day - idx * DAYS_PER_SEASON };
}

// Season growth multiplier for a crop on a given day.
function seasonMultiplier(crop, day) {
  const { index } = seasonOf(day);
  return crop.likedSeason === index ? 1.5 : 0.7;
}

function seasonName(day) {
  return seasonOf(day).season.name;
}
