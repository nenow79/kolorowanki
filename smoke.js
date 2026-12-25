import { chromium } from "playwright";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const env = {
  ...process.env,
  DATA_DIR: mkdtempSync("/tmp/plamka-"),
  PORT: "3118",
};
const pw = randomUUID();
delete env.ADMIN_PASSWORD;
assert.equal(
  spawnSync("node", ["server.js", "admin"], { env, input: pw }).status,
  0,
);
const server = spawn("node", ["server.js"], {
  env,
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await new Promise((r) => server.stdout.once("data", r));
  browser = await chromium.launch({ executablePath: process.env.CHROME });
  const page = await browser.newPage({ viewport: { width: 390, height: 840 } });
  page.setDefaultTimeout(9000);
  page.on("pageerror", console.error);
  page.on("response", (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url());
  });
  if (process.env.DEMO) {
    await page.goto(new URL("./porownanie/index.html", import.meta.url).href);
    assert.equal(await page.locator("h3 a").count(), 7);
    await page.locator("h3 a").first().click();
    await page.locator("canvas").waitFor();
    await page.screenshot({ path: env.DATA_DIR + "/demo.png" });
    console.log(env.DATA_DIR);
  }
  const url = "http://127.0.0.1:3118";
  await page.goto(url + "/admin");
  const click = (name) => page.getByText(name, { exact: true }).click();
  await page.locator("input[type=password]").fill(pw);
  await click("Zaloguj");
  await page.locator("input[type=file]").setInputFiles("Samples/anime.webp");
  await page.getByLabel("Tryb").selectOption("art");
  await page.getByLabel("Limit kolorów").selectOption("64");
  await page.getByLabel("Proporcje").selectOption("1.33333");
  await page.locator("input[type=range]").fill("2");
  const area = await page.locator(".crop-area").boundingBox();
  await page.mouse.move(area.x + 100, area.y + 100);
  await page.mouse.down();
  await page.mouse.move(area.x + 130, area.y + 100);
  await page.mouse.up();
  await click("Zapisz");
  await page.waitForResponse((r) => r.request().method() === "PATCH");
  await page.reload();
  await page.getByText("Powiększenie 2.0×").waitFor();
  await click("Generuj");
  await click("Zagraj próbnie");
  await page.locator("canvas").waitFor();
  await click("← Edytor");
  const result = page.locator('img[src$="result.png"]');
  await result.evaluate((el) => el.decode());
  assert.deepEqual(
    await result.evaluate((el) => [el.naturalWidth, el.naturalHeight]),
    [400, 300],
  );
  await click("Cały obraz");
  await click("Generuj");
  await click("Publikuj");
  await click("Wycofaj");
  await click("Publikuj");
  await page.getByText("Wycofaj").waitFor();
  await page.goto(url);
  const preview = page.locator(".card canvas");
  await page.locator("canvas[width='480']").waitFor();
  const outline = await preview.evaluate((el) => el.toDataURL());
  await page.getByText("Wzór").waitFor();
  await page.locator(".card-info img").hover();
  await page.waitForFunction(() => getComputedStyle(document.querySelector(".pattern-preview")).opacity === "1");
  await preview.hover();
  await page.waitForFunction(() => getComputedStyle(document.querySelector(".pattern-preview")).opacity === "0");
  await page.locator(".card").click();
  await page.locator("canvas").waitFor();
  const [b] = await (await page.request.get(url + "/api/pictures")).json();
  assert.ok(b.colors > 32 && b.colors <= 64);
  const board = await (
    await page.request.get(url + "/api/pictures/" + b.id)
  ).json();
  const f = board.fields.filter(field=>board.palette[field.color-1] !== "#ffffff").sort((a, b) => b.radius - a.radius)[0];
  await page
    .locator(".palette button")
    .nth(f.color - 1)
    .click();
  const c = page.locator("canvas"),
    box = await c.boundingBox(),
    s = Math.min(box.width / board.w, box.height / board.h);
  await c.click({
    position: {
      x: box.width / 2 + (f.x - 400) * s,
      y: box.height / 2 + (f.y - 400) * s,
    },
  });
  await page.getByText("1/" + b.count).waitFor();
  await page.reload();
  await page.getByText("1/" + b.count).waitFor();
  await page.goBack();
  await page.getByText(/Kontynuuj/).waitFor();
  await page.locator("canvas[width='480']").waitFor();
  assert.ok((await preview.evaluate((el) => el.toDataURL())) !== outline);
  await page.screenshot({ path: env.DATA_DIR + "/card.png" });
  console.log(env.DATA_DIR);
  await page.evaluate(async (board) => {
    const req = indexedDB.open("plamka");
    await new Promise((resolve) => (req.onsuccess = resolve));
    const tx = req.result.transaction("moves", "readwrite");
    tx.objectStore("moves").put(
      board.fields.map((f) => f.id),
      board.id + "/" + board.version,
    );
    await new Promise((resolve) => (tx.oncomplete = resolve));
  }, board);
  await page.reload();
  await page.getByText(/Obejrzyj/).waitFor();
  await page.locator(".card-image img").waitFor();
  assert.equal(await page.locator(".card figure").count(), 0);
  console.log("OK", b);
} finally {
  await browser?.close();
  server.kill();
}
