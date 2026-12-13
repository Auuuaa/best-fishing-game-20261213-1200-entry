// species.js — the ten fish of Lake Vesper. Each carries its own body plan
// (shape ratios), colours, pattern, size range, coin value, fight strength,
// and where and when it feeds. render-fish.js draws exactly what is named here.

export const SPECIES = [
  { id: 'glass-minnow', name: 'Glass Minnow', latin: 'the see-through shoaler',
    top: '#9fd8e8', belly: '#eaf7fb', accent: '#5fb6d6', pattern: 'plain',
    depth: 0.20, tail: 'fork', snout: 0.9, kg: [0.05, 0.3], cm: [9, 16],
    coinsPerKg: 26, fight: 0.25, rarity: 1.0, spots: [0, 1], phases: [0, 1, 2],
    note: 'You can watch its heart tick through its ribs.' },
  { id: 'sunperch', name: 'Sunperch', latin: 'the dawn brawler',
    top: '#e8a33d', belly: '#ffe3a8', accent: '#8a4d16', pattern: 'bars',
    depth: 0.42, tail: 'round', snout: 0.7, kg: [0.2, 0.9], cm: [16, 28],
    coinsPerKg: 34, fight: 0.45, rarity: 0.95, spots: [0, 1], phases: [0, 1],
    note: 'Striped like a sunrise, temper to match.' },
  { id: 'copper-bream', name: 'Copper Bream', latin: 'the dockside coin',
    top: '#b06a35', belly: '#f2c184', accent: '#6e3c17', pattern: 'scales',
    depth: 0.5, tail: 'fork', snout: 0.65, kg: [0.4, 1.6], cm: [22, 38],
    coinsPerKg: 30, fight: 0.5, rarity: 0.9, spots: [0, 1], phases: [1, 2],
    note: 'Old dock hands swear it spends like money.' },
  { id: 'ember-trout', name: 'Ember Trout', latin: 'the lake namesake',
    top: '#3f6d5e', belly: '#ff9a4d', accent: '#26332c', pattern: 'spots',
    depth: 0.3, tail: 'square', snout: 0.95, kg: [0.5, 2.8], cm: [28, 52],
    coinsPerKg: 55, fight: 0.8, rarity: 0.62, spots: [1, 2], phases: [0, 2],
    note: 'Its belly glows like a banked coal at dusk.' },
  { id: 'reed-pike', name: 'Reed Pike', latin: 'the shallows ambush',
    top: '#4c7a3a', belly: '#d9e6a8', accent: '#2c4a20', pattern: 'mottle',
    depth: 0.22, tail: 'fork', snout: 1.5, kg: [0.8, 4.2], cm: [42, 78],
    coinsPerKg: 48, fight: 0.95, rarity: 0.5, spots: [1], phases: [0, 1, 2],
    note: 'All jaw. It hits the lure like a slammed door.' },
  { id: 'frost-char', name: 'Frost Char', latin: 'the deep cold one',
    top: '#33506e', belly: '#cfe6f5', accent: '#16283c', pattern: 'spots',
    depth: 0.32, tail: 'fork', snout: 0.9, kg: [0.6, 3.0], cm: [30, 55],
    coinsPerKg: 62, fight: 0.85, rarity: 0.45, spots: [2], phases: [1, 3],
    note: 'Lives where the spring water never warms.' },
  { id: 'cinder-koi', name: 'Cinder Koi', latin: 'the lucky ash',
    top: '#e8e2d4', belly: '#fffaf0', accent: '#d94f2a', pattern: 'patches',
    depth: 0.38, tail: 'flow', snout: 0.7, kg: [0.7, 3.4], cm: [34, 60],
    coinsPerKg: 80, fight: 0.7, rarity: 0.34, spots: [0, 1], phases: [1, 2],
    note: 'Released by a monk a century ago. Still lucky.' },
  { id: 'lantern-eel', name: 'Lantern Eel', latin: 'the night ribbon',
    top: '#2c3a5e', belly: '#7fd8c8', accent: '#ffe98a', pattern: 'glowline',
    depth: 0.14, tail: 'point', snout: 1.1, kg: [0.4, 1.9], cm: [48, 92],
    coinsPerKg: 95, fight: 1.0, rarity: 0.3, spots: [1, 2], phases: [3],
    note: 'It carries its own light down the dark water.' },
  { id: 'mooncatfish', name: 'Mooncatfish', latin: 'the whiskered moon',
    top: '#4a4468', belly: '#c9c2e0', accent: '#2a2544', pattern: 'plain',
    depth: 0.36, tail: 'round', snout: 0.8, kg: [1.2, 6.5], cm: [44, 88],
    coinsPerKg: 70, fight: 1.15, rarity: 0.36, spots: [0, 2], phases: [2, 3],
    note: 'Whiskers first, questions later. Mostly at night.' },
  { id: 'vesper-sturgeon', name: 'Vesper Sturgeon', latin: 'the lake legend',
    top: '#5e5a4a', belly: '#d8d2b8', accent: '#33301f', pattern: 'scutes',
    depth: 0.26, tail: 'shark', snout: 1.35, kg: [6, 18], cm: [110, 190],
    coinsPerKg: 60, fight: 1.6, rarity: 0.07, spots: [2], phases: [2, 3],
    note: 'Older than the dock. Older than the village.' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Weighted pick of what is feeding at a spot in a phase. Gear bends the
// table: a better lure and the right bait pull rarer fish up the list.
export function pickSpecies(rng, spotIndex, phaseIndex, gear, baitId) {
  const pool = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(spotIndex)) continue;
    let w = sp.rarity;
    if (sp.phases.includes(phaseIndex)) w *= 2.6; else w *= 0.12;
    if (sp.rarity < 0.5) w *= 1 + gear.lure * 0.55;
    if (baitId === 'ember-grub' && (sp.id === 'ember-trout' || sp.id === 'sunperch')) w *= 2.2;
    if (baitId === 'moonmoth' && phaseIndex === 3) w *= 2.4;
    if (gear.lantern && phaseIndex === 3 && sp.rarity < 0.5) w *= 1.8;
    pool.push([sp, w]);
  }
  let total = 0;
  for (const [, w] of pool) total += w;
  let roll = rng() * total;
  for (const [sp, w] of pool) { roll -= w; if (roll <= 0) return sp; }
  return pool[pool.length - 1][0];
}

// Roll one individual's size. Big-for-its-kind fish pay a record premium.
export function rollCatch(rng, sp) {
  const t = Math.pow(rng(), 1.6);            // most are modest, few are giants
  const kg = sp.kg[0] + (sp.kg[1] - sp.kg[0]) * t;
  const cm = sp.cm[0] + (sp.cm[1] - sp.cm[0]) * Math.min(1, t * 1.08);
  const coins = Math.max(2, Math.round(kg * sp.coinsPerKg * (0.85 + t * 0.7)));
  return { speciesId: sp.id, kg: Math.round(kg * 100) / 100, cm: Math.round(cm), coins, trophy: t > 0.86 };
}
