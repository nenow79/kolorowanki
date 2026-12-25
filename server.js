import Fastify from "fastify";
import cookie from "@fastify/cookie";
import multipart from "@fastify/multipart";
import serve from "@fastify/static";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fork } from "node:child_process";
import { randomUUID as uuid } from "node:crypto";
import argon from "argon2";
import { inspect, validCrop } from "./generator.js";
const root = path.resolve(process.env.DATA_DIR || "data");
fs.mkdirSync(root, { recursive: true });
const db = new Database(root + "/base.sqlite");
db.exec(`CREATE TABLE IF NOT EXISTS pictures(id TEXT PRIMARY KEY,title TEXT,settings TEXT,active TEXT,draft TEXT,updated INTEGER);
CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,picture TEXT,settings TEXT,state TEXT,stage TEXT);
CREATE TABLE IF NOT EXISTS admin(hash TEXT);`);
async function setPassword(pw) {
  if (pw.trim().length < 12) throw Error("Hasło administratora wymaga minimum 12 znaków");
  const current = db.prepare("SELECT hash FROM admin").get();
  if (current && await argon.verify(current.hash, pw)) return;
  const hash = await argon.hash(pw);
  db.transaction(() => {
    db.exec("DELETE FROM admin");
    db.prepare("INSERT INTO admin VALUES(?)").run(hash);
  })();
}
if (process.argv[2] === "admin") {
  if (process.env.ADMIN_PASSWORD !== undefined)
    throw Error("Zmień ADMIN_PASSWORD w konfiguracji i uruchom serwer ponownie.");
  await setPassword(fs.readFileSync(0, "utf8").trim());
  process.exit();
}
if (process.env.ADMIN_PASSWORD !== undefined) {
  await setPassword(process.env.ADMIN_PASSWORD);
  delete process.env.ADMIN_PASSWORD;
}
db.exec("UPDATE jobs SET state='error',stage='Proces przerwany' WHERE state='working'");
const app = Fastify({ bodyLimit: 10000 });
await app.register(cookie);
await app.register(multipart, {
  limits: { files: 1, fileSize: 20 * 1024 ** 2 },
});
await app.register(serve, { root: path.resolve("dist"), wildcard: true });
const sessions = new Map(),
  tries = new Map();
const admin = "/api/admin",
  pics = admin + "/pictures";
const get = (id) => db.prepare("SELECT * FROM pictures WHERE id=?").get(id);
const job = (id) => db.prepare("SELECT * FROM jobs WHERE id=?").get(id);
function check(ok, statusCode = 422, message = "Sprawdź dane") {
  if (!ok) throw Object.assign(Error(message), { statusCode });
}
app.setErrorHandler((e, req, res) => {
  if (!e.statusCode) console.error(e);
  res
    .code(e.statusCode || 500)
    .send({ message: e.statusCode ? e.message : "Błąd serwera" });
});
app.addHook("onRequest", async (req, res) => {
  if (!req.routeOptions.url?.startsWith("/api/")) return;
  res.header("Cache-Control", "no-store");
  if (!req.routeOptions.url?.startsWith(admin)) return;
  if (req.method !== "GET") check(req.headers["x-panel"] === "1", 403);
  if (req.routeOptions.url === admin + "/login") return;
  const sid = req.cookies.sid;
  check(sessions.get(sid) > Date.now(), 401, "Zaloguj się");
  sessions.set(sid, Date.now() + 1800000);
});
app.post(admin + "/login", async (req, res) => {
  const attempts = (tries.get(req.ip) || []).filter(
    (t) => t > Date.now() - 60000,
  );
  check(attempts.length < 8, 429, "Spróbuj za minutę");
  tries.set(req.ip, [...attempts, Date.now()]);
  const user = db.prepare("SELECT hash FROM admin").get();
  check(
    user && (await argon.verify(user.hash, String(req.body?.password))),
    401,
    "Nieprawidłowe hasło",
  );
  const sid = uuid();
  sessions.set(sid, Date.now() + 1800000);
  res.setCookie("sid", sid, {
    httpOnly: true,
    secure: process.env.HTTPS === "1",
    sameSite: "strict",
    path: "/",
  });
  return { ok: true };
});
app.post(admin + "/logout", async (req, res) => {
  sessions.delete(req.cookies.sid);
  res.clearCookie("sid");
  return { ok: true };
});
const list = () =>
  db.prepare("SELECT * FROM pictures ORDER BY updated DESC").all();
