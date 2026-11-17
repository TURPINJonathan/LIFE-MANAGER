import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const SRC =
  '/home/turpi/.cursor/projects/home-turpi-projects-LIFE-MANAGER/assets/c__Users_turpi_AppData_Roaming_Cursor_User_workspaceStorage_7d609caaa1d53e7c32b96488b7dacc92_images_image-b01d5574-4722-4cbb-9fd9-65f2541d1884.png';
const OUT_DIR = path.resolve('out');

fs.mkdirSync(OUT_DIR, { recursive: true });

const png = PNG.sync.read(fs.readFileSync(SRC));
const { width, height, data } = png;

function idx(x, y) {
  return (y * width + x) * 4;
}

function isBody(x, y) {
  if (x < 0 || y < 0 || x >= width || y >= height) return false;
  const i = idx(x, y);
  const r = data[i];
  const g = data[i + 1];
  const b = data[i + 2];
  const a = data[i + 3];
  if (a < 40) return false;
  // white-ish lines / background
  if (r > 210 && g > 210 && b > 210) return false;
  // pale background
  if (r > 240 && g > 240 && b > 240) return false;
  // red/dark muscle fill
  return r > 60 && r > g + 20 && r > b + 20;
}

function isSeparator(x, y) {
  if (x < 0 || y < 0 || x >= width || y >= height) return true;
  const i = idx(x, y);
  const r = data[i];
  const g = data[i + 1];
  const b = data[i + 2];
  const a = data[i + 3];
  if (a < 40) return true;
  // white internal lines
  if (r > 200 && g > 200 && b > 200) return true;
  return false;
}

// Find content bounding box, then split front/back at middle gap.
let minX = width;
let maxX = 0;
let minY = height;
let maxY = 0;
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    if (!isBody(x, y)) continue;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
}

// Find vertical gap between figures (column with fewest body pixels in middle third).
const midStart = Math.floor(minX + (maxX - minX) * 0.35);
const midEnd = Math.floor(minX + (maxX - minX) * 0.65);
let splitX = Math.floor((minX + maxX) / 2);
let bestScore = Infinity;
for (let x = midStart; x <= midEnd; x++) {
  let score = 0;
  for (let y = minY; y <= maxY; y++) {
    if (isBody(x, y)) score += 1;
  }
  if (score < bestScore) {
    bestScore = score;
    splitX = x;
  }
}

console.log({ width, height, minX, maxX, minY, maxY, splitX, bestScore });

