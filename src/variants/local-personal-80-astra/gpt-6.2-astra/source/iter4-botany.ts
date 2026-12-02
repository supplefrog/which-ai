// The plate is drawn in local coordinates. Every organ starts at its attachment point.
export type Point = { x: number; y: number };

export const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));
const fixed = (n: number) => Number(n.toFixed(2));
export const coords = (p: Point) => `${fixed(p.x)},${fixed(p.y)}`;
export const series = (n: number) => Array.from({ length: n }, (_, i) => i);

export function noise(i: number, seed: number) {
  const val = Math.sin(i * 127.13 + seed * 311.71) * 43758.5453;
  return val - Math.floor(val);
}

function line(points: Point[], close = false) {
  return "M" + points.map(coords).join("L") + (close ? "Z" : "");
}

export function petalPoint(width: number, height: number, seed: number, u: number, v: number): Point {
  const bow = Math.sin(v * Math.PI);
  const scallop = Math.sin(u * 6.1 + seed) * 0.078 + Math.sin(u * 15.3 + seed * 1.9) * 0.032
    + Math.sin(u * 36.1 + seed * 2.2) * 0.009;
  const flare = Math.pow(Math.sin(v * 2.05), 0.82);
  return {
    x: width * (u * flare + bow * (0.22 * Math.sin(seed) + 0.12 * Math.sin(u * 4 + seed)) + 0.12 * v * v * Math.cos(seed)),
    y: -height * (v * (1.02 - 0.24 * u * u) + scallop * v ** 2 + bow * 0.08 * Math.sin(u * 4 + seed)),
  };
}

export function petalGeometry(width: number, height: number, seed: number) {
  const p = (u: number, v: number) => petalPoint(width, height, seed, u, v);
  const edge = (u: number, v1: number, v2: number, n: number) =>
    series(n + 1).map(i => p(u, v1 + (v2 - v1) * i / n));
  const contour = line([...edge(-1, 0, 1, 17), ...series(91).map(i => p(-1 + i / 45, 1)), ...edge(1, 1, 0, 17)], true);
  const veins = series(36).map(i => {
    const u = -0.99 + i / 17.8;
    const start = 0.045 + 0.37 * noise(i, seed);
    const end = 0.78 + 0.208 * noise(i + 40, seed);
    return line(edge(u, start, end, 12));
  });
  const folds = series(8).map(i => {
    const u = -0.97 + i * 0.265 + noise(i, seed) * 0.07;
    const v = 0.08 + noise(i + 3, seed) * 0.32;
    return line([...edge(u, v, 0.994, 15), ...edge(u + 0.055 + noise(i + 17, seed) * 0.09, 0.97, v, 15)], true);
  });
  const rim = line(series(69).map(i => p(-0.96 + i / 35.5, 0.973)));
  const blotch = line([p(0,0),...series(43).map(i=>{
    const u=-.86+i*.041;
    const v=.16 + .17*(1-u*u) + .045*Math.sin(u*9+seed) + .025*Math.sin(u*22+seed);
    return p(u,v);
  })],true);
  return { contour, veins, folds, rim, blotch };
}

export function leafGeometry(length: number, width: number, bend: number, seed: number) {
  const mid = (v: number) => ({ x: bend * (0.25 * v + 0.75 * v * v) + 2 * Math.sin(v * 5), y: -length * v });
  const breadth = (v: number) => width * Math.sin(Math.PI * Math.pow(v, 0.86)) ** 0.8;
  const point = (v: number, side: number, w: number, lift = 0): Point => {
    const m = mid(v);
    return { x: m.x + breadth(v) * side * w, y: m.y - length * lift };
  };
  const veins: string[] = [];
  const hatches: string[] = [];
  const side = (sign: number) => {
    const points = [mid(0)];
    for (let i = 0; i < 7; i++) {
      const v = 0.06 + i * 0.115 + (sign === 1 ? 0.029 : 0) + noise(i,seed)*.024;
      const f = 0.65 + 0.66 * noise(i + sign + 4, seed);
      const axil = mid(v - 0.025);
      const outer = point(v + 0.025, sign, f, 0.075 + noise(i, seed) * 0.028);
      const inner = point(v + 0.065, sign, 0.19);
      points.push(point(v, sign, 0.24), point(v + 0.012, sign, f * 0.58, 0.013), outer,
        point(v + 0.045, sign, f * 0.63, 0.04), point(v + 0.06, sign, f * 0.72, 0.058), inner);
      veins.push(`M${coords(axil)}Q${coords(point(v + 0.02, sign, 0.52))} ${coords(outer)}`);
      for (let j = 1; j < 4; j++) {
        hatches.push(line([point(v + j * 0.009, sign, 0.15 + j * 0.11), point(v + 0.015 + j * 0.012, sign, f * (0.28 + j * 0.13), 0.013 + j * 0.006)]));
      }
    }
    return [...points, point(.88,sign,.77), point(.92,sign,.49), mid(1)];
  };
  return { contour: line([...side(-1), ...side(1).reverse()], true), spine: line(series(21).map(i => mid(i / 20))), veins: veins.join(""), hatches: hatches.join("") };
}

