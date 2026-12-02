// Static, seamless relief tiles. Only the small foreground thread changes while dragging.
let materials: { cork: string; paper: string; linen: string } | undefined;

function random(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function material(kind: "cork" | "paper" | "linen") {
  const size = 384;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "none";
  const rand = random(612 + kind.length * 31);
  const pixels = ctx.createImageData(size, size);
  const grid = 54;
  const grains = Array.from({ length: grid * grid }, () => ({
    x: rand(), y: rand(), tone: (rand() - 0.5) * 23,
  }));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const noise = (rand() + rand() - 1) * 12;
      if (kind === "cork") {
        const u = x / size * grid, v = y / size * grid;
        const gx = Math.floor(u), gy = Math.floor(v);
        let nearest = Infinity, second = Infinity, tone = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const g = grains[((gy + dy + grid) % grid) * grid + (gx + dx + grid) % grid];
            const a = gx + dx + g.x - u, b = gy + dy + g.y - v;
            const distance = a * a + b * b;
            if (distance < nearest) {
              second = nearest;
              nearest = distance;
              tone = g.tone + 5 * (a + b);
            } else if (distance < second) second = distance;
          }
        }
        const seam = Math.max(0, 1 - (second - nearest) * 9) * 7;
        const flake = noise + tone - seam + (rand() < 0.008 ? -29 : 0);
        pixels.data.set([208 + flake, 175 + flake * 0.93, 133 + flake * 0.81, 255], i);
      } else {
        const weave = kind === "linen" ? Math.sin(x * Math.PI / 2) * 10
          + Math.cos(y * Math.PI / 2) * (4 + 4 * Math.cos(x * Math.PI / 4)) : 0;
        const pigment = noise * 0.48 + weave;
        pixels.data.set([pigment < 0 ? 46 : 255, pigment < 0 ? 35 : 251,
          pigment < 0 ? 21 : 232, Math.min(65, Math.abs(pigment) * 3)], i);
      }
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const cork = kind === "cork";
  for (let i = 0; i < (cork ? 420 : 270); i++) {
    const x = rand() * size, y = rand() * size;
    const length = (cork ? 1 : 3) + rand() * (cork ? 5 : 14);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + length * 0.4, y - rand() * 2, x + length, y + rand() * 3 - 1.5);
    ctx.lineWidth = 0.35 + rand() * 0.55;
    ctx.strokeStyle = rand() > 0.42 ? "rgba(57,36,16,.16)" : "rgba(255,249,221,.38)";
    ctx.stroke();
  }
  return `url("${canvas.toDataURL("image/png")}")`;
}

export function getMaterials() {
  materials ??= { cork: material("cork"), linen: material("linen"), paper: material("paper") };
  return materials;
}

// A little engraved contour plate. Each level follows the same terrain as the river.
function riverX(y: number) {
  return 121 + Math.sin(y / 29 + 1.2) * 34 + Math.sin(y / 14) * 11;
}

function elevation(x: number, y: number) {
  const bend = riverX(y);
  return Math.abs(x - bend) * 0.61 + 6 * Math.sin(x / 13 + y / 21)
    + 5 * Math.cos(y / 16 - x / 17) + 14 * Math.sin(x / 37 - y / 40);
}

function contours() {
  const step = 4, cols = 62, rows = 31;
  const levels = Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (_, x) => elevation(x * step, y * step)));
  const paths: string[] = [];
  for (let level = -10; level <= 105; level += 3) {
    const pieces: string[] = [];
    for (let y = 0; y < rows - 1; y++) {
      for (let x = 0; x < cols - 1; x++) {
        const corners = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
        const hits: string[] = [];
        for (let side = 0; side < 4; side++) {
          const [ax, ay] = corners[side], [bx, by] = corners[(side + 1) % 4];
          const a = levels[ay][ax], b = levels[by][bx];
          if ((a < level) === (b < level)) continue;
          const f = (level - a) / (b - a);
          hits.push(`${((ax + (bx - ax) * f) * step).toFixed(1)},${((ay + (by - ay) * f) * step).toFixed(1)}`);
        }
        if (hits.length >= 2) pieces.push("M" + hits[0] + "L" + hits[1]);
        if (hits.length === 4) pieces.push("M" + hits[2] + "L" + hits[3]);
      }
    }
    paths.push(pieces.join(""));
  }
  return paths;
}

export const contourLines = contours();
export const watercourse = Array.from({ length: 61 }, (_, i) =>
  `${i ? "L" : "M"}${riverX(i * 2).toFixed(1)},${i * 2}`).join("");
