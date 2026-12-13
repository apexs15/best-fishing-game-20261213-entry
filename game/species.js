// species.js — the sky-sea catalogue: 24 species, 4 skies, gear and contracts.
// One clear job: data only, no drawing and no game state.

export const RARITIES = [
  { id: 'common', label: 'Common', color: '#bfe8ff', mult: 1 },
  { id: 'uncommon', label: 'Uncommon', color: '#7dffb0', mult: 2 },
  { id: 'rare', label: 'Rare', color: '#54c8ff', mult: 4 },
  { id: 'epic', label: 'Epic', color: '#c792ff', mult: 8 },
  { id: 'legendary', label: 'Legendary', color: '#ffd94d', mult: 18 },
];

// kind picks the silhouette the art module draws; depth 0 shallow .. 2 deep;
// skies lists where the species swims (empty = every sky).
export const SPECIES = [
  { id: 'puffminnow', name: 'Puff Minnow', kind: 'minnow', rarity: 0, kg: [0.2, 0.9], coins: 6, depth: 0, skies: [], body: '#a8e6ff', fin: '#5fb8e8', glow: '#dff6ff' },
  { id: 'cloudguppy', name: 'Cloud Guppy', kind: 'guppy', rarity: 0, kg: [0.3, 1.2], coins: 8, depth: 0, skies: [], body: '#ffd9ec', fin: '#ff8fc7', glow: '#fff0f8' },
  { id: 'mistperch', name: 'Mist Perch', kind: 'perch', rarity: 0, kg: [0.8, 2.4], coins: 11, depth: 1, skies: [], body: '#b9d9c8', fin: '#5f9e7d', glow: '#eafff2' },
  { id: 'dawnskimmer', name: 'Dawn Skimmer', kind: 'skimmer', rarity: 0, kg: [0.5, 1.8], coins: 10, depth: 0, skies: [0, 3], body: '#ffb37a', fin: '#ff7a59', glow: '#ffe9d2' },
  { id: 'rainfin', name: 'Rainfin', kind: 'perch', rarity: 0, kg: [0.7, 2.1], coins: 12, depth: 1, skies: [2], body: '#7fb2e8', fin: '#3d6fb8', glow: '#d8ecff' },
  { id: 'pebblecarp', name: 'Pebble Carp', kind: 'carp', rarity: 0, kg: [1.5, 4.5], coins: 14, depth: 2, skies: [], body: '#d9c29a', fin: '#a8834f', glow: '#fff4dd' },
  { id: 'skykoi', name: 'Sky Koi', kind: 'koi', rarity: 1, kg: [1.2, 3.8], coins: 26, depth: 0, skies: [0, 3], body: '#fff3e0', fin: '#ff5a3c', glow: '#ffffff' },
  { id: 'violettetra', name: 'Violet Tetra', kind: 'tetra', rarity: 1, kg: [0.4, 1.4], coins: 24, depth: 1, skies: [1, 3], body: '#b18cff', fin: '#6a3df0', glow: '#e9deff' },
  { id: 'galebarb', name: 'Gale Barb', kind: 'barb', rarity: 1, kg: [1.0, 3.2], coins: 28, depth: 1, skies: [2], body: '#9fe8d8', fin: '#1fa88a', glow: '#e2fff7' },
  { id: 'embertetra', name: 'Ember Tetra', kind: 'tetra', rarity: 1, kg: [0.5, 1.6], coins: 27, depth: 0, skies: [3], body: '#ff9a3c', fin: '#d94f04', glow: '#ffe3c2' },
  { id: 'frostling', name: 'Frostling', kind: 'minnow', rarity: 1, kg: [0.6, 2.0], coins: 25, depth: 2, skies: [1], body: '#d8f6ff', fin: '#7ac8e8', glow: '#ffffff' },
  { id: 'brassbream', name: 'Brass Bream', kind: 'bream', rarity: 1, kg: [2.0, 5.5], coins: 32, depth: 2, skies: [], body: '#e8c15a', fin: '#9a7414', glow: '#fff2c4' },
  { id: 'auroratetra', name: 'Aurora Tetra', kind: 'tetra', rarity: 2, kg: [0.8, 2.6], coins: 55, depth: 1, skies: [1], body: '#3cffc8', fin: '#7a3cff', glow: '#d2fff0' },
  { id: 'stormeel', name: 'Storm Eel', kind: 'eel', rarity: 2, kg: [2.5, 7.0], coins: 64, depth: 2, skies: [2], body: '#4a5fd9', fin: '#ffd94d', glow: '#cdd8ff' },
  { id: 'sunfin', name: 'Sunfin Angelfish', kind: 'angel', rarity: 2, kg: [1.4, 4.2], coins: 58, depth: 0, skies: [0, 3], body: '#ffe14d', fin: '#ff8a00', glow: '#fff8d2' },
  { id: 'moonmanta', name: 'Moon Manta', kind: 'manta', rarity: 2, kg: [6, 16], coins: 78, depth: 1, skies: [1], body: '#8fa8e8', fin: '#44579e', glow: '#e6ecff' },
  { id: 'crystalpike', name: 'Crystal Pike', kind: 'pike', rarity: 2, kg: [3, 9], coins: 70, depth: 2, skies: [1, 2], body: '#c8f2ff', fin: '#3ca8d9', glow: '#ffffff' },
  { id: 'rosalind', name: 'Rosalind Ray', kind: 'manta', rarity: 2, kg: [5, 14], coins: 74, depth: 0, skies: [0, 3], body: '#ff9ecb', fin: '#c73c8a', glow: '#ffe6f4' },
  { id: 'thunderkoi', name: 'Thunder Koi', kind: 'koi', rarity: 3, kg: [4, 11], coins: 150, depth: 1, skies: [2], body: '#2c3e9e', fin: '#ffd94d', glow: '#fff3b0' },
  { id: 'nebulaangel', name: 'Nebula Angelfish', kind: 'angel', rarity: 3, kg: [3, 8], coins: 165, depth: 2, skies: [1, 3], body: '#5a2ca8', fin: '#ff5ad2', glow: '#f2dcff' },
  { id: 'cloudwhale', name: 'Cloud Whale Calf', kind: 'whale', rarity: 3, kg: [40, 120], coins: 220, depth: 2, skies: [], body: '#a8c8f0', fin: '#5a84c8', glow: '#eaf3ff' },
  { id: 'phoenixfin', name: 'Phoenixfin', kind: 'angel', rarity: 3, kg: [3.5, 9], coins: 180, depth: 0, skies: [0, 3], body: '#ff6a2c', fin: '#ffd94d', glow: '#ffe9c4' },
  { id: 'auroradragon', name: 'Aurora Dragonfish', kind: 'dragon', rarity: 4, kg: [12, 34], coins: 480, depth: 2, skies: [1], body: '#14d9a0', fin: '#b04dff', glow: '#d8fff2' },
  { id: 'leviathanyoung', name: 'Young Sky Leviathan', kind: 'dragon', rarity: 4, kg: [30, 90], coins: 650, depth: 2, skies: [2, 3], body: '#3a56c8', fin: '#ff5a3c', glow: '#ffd9d2' },
];

