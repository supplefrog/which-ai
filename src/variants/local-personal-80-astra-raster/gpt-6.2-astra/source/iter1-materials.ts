// Reusable relief for the linen, tape, and smaller stationery.
let materials: { paper: string; linen: string } | undefined;

function random(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function material(kind: "paper" | "linen") {
  const size = 384;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "none";
  const rand = random(612 + kind.length * 31);
  const pixels = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const noise = (rand() + rand() - 1) * 12;
      const weave = kind === "linen" ? Math.sin(x * Math.PI / 2) * 10
        + Math.cos(y * Math.PI / 2) * (4 + 4 * Math.cos(x * Math.PI / 4)) : 0;
      const pigment = noise * 0.48 + weave;
      pixels.data.set([pigment < 0 ? 46 : 255, pigment < 0 ? 35 : 251,
        pigment < 0 ? 21 : 232, Math.min(65, Math.abs(pigment) * 3)], i);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  for (let i = 0; i < 270; i++) {
    const x = rand() * size, y = rand() * size;
    const length = 3 + rand() * 14;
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
  materials ??= { linen: material("linen"), paper: material("paper") };
  return materials;
}
