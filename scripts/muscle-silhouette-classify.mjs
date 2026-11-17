import fs from 'node:fs';
import path from 'node:path';

const front = JSON.parse(fs.readFileSync('out/front.json', 'utf8'));
const back = JSON.parse(fs.readFileSync('out/back.json', 'utf8'));

function classifyFront(r, vbW, vbH) {
  const x = r.cx / vbW;
  const y = r.cy / vbH;
  const n = r.count;

  // hair / tiny head fragments
  if (y < 0.06) return null;
  // head
  if (y < 0.22 && x > 0.28 && x < 0.72 && n > 2000) return null;
  // hands (outer mid)
  if (y > 0.45 && y < 0.65 && (x < 0.18 || x > 0.82)) return null;

  // shoulders
  if (y > 0.18 && y < 0.32 && (x < 0.35 || x > 0.65) && n > 700) return 'shoulders';
  // pecs
  if (y > 0.22 && y < 0.36 && x > 0.28 && x < 0.72 && n > 1500) return 'chest';
  // biceps
  if (y > 0.28 && y < 0.42 && (x < 0.32 || x > 0.68) && n > 800 && n < 2000) return 'biceps';
  // abs pack (center torso)
  if (y > 0.30 && y < 0.48 && x > 0.35 && x < 0.65 && n < 900) return 'core';
  // lower abs / pelvis
  if (y > 0.42 && y < 0.55 && x > 0.35 && x < 0.65 && n > 1500) return 'core';
  // obliques
  if (y > 0.32 && y < 0.48 && ((x > 0.22 && x < 0.40) || (x > 0.60 && x < 0.78)) && n > 1000) return 'obliques';
  // forearms / lower arms
  if (y > 0.38 && y < 0.55 && (x < 0.30 || x > 0.70)) return 'forearms';
  // traps near neck sides after head filtered
  if (y > 0.12 && y < 0.22 && ((x > 0.22 && x < 0.40) || (x > 0.60 && x < 0.78))) return 'traps';

  // adductors / inner upper leg
  if (y > 0.48 && y < 0.58 && ((x > 0.25 && x < 0.40) || (x > 0.60 && x < 0.75)) && n < 800) return 'quads';
  // quads mid
  if (y > 0.52 && y < 0.72 && x > 0.25 && x < 0.75 && n > 500 && n < 2500) return 'quads';
  // calves / shins large
  if (y > 0.68 && n > 3000) return 'calves';
  if (y > 0.72 && x > 0.2 && x < 0.8) return 'calves';

  return null;
}

function classifyBack(r, vbW, vbH) {
  const x = r.cx / vbW;
  const y = r.cy / vbH;
  const n = r.count;

  if (y < 0.06) return null; // hair
  if (y < 0.20 && x > 0.35 && x < 0.65 && n > 1500) return null; // head

  // traps diamond
  if (y > 0.18 && y < 0.32 && x > 0.35 && x < 0.65 && n > 1500) return 'traps';
  // rear delts
  if (y > 0.18 && y < 0.32 && (x < 0.38 || x > 0.62) && n > 700 && n < 1500) return 'shoulders';
  // upper arm / rear deltoid alternate
  if (y > 0.22 && y < 0.36 && (x < 0.42 || x > 0.58) && n > 700 && n < 1200) return 'shoulders';
  // triceps large outer mid
  if (y > 0.35 && y < 0.55 && (x < 0.30 || x > 0.70) && n > 3000) return 'triceps';
  // lats
  if (y > 0.28 && y < 0.45 && ((x > 0.25 && x < 0.45) || (x > 0.55 && x < 0.75)) && n > 1500) return 'back';
  // lower back columns
  if (y > 0.40 && y < 0.50 && x > 0.40 && x < 0.60 && n > 600 && n < 1200) return 'lower_back';
  // glutes
  if (y > 0.48 && y < 0.60 && x > 0.30 && x < 0.70 && n > 2500) return 'glutes';
  // hamstrings
  if (y > 0.58 && y < 0.78 && x > 0.28 && x < 0.72 && n > 700 && n < 2000) return 'hamstrings';
  // calves
  if (y > 0.78 && x > 0.25 && x < 0.75) return 'calves';
  // forearms back
  if (y > 0.55 && y < 0.75 && (x < 0.28 || x > 0.72)) return 'forearms';
  // mid back traps continuation / upper lats already covered

  // leftover mid-back between lats
  if (y > 0.35 && y < 0.48 && x > 0.42 && x < 0.58) return 'lower_back';

  return null;
}

function pack(data, classify, side) {
  const zones = [];
  const skipped = [];
  for (const r of data.regions) {
    const group = classify(r, data.vbW, data.vbH);
    if (!group) {
      skipped.push({ id: r.id, cx: r.cx, cy: r.cy, n: r.count });
      // keep decorative non-interactive pieces for silhouette continuity
      zones.push({
        id: r.id,
        group: null,
        d: r.d,
        cx: Number(r.cx.toFixed(1)),
        cy: Number(r.cy.toFixed(1)),
      });
      continue;
    }
    zones.push({
      id: r.id,
      group,
      d: r.d,
      cx: Number(r.cx.toFixed(1)),
      cy: Number(r.cy.toFixed(1)),
    });
  }
  console.log(side, 'interactive', zones.filter((z) => z.group).length, 'decor', skipped.length);
  console.log(
    'groups',
    [...new Set(zones.filter((z) => z.group).map((z) => z.group))].sort().join(', '),
  );
  return { viewBox: [0, 0, data.vbW, data.vbH], zones };
}