export const SKIES = [
  {
    id: 'dawn', name: 'Dawn Clouds', tag: 'pink light, calm cloudwater',
    top: '#3a2a6e', mid: '#c94f7c', low: '#ffb37a', sun: '#fff0c8',
    seaTop: '#ff9e7a', seaMid: '#c94f8a', seaDeep: '#4a2a7e', foam: '#fff0e0',
    cloud: '#ffd9e8', cloudShadow: '#b85a8a', aurora: 0, storm: 0, stars: 0.25,
  },
  {
    id: 'aurora', name: 'Aurora Night', tag: 'green rivers over a dark sea',
    top: '#04122e', mid: '#0a2a52', low: '#14506e', sun: '#eafff6',
    seaTop: '#128a7a', seaMid: '#0a4a6e', seaDeep: '#041a3e', foam: '#c8fff0',
    cloud: '#2a5a7e', cloudShadow: '#122e4e', aurora: 1, storm: 0, stars: 1,
  },
  {
    id: 'storm', name: 'Storm Reef', tag: 'lightning stirs the deep ones',
    top: '#0a1226', mid: '#24365e', low: '#3d5a8a', sun: '#cfe0ff',
    seaTop: '#2c6ea8', seaMid: '#173e6e', seaDeep: '#081a38', foam: '#e8f4ff',
    cloud: '#4a628a', cloudShadow: '#24365e', aurora: 0, storm: 1, stars: 0.1,
  },
  {
    id: 'sunset', name: 'Sunset Stratosphere', tag: 'magenta gold at the roof of the world',
    top: '#2e104e', mid: '#8a1e6e', low: '#ff7a3c', sun: '#ffe9a8',
    seaTop: '#ff8a5a', seaMid: '#a82a7e', seaDeep: '#38104e', foam: '#ffe9d8',
    cloud: '#ffb8d9', cloudShadow: '#8a3c7e', aurora: 0.35, storm: 0, stars: 0.5,
  },
];

