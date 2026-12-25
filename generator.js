import sharp from "sharp";
import fs from "node:fs";
export const decode = (file) =>
  sharp(file, { limitInputPixels: 40000000, failOn: "warning" });
export async function inspect(file) {
  const m = await decode(file).metadata();
  if (!["jpeg", "png", "webp"].includes(m.format))
    throw Error("Wybierz JPEG, PNG lub WebP");
  if (
    m.pages > 1 ||
    (m.format === "png" && fs.readFileSync(file).includes(Buffer.from("acTL")))
  )
    throw Error("Wybierz pojedynczą klatkę animacji");
}
const lin = Array.from({ length: 256 }, (_, i) =>
  i <= 10 ? i / 3294.6 : ((i / 255 + 0.055) / 1.055) ** 2.4,
);
function lab(R, G, B) {
  const r = lin[R],
    g = lin[G],
    b = lin[B];
  const l = Math.cbrt(0.412222 * r + 0.536333 * g + 0.051446 * b),
    m = Math.cbrt(0.211903 * r + 0.6807 * g + 0.107397 * b),
    s = Math.cbrt(0.088302 * r + 0.281719 * g + 0.629979 * b);
  return [
    0.210454 * l + 0.793618 * m - 0.004072 * s,
    1.977998 * l - 2.428592 * m + 0.450594 * s,
    0.025904 * l + 0.782772 * m - 0.808676 * s,
  ];
}
const diff = (a, b) =>
  (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
function bilateral(src, w, h, r) {
  const out = Buffer.alloc(src.length),
    kernel = [];
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r)
        kernel.push([x, y, Math.exp(-(x * x + y * y) / r ** 2)]);
  const weights = Float32Array.from({ length: 195076 }, (_, i) =>
    Math.exp(-i / (2 * (r * 12) ** 2)),
  );
  for (let i = 0; i < w * h; i++) {
    const j = 3 * i,
      x = i % w,
      y = (i / w) | 0;
    let R = 0,
      G = 0,
      B = 0,
      total = 0;
    for (const [dx, dy, k] of kernel) {
      if (x + dx < 0 || x + dx >= w || y + dy < 0 || y + dy >= h) continue;
      const p = j + 3 * (dy * w + dx),
        a =
          k *
          weights[
            (src[p] - src[j]) ** 2 +
              (src[p + 1] - src[j + 1]) ** 2 +
              (src[p + 2] - src[j + 2]) ** 2
          ];
      R += a * src[p];
      G += a * src[p + 1];
      B += a * src[p + 2];
      total += a;
    }
    out[j] = Math.round(R / total);
    out[j + 1] = Math.round(G / total);
    out[j + 2] = Math.round(B / total);
  }
  return out;
}
// Retain fine ink strokes that would otherwise disappear during merging.
function ink(src, w, h) {
  const result = Buffer.from(src);
  const light = (i) => src[i] + 2 * src[i + 1] + src[i + 2];
  for (let y = 2; y < h - 2; y++)
    for (let x = 2; x < w - 2; x++) {
      const i = 3 * (y * w + x);
      let best = i;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const j = i + 3 * (dy * w + dx);
          if (light(j) < light(best)) best = j;
        }
      if (light(i) - light(best) > 85) src.copy(result, i, best, best + 3);
    }
  return result;
}
function quantize(data, k) {
  const n = data.length / 3,
    point = (i) => lab(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);
  const sample = Array.from({ length: Math.min(n, 16000) }, (_, i) =>
    point(Math.floor((i * n) / Math.min(n, 16000))),
  );
  const centers = [sample[0]],
    distances = new Float64Array(sample.length).fill(Infinity);
  while (centers.length < k) {
    let max = 0,
      best;
    sample.forEach((p, i) => {
      distances[i] = Math.min(distances[i], diff(p, centers.at(-1)));
      if (distances[i] > max) {
        max = distances[i];
        best = p;
      }
    });
    if (!best) break;
    centers.push(best);
  }
  function nearest(p) {
    let best = 0,
      d = Infinity;
    for (let j = 0; j < centers.length; j++) {
      let v = diff(p, centers[j]);
      if (v < d) {
        best = j;
        d = v;
      }
    }
    return best;
  }
  for (let step = 0; step < 12; step++) {
    const sums = centers.map(() => [0, 0, 0, 0]);
    for (const p of sample) {
      const s = sums[nearest(p)];
      for (let j = 0; j < 3; j++) s[j] += p[j];
      s[3]++;
    }
    sums.forEach((s, i) => {
      if (s[3]) centers[i] = s.slice(0, 3).map((v) => v / s[3]);
    });
  }
  const rgb = centers.map(() => [0, 0, 0, 0]),
    colors = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const s = rgb[(colors[i] = nearest(point(i)))];
    for (let j = 0; j < 3; j++) s[j] += data[3 * i + j];
    s[3]++;
  }
  return {
    colors,
    centers,
    rgb: rgb.map((s) => s.slice(0, 3).map((v) => Math.round(v / s[3]))),
  };
}
// Four-connected components, then inward distance from the boundary.
export function regions(c, w, h) {
  const ids = new Uint32Array(c.length),
    queue = new Uint32Array(c.length),
    fields = [];
  for (let i = 0; i < c.length; i++) {
    if (ids[i]) continue;
    const id = fields.length + 1;
    let end = 1;
    ids[i] = id;
    queue[0] = i;
    function visit(p) {
      if (!ids[p] && c[p] === c[i]) {
        ids[p] = id;
        queue[end++] = p;
      }
    }
    for (let j = 0; j < end; j++) {
      const p = queue[j];
      if (p % w) visit(p - 1);
      if (p % w !== w - 1) visit(p + 1);
      visit(p - w);
      visit(p + w);
    }
    fields.push({ id, color: c[i], area: end, radius: 0 });
  }
  const d = new Uint16Array(c.length);
  for (let p = 0; p < c.length; p++)
    if (
      p % w &&
      p % w !== w - 1 &&
      p >= w &&
      p < c.length - w &&
      ids[p] === ids[p - 1] &&
      ids[p] === ids[p + 1] &&
      ids[p] === ids[p - w] &&
      ids[p] === ids[p + w]
    )
      d[p] = 1 + Math.min(d[p - 1], d[p - w]);
  for (let p = c.length - 1; p >= 0; p--) {
    if (d[p]) d[p] = Math.min(d[p], 1 + d[p + 1], 1 + d[p + w]);
    const f = fields[ids[p] - 1];
    if (f.x === undefined || d[p] > f.radius) {
      f.radius = d[p];
      f.x = p % w;
      f.y = (p / w) | 0;
    }
  }
  return { ids, fields };
}
function simplify(q, w, h, min) {
  const { colors, centers } = q;
  for (let pass = 0; pass < 50; pass++) {
    const { ids, fields } = regions(colors, w, h);
    const small = (f) =>
      f.area < min ||
      f.radius < Math.max(1, Math.ceil((Math.max(w / 360, h / 480) * 14) / 16));
    if (!fields.some(small) || fields.length === 1) return { ids, fields };
    const links = new Map();
    function edge(a, b) {
      if (a === b) return;
      let f = fields[a - 1],
        g = fields[b - 1];
      if (f.area > g.area || (f.area === g.area && a > b)) [f, g] = [g, f];
      if (!small(f)) return;
      if (!links.has(f.id)) links.set(f.id, new Map());
      const l = links.get(f.id);
      l.set(g.id, (l.get(g.id) || 0) + 1);
    }
    for (let p = 0; p < ids.length; p++) {
      if (p % w) edge(ids[p], ids[p - 1]);
      if (p >= w) edge(ids[p], ids[p - w]);
    }
    const target = new Uint32Array(fields.length + 1);
    for (const [id, l] of links) {
      let score = Infinity;
      for (const [b, len] of l) {
        const v =
          diff(centers[fields[id - 1].color], centers[fields[b - 1].color]) +
          0.0005 / len;
        if (v < score) {
          score = v;
          target[id] = b;
        }
      }
    }
    for (let p = 0; p < ids.length; p++) {
      let id = ids[p];
      while (target[id]) id = target[id];
      colors[p] = fields[id - 1].color;
    }
  }
  throw Error("Zwiększ minimalny rozmiar pól");
}
export function validCrop(crop) {
  return (
    crop === undefined ||
    (crop &&
      [crop.x, crop.y, crop.width, crop.height].every(Number.isFinite) &&
      crop.x >= 0 &&
      crop.y >= 0 &&
      crop.width > 0 &&
      crop.height > 0 &&
      crop.x + crop.width <= 1.00000001 &&
      crop.y + crop.height <= 1.00000001)
  );
}
export async function generate(
  file,
  dir,
  { mode = "photo", strength = 3, limit = 32, size = 0.0001, crop } = {},
  status = () => {},
  cache = false,
) {
  fs.mkdirSync(dir, { recursive: true });
  status("Przygotowanie obrazu");
  await inspect(file);
  const source = decode(file).autoOrient();
  let suffix = "";
  if (crop) {
    if (!validCrop(crop)) throw Error("Nieprawidłowy kadr");
    const meta = await source.metadata();
    const { width, height } = meta.autoOrient;
    const left = Math.round(crop.x * width),
      top = Math.round(crop.y * height);
    const area = {
      left,
      top,
      width: Math.round((crop.x + crop.width) * width) - left,
      height: Math.round((crop.y + crop.height) * height) - top,
    };
    if (area.width < 2 || area.height < 2) throw Error("Powiększ obszar kadru");
    source.extract(area);
    suffix = "-" + [left, top, area.width, area.height].join("-");
  }
  const {
    data,
    info: { width: w, height: h },
  } = await source
    .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
    .flatten({ background: "white" })
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });
  const image = (b) => sharp(b, { raw: { width: w, height: h, channels: 3 } });
  const cached = file + "." + mode + "-" + strength + suffix + ".v1.png";
  let filtered;
  if (cache && fs.existsSync(cached)) {
    filtered = await sharp(cached).raw().toBuffer();
  } else {
    filtered =
      mode === "photo" ? bilateral(data, w, h, strength) : ink(data, w, h);
    if (cache) {
      await image(filtered)
        .png()
        .toFile(cached + ".tmp");
      fs.renameSync(cached + ".tmp", cached);
    }
  }
  await image(filtered)
    .png()
    .toFile(dir + "/filter.png");
  status("Dobieranie palety");
  const q = quantize(filtered, limit);
  status("Łączenie pól");
  const { ids, fields } = simplify(q, w, h, w * h * size);
  const palette = [];
  for (const f of fields) {
    const hex = "#" + Buffer.from(q.rgb[f.color]).toString("hex");
    if (!palette.includes(hex)) palette.push(hex);
    f.color = palette.indexOf(hex) + 1;
  }
  if (palette.length < 2 || fields.length > 65535)
    throw Error("Zmień parametry lub wybierz obraz o większym kontraście");
  const map = Buffer.alloc(w * h * 2),
    result = Buffer.alloc(data.length);
  for (let p = 0; p < ids.length; p++) {
    map.writeUInt16LE(ids[p], 2 * p);
    result.set(q.rgb[q.colors[p]], p * 3);
  }
  await image(result)
    .png()
    .toFile(dir + "/result.png");
  await image(result)
    .resize(480)
    .webp()
    .toFile(dir + "/thumb.webp");
  const board = { format: 1, w, h, palette, fields };
  fs.writeFileSync(dir + "/map.bin", map);
  fs.writeFileSync(dir + "/board.json", JSON.stringify(board));
  return board;
}