export function hairsOnCurve(a: Point, b: Point, c: Point, d: Point, count: number, seed: number) {
  return series(count).map(i => {
    const t = (i + noise(i, seed)) / count, k = 1 - t;
    const x = k**3*a.x + 3*k*k*t*b.x + 3*k*t*t*c.x + t**3*d.x;
    const y = k**3*a.y + 3*k*k*t*b.y + 3*k*t*t*c.y + t**3*d.y;
    const dx = 3*k*k*(b.x-a.x) + 6*k*t*(c.x-b.x) + 3*t*t*(d.x-c.x);
    const dy = 3*k*k*(b.y-a.y) + 6*k*t*(c.y-b.y) + 3*t*t*(d.y-c.y);
    const len = Math.hypot(dx,dy) || 1;
    const side = i % 2 ? 1 : -1;
    const tip = 1.2 + noise(i + 7,seed)*3.2;
    return `M${coords({x,y})}l${fixed((-dy*side*tip+dx*1.8)/len)},${fixed((dx*side*tip+dy*1.8)/len)}`;
  }).join("");
}

export const plateStems = [
  { a:[256,529], b:[292,457], c:[358,294], d:[356,149], w:4.6, start:-0.9, end:-0.03 },
  { a:[273,490], b:[251,385], c:[145,311], d:[154,232], w:3.4, start:-0.8, end:0.02 },
  { a:[297,432], b:[338,367], c:[470,345], d:[468,245], w:3.1, start:-0.8, end:0.03 },
  { a:[273,489], b:[223,450], c:[167,400], d:[142,344], w:2.3, start:-0.6, end:0 },
  { a:[283,468], b:[326,427], c:[381,416], d:[400,378], w:2.6, start:0.03, end:0.28 },
  { a:[400,378], b:[420,341], c:[443,353], d:[441,378], w:2.3, start:0.27, end:0.39 },
] as const;

export const plateLeaves = [
  [260,517,-73,106,18,-11,1], [267,503,57,134,23,13,2], [276,482,-45,108,16,-4,3],
  [289,452,56,94,13,6,4], [305,414,-39,101,14,-3,5], [323,366,58,84,12,2,6],
  [341,304,-27,65,9,-4,7], [251,428,-92,72,10,-4,8], [229,393,-35,72,10,-1,9],
  [364,367,65,94,11,3,10], [410,336,-4,54,7,-6,11], [193,419,-72,63,11,-5,12],
  [181,407,7,75,10,1,13], [268,494,105,82,14,3,14], [373,407,83,71,9,5,15],
  [262,512,-102,115,22,-5,16], [277,480,35,97,20,-6,17], [259,513,90,91,18,13,18],
  [233,399,-68,90,14,-10,19], [315,390,25,53,9,4,20],
] as const;

export function rootDrawing() {
  const roots: string[] = [], fibers: string[] = [];
  for (let i=0;i<13;i++) {
    const x = (i-6)*7 + noise(i,4)*8, y = 28+noise(i,5)*43;
    const stem = series(13).map(j => {
      const t = j/12;
      return {x: x * Math.pow(t,1.15) + Math.sin(t*7+i)*4*t - 7*t, y: y*t};
    });
    roots.push(line(stem));
    for (let j=4;j<12;j+=2) {
      const m=stem[j], sign=(j+i)%3 ? 1 : -1;
      fibers.push(`M${coords(m)}q${sign*(3+noise(j,i)*5)},5 ${sign*(5+noise(i,j)*8)},${6+noise(j+3,i)*6}`);
    }
  }
  return {roots:roots.join(""), fibers:fibers.join("")};
}