// Gear tiers: each track has 4 levels, level 0 owned from the start.
// rod widens the safe tension zone and speeds the reel; lure lifts rarity;
// bait shortens the wait and widens the bite window.
export const GEAR = {
  rod: [
    { name: 'Bamboo Sky Rod', cost: 0, zone: 0.20, reel: 1.0, desc: 'Trusty bamboo, narrow safe zone' },
    { name: 'Carbon Cloud Rod', cost: 120, zone: 0.26, reel: 1.18, desc: 'Wider safe zone, faster reel' },
    { name: 'Aurora Glass Rod', cost: 340, zone: 0.33, reel: 1.38, desc: 'Forgiving line, swift winch' },
    { name: 'Leviathan Bone Rod', cost: 900, zone: 0.42, reel: 1.65, desc: 'Huge safe zone, boss-grade reel' },
  ],
  lure: [
    { name: 'Tin Spoon Lure', cost: 0, rarity: 0, desc: 'Common fish love it' },
    { name: 'Prism Lure', cost: 100, rarity: 0.7, desc: 'Rarer fish notice the flash' },
    { name: 'Aurora Silk Lure', cost: 300, rarity: 1.5, desc: 'Epic shadows rise to it' },
    { name: 'Starfall Lure', cost: 800, rarity: 2.6, desc: 'Legendary fish cannot resist' },
  ],
  bait: [
    { name: 'Cloud Crumbs', cost: 0, wait: 1.0, bite: 0.85, desc: 'Slow bite, tight window' },
    { name: 'Glow Plankton', cost: 80, wait: 0.78, bite: 1.05, desc: 'Quicker bites, wider window' },
    { name: 'Storm Shrimp', cost: 240, wait: 0.58, bite: 1.3, desc: 'Fish rush in, generous window' },
    { name: 'Moon Nectar', cost: 650, wait: 0.4, bite: 1.6, desc: 'Near-instant bites, huge window' },
  ],
};

export const CONTRACTS = [
  { id: 'c1', name: 'Harbour Order', goal: 'Catch 5 fish', kind: 'catch', need: 5, reward: 90 },
  { id: 'c2', name: 'Rare Taste', goal: 'Catch 2 Rare or better', kind: 'rare', need: 2, reward: 160 },
  { id: 'c3', name: 'Heavy Haul', goal: 'Land 25 kg total', kind: 'kg', need: 25, reward: 200 },
  { id: 'c4', name: 'Sky Tour', goal: 'Catch in 3 different skies', kind: 'skies', need: 3, reward: 180 },
  { id: 'c5', name: 'Combo Captain', goal: 'Reach a x4 combo', kind: 'combo', need: 4, reward: 220 },
  { id: 'c6', name: 'Deep Diver', goal: 'Catch 3 deep fish', kind: 'deep', need: 3, reward: 170 },
];

export const MODES = [
  { id: 'endless', name: 'Endless Drift', desc: 'Fish the cloudwater, fill the journal, beat the Leviathan' },
  { id: 'blitz', name: '90s Blitz', desc: '90 seconds: most coins wins, combo pays double' },
  { id: 'contract', name: 'Contract Run', desc: 'Finish 3 harbour contracts before your luck runs out' },
];