const frontPacked = pack(front, classifyFront, 'front');
const backPacked = pack(back, classifyBack, 'back');

// Manual overrides from centroid inspection
const frontOverrides = {
  'front-9': 'shoulders',
  'front-10': 'shoulders',
  'front-11': 'chest',
  'front-12': 'chest',
  'front-13': 'biceps',
  'front-14': 'biceps',
  'front-17': 'obliques',
  'front-18': 'obliques',
  'front-19': 'core',
  'front-20': 'core',
  'front-21': 'core',
  'front-22': 'core',
  'front-26': 'core',
  'front-27': 'core',
  'front-23': 'forearms',
  'front-24': 'forearms',
  'front-28': 'forearms',
  'front-29': 'forearms',
  'front-30': 'forearms',
  'front-31': 'forearms',
  'front-33': 'forearms',
  'front-34': 'forearms',
  'front-15': 'forearms',
  'front-16': 'forearms',
  'front-25': 'forearms',
  'front-32': 'core',
  'front-35': 'quads',
  'front-36': 'quads',
  'front-37': 'quads',
  'front-38': 'quads',
  'front-43': 'quads',
  'front-44': 'quads',
  'front-45': 'quads',
  'front-46': 'quads',
  'front-39': 'calves',
  'front-40': 'calves',
  'front-41': null, // hands
  'front-42': null,
  'front-8': null, // head
};

const backOverrides = {
  'back-7': null, // head
  'back-8': 'traps',
  'back-9': 'traps',
  'back-10': 'shoulders',
  'back-11': 'shoulders',
  'back-12': 'shoulders',
  'back-13': 'shoulders',
  'back-14': 'triceps',
  'back-15': 'triceps',
  'back-16': 'back',
  'back-17': 'back',
  'back-18': 'lower_back',
  'back-19': 'lower_back',
  'back-20': 'back',
  'back-21': 'back',
  'back-22': 'glutes',
  'back-23': 'glutes',
  'back-24': 'hamstrings',
  'back-25': 'hamstrings',
  'back-26': 'hamstrings',
  'back-27': 'hamstrings',
  'back-28': 'hamstrings',
  'back-29': 'hamstrings',
  'back-30': 'calves',
  'back-31': 'calves',
  'back-32': 'calves',
  'back-33': 'calves',
  'back-34': 'calves',
  'back-35': 'calves',
  'back-36': 'calves',
  'back-37': 'calves',
};

function applyOverrides(packed, overrides) {
  for (const z of packed.zones) {
    if (Object.prototype.hasOwnProperty.call(overrides, z.id)) {
      z.group = overrides[z.id];
    }
  }
  // drop hair fragments (very top tiny)
  packed.zones = packed.zones.filter((z) => {
    if (z.group != null) return true;
    // keep head/hands for silhouette fill
    return z.cy > 20;
  });
}

applyOverrides(frontPacked, frontOverrides);
applyOverrides(backPacked, backOverrides);

const labels = {
  chest: 'Pectoraux',
  traps: 'Trapèzes',
  back: 'Dorsaux',
  lower_back: 'Lombaires',
  shoulders: 'Épaules',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Avant-bras',
  core: 'Abdos',
  obliques: 'Obliques',
  quads: 'Quadriceps',
  hamstrings: 'Ischio-jambiers',
  glutes: 'Fessiers',
  calves: 'Mollets',
};

function toTsLiteral(packed) {
  const lines = packed.zones.map((z) => {
    const group = z.group == null ? 'null' : `'${z.group}'`;
    const label = z.group ? labels[z.group] : '';
    return `  { id: '${z.id}', group: ${group}, label: '${label}', d: '${z.d}' },`;
  });
  return `{\n  viewBox: '${packed.viewBox.join(' ')}',\n  zones: [\n${lines.join('\n')}\n  ],\n}`;
}

const ts = `/* eslint-disable */\n/** Auto-généré depuis la silhouette de référence (segment.mjs + classify.mjs). */\nimport type { MuscleGroup } from '@app-types';\n\nexport type MuscleZone = {\n  id: string;\n  group: MuscleGroup | null;\n  label: string;\n  d: string;\n};\n\nexport type MuscleSilhouetteMap = {\n  viewBox: string;\n  zones: MuscleZone[];\n};\n\nexport const FRONT_MUSCLE_MAP: MuscleSilhouetteMap = ${toTsLiteral(frontPacked)};\n\nexport const BACK_MUSCLE_MAP: MuscleSilhouetteMap = ${toTsLiteral(backPacked)};\n`;

const dest = path.resolve('../../front/app/modules/sport/muscle-silhouette.maps.ts');
fs.writeFileSync(dest, ts);
fs.writeFileSync('out/classified.json', JSON.stringify({ front: frontPacked, back: backPacked }, null, 2));
console.log('wrote', dest);
console.log(
  'front groups',
  [...new Set(frontPacked.zones.map((z) => z.group).filter(Boolean))].sort(),
);
console.log(
  'back groups',
  [...new Set(backPacked.zones.map((z) => z.group).filter(Boolean))].sort(),
);
