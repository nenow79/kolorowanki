import { generate } from "./generator.js";
import sharp from "sharp";
import fs from "node:fs";
let html =
  "<meta charset=utf-8><title>Próby generatora</title><style>body{font:16px system-ui;margin:3%;background:#faf7ef}img{width:24%;vertical-align:top}</style><h1>Źródło · po filtrze · wynik · plansza</h1>Kliknij obraz, aby zobaczyć szczegóły.";
for (const file of ["anime.webp", "portret.jpeg", "pejzarz.jpeg"])
  for (const limit of [32, 64, ...(file.startsWith("anime") ? [0] : [])]) {
    const name = file.split(".")[0] + "-" + (limit || "filtr32"),
      dir = "porownanie/" + name,
      start = Date.now();
    const { fields, w, h, palette } = await generate("Samples/" + file, dir, {
      limit: limit || 32,
      mode: limit && file.startsWith("anime") ? "art" : "photo",
      size: 0.0001,
    });
    const title = [
      name,
      palette.length + " kol.",
      fields.length + " pól",
      Date.now() - start + " ms",
    ].join(" · ");
    console.log(title);
    const b = fs.readFileSync(dir + "/map.bin"),
      raw = Buffer.alloc(w * h, 255);
    for (let i = 0; i < w * h; i++)
      if (
        (i % w && b.readUInt16LE(i * 2) !== b.readUInt16LE(i * 2 - 2)) ||
        (i >= w && b.readUInt16LE(i * 2) !== b.readUInt16LE((i - w) * 2))
      )
        raw[i] = 110;
    const svg =
      '<svg width="' +
      w * 4 +
      '" height="' +
      h * 4 +
      '">' +
      fields
        .map(
          (f) =>
            '<text text-anchor="middle" x="' +
            (4 * f.x + 2) +
            '" y="' +
            (4 * f.y + 2 + Math.min(5, f.radius)) +
            '" font-size="' +
            Math.min(18, 3 * f.radius) +
            '">' +
            f.color +
            "</text>",
        )
        .join("") +
      "</svg>";
    await sharp(raw, { raw: { width: w, height: h, channels: 1 } })
      .resize(w * 4)
      .composite([{ input: Buffer.from(svg) }])
      .png()
      .toFile(dir + "/outline.png");
    html +=
      "<h3>" +
      title +
      "</h3>" +
      [
        "../Samples/" + file,
        name + "/filter.png",
        name + "/result.png",
        name + "/outline.png",
      ]
        .map((p) => '<a href="' + p + '"><img src="' + p + '"></a>')
        .join("");
  }
fs.writeFileSync("porownanie/index.html", html);