app.get(pics, async () =>
  list().map((p) => ({
    ...p,
    settings: JSON.parse(p.settings),
    job: p.draft ? job(p.draft) : null,
  })),
);
app.post(pics, async (req) => {
  const upload = await req.file();
  check(upload, 415);
  const id = uuid(),
    file = root + "/" + id;
  fs.writeFileSync(file, await upload.toBuffer());
  try {
    await inspect(file);
  } catch (e) {
    fs.unlinkSync(file);
    check(
      false,
      415,
      e.message.startsWith("Wybierz")
        ? e.message
        : "Nieprawidłowy obraz lub ponad 40 MP",
    );
  }
  db.prepare("INSERT INTO pictures VALUES(?,?,?,NULL,NULL,?)").run(
    id,
    path.parse(upload.filename).name.slice(0, 100) || "Szkic",
    JSON.stringify({ mode: "photo", limit: 32, strength: 3, size: 0.0001 }),
    Date.now(),
  );
  return { id };
});
function picture(req) {
  const p = get(req.params.id);
  check(p, 404, "Brak planszy");
  return p;
}
app.get(pics + "/:id", async (req) => picture(req));
app.patch(pics + "/:id", async (req) => {
  const p = picture(req),
    { title, settings: s } = req.body;
  check(
    validCrop(s?.crop) &&
      title?.trim() &&
      title.length <= 100 &&
      ["photo", "art"].includes(s.mode) &&
      [32, 64].includes(s.limit) &&
      [2, 3, 4].includes(s.strength) &&
      [0.0001, 0.0004, 0.001].includes(s.size),
  );
  db.prepare("UPDATE pictures SET title=?,settings=? WHERE id=?").run(
    title.trim(),
    JSON.stringify(s),
    p.id,
  );
  return { ok: true };
});
let busy = false;
function run() {
  if (busy) return;
  const j = db
    .prepare("SELECT * FROM jobs WHERE state='waiting' ORDER BY rowid LIMIT 1")
    .get();
  if (!j) return;
  busy = true;
  const update = (state, stage) =>
    db
      .prepare("UPDATE jobs SET state=?,stage=? WHERE id=?")
      .run(state, stage, j.id);
  update("working", "Start");
  const child = fork("./worker.js", [], { timeout: 300000 });
  child.on("message", (m) =>
    update(
      m.ok ? "ready" : m.error ? "error" : "working",
      m.stage || m.error || "Gotowe",
    ),
  );
  child.on("error", () => update("error", "Błąd generatora"));
  child.on("close", () => {
    if (job(j.id).state === "working") update("error", "Przerwano generowanie");
    busy = false;
    run();
  });
  child.send({
    file: root + "/" + j.picture,
    dir: root + "/" + j.id,
    settings: JSON.parse(j.settings),
  });
}
run();
app.post(pics + "/:id/jobs", async (req, res) => {
  const p = picture(req),
    id = uuid();
  check(!p.draft || !["waiting", "working"].includes(job(p.draft).state), 409);
  db.transaction(() => {
    db.prepare("INSERT INTO jobs VALUES(?,?,?,'waiting','W kolejce')").run(
      id,
      p.id,
      p.settings,
    );
    db.prepare("UPDATE pictures SET draft=? WHERE id=?").run(id, p.id);
  })();
  run();
  res.code(202);
  return { id };
});
app.get(admin + "/jobs/:id", async (req) => job(req.params.id));
app.put(pics + "/:id/publication", async (req) => {
  const p = picture(req),
    j = job(p.draft);
  check(
    j &&
      j.state === "ready" &&
      p.settings === j.settings &&
      j.id === req.body.id,
    409,
    "Odśwież podgląd",
  );
  db.prepare("UPDATE pictures SET active=draft,updated=? WHERE id=?").run(
    Date.now(),
    p.id,
  );
  return { ok: true };
});
app.delete(pics + "/:id/publication", async (req) => {
  db.prepare("UPDATE pictures SET active=NULL WHERE id=?").run(picture(req).id);
  return { ok: true };
});
function board(p, id) {
  return {
    ...JSON.parse(fs.readFileSync(root + "/" + id + "/board.json")),
    id: p.id,
    title: p.title,
    version: id,
  };
}
app.get("/api/pictures", async () =>
  list()
    .filter((p) => p.active)
    .map((p) => {
      const b = board(p, p.active);
      return {
        id: p.id,
        title: p.title,
        version: p.active,
        count: b.fields.length,
        colors: b.palette.length,
      };
    }),
);
app.get("/api/pictures/:id", async (req) => {
  const p = picture(req);
  check(p.active, 404, "Plansza niedostępna");
  return board(p, p.active);
});
function asset(req, res, privateView) {
  const p = picture(req),
    a = req.params.asset,
    id = privateView ? p.draft : p.active;
  if (privateView && a === "source")
    return res
      .type("application/octet-stream")
      .send(fs.createReadStream(root + "/" + p.id));
  check(
    id &&
      job(id).state === "ready" &&
      (privateView || id === req.params.version),
    404,
  );
  if (privateView && a === "board.json") return board(p, id);
  check(
    (privateView
      ? ["filter.png", "result.png", "map.bin"]
      : ["thumb.webp", "map.bin"]
    ).includes(a),
    404,
  );
  return res
    .type(
      a.endsWith("png")
        ? "image/png"
        : a.endsWith("webp")
          ? "image/webp"
          : "application/octet-stream",
    )
    .send(fs.createReadStream(root + "/" + id + "/" + a));
}
app.get(pics + "/:id/assets/:asset", (req, res) => asset(req, res, true));
app.get("/api/pictures/:id/versions/:version/:asset", (req, res) =>
  asset(req, res, false),
);
app.setNotFoundHandler((req, res) =>
  req.url.startsWith("/api/")
    ? res.code(404).send({ message: "Brak zasobu" })
    : res.sendFile("index.html"),
);
console.log(
  await app.listen({
    port: Number(process.env.PORT || 3000),
    host: process.env.HOST || "127.0.0.1",
  }),
);
