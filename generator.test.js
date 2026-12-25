import test from "node:test";
import assert from "node:assert/strict";
import { regions, generate } from "./generator.js";
import fs from "node:fs";
test("Styk narożnikami", () =>
  assert.equal(regions([1, 2, 2, 1], 2, 2).fields.length, 4));
test("Pierścień", () => {
  const r = regions([1, 1, 1, 1, 2, 1, 1, 1, 1], 3, 3);
  assert.equal(r.fields.length, 2);
  assert.equal(r.fields[0].area, 8);
});
for (const limit of [32, 64])
  test("Mapa i paleta " + limit, async () => {
    const dir = fs.mkdtempSync("/tmp/fields-");
    const b = await generate("Samples/anime.webp", dir, { limit, mode: "art" });
    const m = fs.readFileSync(dir + "/map.bin");
    assert.equal(m.length, b.w * b.h * 2);
    assert.ok(b.palette.length <= limit && b.palette.length > limit / 2);
    assert.equal(
      b.fields.reduce((n, f) => n + f.area, 0),
      b.w * b.h,
    );
    for (const f of b.fields) {
      assert.equal(m.readUInt16LE(2 * (f.y * b.w + f.x)), f.id);
      assert.ok(b.palette[f.color - 1]);
    }
  });