function segmentHalf(x0, x1, label) {
  const visited = new Uint8Array(width * height);
  const regions = [];

  function key(x, y) {
    return y * width + x;
  }

  for (let y = minY; y <= maxY; y++) {
    for (let x = x0; x <= x1; x++) {
      if (!isBody(x, y) || isSeparator(x, y)) continue;
      const k = key(x, y);
      if (visited[k]) continue;

      // flood fill
      const stack = [[x, y]];
      visited[k] = 1;
      const pixels = [];
      let sx = 0;
      let sy = 0;
      while (stack.length) {
        const [cx, cy] = stack.pop();
        pixels.push([cx, cy]);
        sx += cx;
        sy += cy;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < x0 || nx > x1 || ny < minY || ny > maxY) continue;
          if (!isBody(nx, ny) || isSeparator(nx, ny)) continue;
          const nk = key(nx, ny);
          if (visited[nk]) continue;
          visited[nk] = 1;
          stack.push([nx, ny]);
        }
      }

      if (pixels.length < 80) continue; // noise
      regions.push({
        id: `${label}-${regions.length}`,
        count: pixels.length,
        cx: sx / pixels.length,
        cy: sy / pixels.length,
        pixels,
      });
    }
  }

  // Build contour for each region via marching / boundary walk on mask.
  function buildPath(pixels) {
    const set = new Set(pixels.map(([px, py]) => key(px, py)));
    // boundary edges as unit segments, then stitch
    const edges = new Map(); // "x1,y1->x2,y2" but we'll store undirected start->list

    function addEdge(ax, ay, bx, by) {
      const a = `${ax},${ay}`;
      const b = `${bx},${by}`;
      if (!edges.has(a)) edges.set(a, []);
      edges.get(a).push(b);
      if (!edges.has(b)) edges.set(b, []);
      edges.get(b).push(a);
    }

    for (const [px, py] of pixels) {
      // top
      if (!set.has(key(px, py - 1))) addEdge(px, py, px + 1, py);
      // bottom
      if (!set.has(key(px, py + 1))) addEdge(px + 1, py + 1, px, py + 1);
      // left
      if (!set.has(key(px - 1, py))) addEdge(px, py + 1, px, py);
      // right
      if (!set.has(key(px + 1, py))) addEdge(px + 1, py, px + 1, py + 1);
    }

    // walk longest loop
    let start = null;
    for (const [p, neigh] of edges) {
      if (neigh.length) {
        start = p;
        break;
      }
    }
    if (!start) return '';

    const used = new Set();
    const points = [];
    let current = start;
    let prev = null;
    let guard = 0;
    while (guard++ < 200000) {
      points.push(current.split(',').map(Number));
      const neigh = edges.get(current) || [];
      let next = null;
      for (const n of neigh) {
        const e1 = `${current}|${n}`;
        const e2 = `${n}|${current}`;
        if (used.has(e1) || used.has(e2)) continue;
        if (n === prev && neigh.filter((x) => {
          const a = `${current}|${x}`;
          const b = `${x}|${current}`;
          return !used.has(a) && !used.has(b);
        }).length > 1) continue;
        next = n;
        used.add(e1);
        used.add(e2);
        break;
      }
      if (!next) break;
      prev = current;
      current = next;
      if (current === start) break;
    }

    if (points.length < 3) return '';

    // simplify
    const simplified = simplify(points, 1.4);
    // shift to local origin for half
    const local = simplified.map(([px, py]) => [px - x0, py - minY]);
    let d = `M${local[0][0].toFixed(1)} ${local[0][1].toFixed(1)}`;
    for (let i = 1; i < local.length; i++) {
      d += `L${local[i][0].toFixed(1)} ${local[i][1].toFixed(1)}`;
    }
    d += 'Z';
    return d;
  }

  function simplify(pts, tol) {
    if (pts.length < 3) return pts;
    // Ramer-Douglas-Peucker
    function dist(p, a, b) {
      const [x, y] = p;
      const [x1, y1] = a;
      const [x2, y2] = b;
      const A = x - x1;
      const B = y - y1;
      const C = x2 - x1;
      const D = y2 - y1;
      const dot = A * C + B * D;
      const len = C * C + D * D || 1;
      let t = Math.max(0, Math.min(1, dot / len));
      const xx = x1 + t * C;
      const yy = y1 + t * D;
      const dx = x - xx;
      const dy = y - yy;
      return Math.sqrt(dx * dx + dy * dy);
    }
    function rdp(points) {
      let maxD = 0;
      let idx = 0;
      const end = points.length - 1;
      for (let i = 1; i < end; i++) {
        const d = dist(points[i], points[0], points[end]);
        if (d > maxD) {
          maxD = d;
          idx = i;
        }
      }
      if (maxD > tol) {
        const left = rdp(points.slice(0, idx + 1));
        const right = rdp(points.slice(idx));
        return left.slice(0, -1).concat(right);
      }
      return [points[0], points[end]];
    }
    return rdp(pts);
  }

  const out = regions.map((r) => ({
    id: r.id,
    count: r.count,
    cx: r.cx - x0,
    cy: r.cy - minY,
    d: buildPath(r.pixels),
  })).filter((r) => r.d);

  const vbW = x1 - x0 + 1;
  const vbH = maxY - minY + 1;
  const paths = out
    .map(
      (r) =>
        `<path id="${r.id}" data-cx="${r.cx.toFixed(1)}" data-cy="${r.cy.toFixed(1)}" data-count="${r.count}" d="${r.d}" fill="#8a1f1f" stroke="#fff" stroke-width="1"/>`,
    )
    .join('\n  ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vbW} ${vbH}">\n  ${paths}\n</svg>\n`;
  fs.writeFileSync(path.join(OUT_DIR, `${label}.svg`), svg);
  fs.writeFileSync(path.join(OUT_DIR, `${label}.json`), JSON.stringify({ vbW, vbH, regions: out }, null, 2));
  console.log(label, 'regions', out.length);
  return { vbW, vbH, regions: out };
}

const front = segmentHalf(minX, splitX - 1, 'front');
const back = segmentHalf(splitX + 1, maxX, 'back');

fs.writeFileSync(
  path.join(OUT_DIR, 'meta.json'),
  JSON.stringify({ width, height, minX, maxX, minY, maxY, splitX, front: front.regions.length, back: back.regions.length }, null, 2),
);
