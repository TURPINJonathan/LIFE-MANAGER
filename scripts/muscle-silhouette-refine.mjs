import fs from 'node:fs';
import path from 'node:path';

const classified = JSON.parse(fs.readFileSync('out/classified.json', 'utf8'));

function trimMap(packed) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  // parse path roughly for bounds via M/L numbers
  for (const z of packed.zones) {
    const nums = z.d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
    for (let i = 0; i < nums.length; i += 2) {
      minX = Math.min(minX, nums[i]);
      maxX = Math.max(maxX, nums[i]);
      minY = Math.min(minY, nums[i + 1]);
      maxY = Math.max(maxY, nums[i + 1]);
    }
  }

  const pad = 4;
  minX = Math.floor(minX) - pad;
  minY = Math.floor(minY) - pad;
  maxX = Math.ceil(maxX) + pad;
  maxY = Math.ceil(maxY) + pad;

  function shiftD(d) {
    return d.replace(/([ML])(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, (_, cmd, x, y) => {
      return `${cmd}${(Number(x) - minX).toFixed(1)} ${(Number(y) - minY).toFixed(1)}`;
    });
  }

  return {
    viewBox: [0, 0, maxX - minX, maxY - minY],
    zones: packed.zones.map((z) => ({ ...z, d: shiftD(z.d) })),
  };
}

// Fix back: back-20/21 were small mid pieces near lats — keep as back.
// Remove stray if any zone is far left of main body cluster.
function dropOutliers(packed) {
  const interactive = packed.zones.filter((z) => z.group);
  if (!interactive.length) return packed;
  const cxs = interactive.map((z) => {
    const m = z.d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [0];
    // approximate cx from first point
    return m[0];
  });
  // use zone metadata from classified if present - recompute from path bbox center
  const centers = packed.zones.map((z) => {
    const nums = z.d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
    let sx = 0;
    let sy = 0;
    let n = 0;
    for (let i = 0; i < nums.length; i += 2) {
      sx += nums[i];
      sy += nums[i + 1];
      n += 1;
    }
    return { z, cx: sx / n, cy: sy / n };
  });
  const body = centers.filter((c) => c.z.group);
  const meanX = body.reduce((s, c) => s + c.cx, 0) / body.length;
  const filtered = centers
    .filter((c) => {
      // keep decor always if near body; drop decor far away
      if (Math.abs(c.cx - meanX) > 220 && !c.z.group) return false;
      return true;
    })
    .map((c) => c.z);
  return { ...packed, zones: filtered };
}

let front = trimMap(dropOutliers(classified.front));
let back = trimMap(dropOutliers(classified.back));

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

const ts = `/* eslint-disable */\n/** Auto-généré depuis la silhouette de référence (segment → classify → refine). */\nimport type { MuscleGroup } from '@app-types';\n\nexport type MuscleZone = {\n  id: string;\n  group: MuscleGroup | null;\n  label: string;\n  d: string;\n};\n\nexport type MuscleSilhouetteMap = {\n  viewBox: string;\n  zones: MuscleZone[];\n};\n\nexport const FRONT_MUSCLE_MAP: MuscleSilhouetteMap = ${toTsLiteral(front)};\n\nexport const BACK_MUSCLE_MAP: MuscleSilhouetteMap = ${toTsLiteral(back)};\n`;

fs.writeFileSync(path.resolve('../../front/app/modules/sport/muscle-silhouette.maps.ts'), ts);

function previewSvg(packed) {
  const colors = {
    chest: '#e74c3c',
    traps: '#9b59b6',
    back: '#2980b9',
    lower_back: '#3498db',
    shoulders: '#f39c12',
    biceps: '#e67e22',
    triceps: '#d35400',
    forearms: '#b9770e',
    core: '#1abc9c',
    obliques: '#16a085',
    quads: '#27ae60',
    hamstrings: '#2ecc71',
    glutes: '#8e44ad',
    calves: '#1e8449',
    null: '#7f1d1d',
  };
  const [,, w, h] = packed.viewBox;
  const paths = packed.zones
    .map(
      (z) =>
        `<path d="${z.d}" fill="${colors[z.group]}" stroke="#fff" stroke-width="1"><title>${z.id} ${z.group || 'decor'}</title></path>`,
    )
    .join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="260" height="${Math.round((260 * h) / w)}">${paths}</svg>`;
}

const html = `<!doctype html><html><body style="margin:0;background:#111;display:flex;gap:32px;justify-content:center;padding:24px;align-items:flex-end">${previewSvg(front)}${previewSvg(back)}</body></html>`;
fs.writeFileSync('out/preview.html', html);
fs.writeFileSync(
  path.resolve('../../front/app/modules/sport/assets/muscle-silhouette-preview.html'),
  html,
);
console.log('front vb', front.viewBox, 'zones', front.zones.length);
console.log('back vb', back.viewBox, 'zones', back.zones.length);
