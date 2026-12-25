import Crop from "./Crop.jsx";
import React, {
  useEffect as effect,
  useState as state,
  useRef as ref,
} from "react";
import { createRoot } from "react-dom/client";
import { openDB } from "idb";
import "./style.css";
const appRoot = import.meta.env.BASE_URL.slice(0, -1);
const appPath = location.pathname.slice(appRoot.length);
const panel = appRoot + "/api/admin",
  pics = panel + "/pictures";
async function api(url, method = "GET", body) {
  const file = body instanceof FormData;
  const r = await fetch(url, {
    method,
    headers: {
      "x-panel": "1",
      ...(!file && body ? { "Content-Type": "application/json" } : {}),
    },
    body: file ? body : JSON.stringify(body),
  });
  if (!r.ok) {
    const e = Error((await r.json()).message);
    e.status = r.status;
    throw e;
  }
  return url.endsWith(".bin")
    ? new Uint16Array(await r.arrayBuffer())
    : r.json();
}
let connection;
const storage = () =>
  (connection ??= openDB("plamka", 1, {
    upgrade(db) {
      db.createObjectStore("moves");
    },
  }));
const key = (b) => b.id + "/" + b.version;
async function progress(b) {
  const db = await storage();
  return (await db.get("moves", key(b))) || [];
}
async function save(b, filled) {
  const db = await storage(),
    tx = db.transaction("moves", "readwrite");
  const union = [
    ...new Set([...((await tx.store.get(key(b))) || []), ...filled]),
  ];
  await tx.store.put(union, key(b));
  await tx.done;
}
function drawFields(el, board, map, done, active = 0, outline = 0xff897f7a) {
  const { w, h, palette, fields } = board;
  el.width = w;
  el.height = h;
  const ctx = el.getContext("2d"),
    img = ctx.createImageData(w, h),
    pixels = new Uint32Array(img.data.buffer);
  const colors = palette.map((hex) =>
    parseInt("ff" + hex.slice(5) + hex.slice(3, 5) + hex.slice(1, 3), 16),
  );
  const boundary = (id, other) =>
    other !== id && (!done.has(other) || !done.has(id));
  for (let i = 0; i < map.length; i++) {
    const id = map[i],
      f = fields[id - 1];

    pixels[i] =
      (i % w && boundary(id, map[i - 1])) ||
      (i >= w && boundary(id, map[i - w]))
        ? outline
        : done.has(id)
          ? colors[f.color - 1]
          : active === f.color
            ? ((i % w) + Math.floor(i / w)) % 8 < 3
              ? 0xffddd3c1
              : 0xfff8f2e7
            : 0xffffffff;
  }
  ctx.putImageData(img, 0, 0);
}

function ProgressImage({ picture }) {
  const canvas = ref(null);
  const [failed, setFailed] = state(false);
  effect(() => {
    const target = canvas.current;
    let disposed = false;
    async function render() {
      const base = appRoot + "/api/pictures/" + picture.id;
      const [board, map] = await Promise.all([
        api(base),
        api(base + "/versions/" + picture.version + "/map.bin"),
      ]);
      if (disposed) return;
      if (board.version !== picture.version || map.length !== board.w * board.h)
        throw Error("Zmieniono planszę");
      const scale = Math.min(1, 480 / Math.max(board.w, board.h));
      const w = Math.max(1, Math.round(board.w * scale));
      const h = Math.max(1, Math.round(board.h * scale));
      const preview = new Uint16Array(w * h);
      for (let y = 0; y < h; y++) {
        const row = Math.floor(((y + 0.5) * board.h) / h) * board.w;
        for (let x = 0; x < w; x++) {
          preview[y * w + x] = map[row + Math.floor(((x + 0.5) * board.w) / w)];
        }
      }
      drawFields(
        target,
        { ...board, w, h },
        preview,
        new Set(picture.moves),
        0,
        0xff544b47,
      );
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          render().catch(() => {
            if (!disposed) setFailed(true);
          });
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(target);
    return () => {
      disposed = true;
      observer.disconnect();
    };
  }, [picture]);
  return failed ? (
    <span>Podgląd niedostępny</span>
  ) : (
    <canvas
      ref={canvas}
      role="img"
      aria-label={
        picture.moves.length ? "Twój postęp" : "Kontury do pokolorowania"
      }
    />
  );
}

function Gallery() {
  const [items, set] = state(),
    [error, fail] = state("");
  effect(() => {
    function load() {
      api(appRoot + "/api/pictures")
        .then((arr) =>
          Promise.all(
            arr.map(async (b) => ({
              ...b,
              moves: await progress(b).catch(() => []),
            })),
          ),
        )
        .then(set)
        .catch((e) => fail(e.message));
    }
    load();
    function restored(event) {
      if (event.persisted) load();
    }
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, []);
  return (
    <main>
      <div className="hero">
        <small>GALERIA • KOLOROWANIE PO NUMERACH</small>
        <h1>Co dziś pokolorujesz?</h1>
        <p>Wybierz obrazek, znajdź numer i dodaj kolor.</p>
        <div className="art">
          <i />
          <b />
          <em />
        </div>
      </div>
      {error ? (
        <button onClick={() => location.reload()}>Spróbuj ponownie</button>
      ) : !items ? (
        "Ładowanie…"
      ) : !items.length ? (
        <article>Nie ma jeszcze kolorowanek.</article>
      ) : (
        <section>
          {items.map((b) => {
            const done = b.moves.length;
            const complete = done === b.count;
            const thumb =
              appRoot + "/api/pictures/" +
              b.id +
              "/versions/" +
              b.version +
              "/thumb.webp";
            return (
              <a className="card" key={key(b)} href={appRoot + "/gra/" + b.id}>
                <div className="card-image">
                  {complete ? (
                    <img
                      src={thumb}
                      loading="lazy"
                      alt="Ukończona kolorowanka"
                    />
                  ) : (
                    <>
                      <ProgressImage picture={b} />
                      <img className="pattern-preview" src={thumb} loading="lazy" alt="" />
                    </>
                  )}
                </div>
                <div className="card-info">
                  <div>
                    <small>
                      {b.colors} KOL. · {done} / {b.count} PÓL
                    </small>
                    <h2>{b.title}</h2>
                  </div>
                  {!complete && (
                    <figure>
                      <img src={thumb} alt="" loading="lazy" />
                      <figcaption>Wzór</figcaption>
                    </figure>
                  )}
                </div>
                <progress max={b.count} value={done} />
                <strong>
                  {complete ? "Obejrzyj" : done ? "Kontynuuj" : "Zacznij"}　→
                </strong>
              </a>
            );
          })}
        </section>
      )}
    </main>
  );
}
function Game({ id, preview = false }) {
  const [data, set] = state(),
    [error, fail] = state("");
  effect(() => {
    (async () => {
      const base = preview
        ? pics + "/" + id + "/assets/"
        : appRoot + "/api/pictures/" + id;
      const b = await api(preview ? base + "board.json" : base);
      const map = await api(
        (preview ? base : base + "/versions/" + b.version + "/") + "map.bin",
      );
      if (map.length !== b.w * b.h || map.some((i) => !b.fields[i - 1]))
        throw Error("Niepoprawna mapa");
      let moves = [],
        warning = "";
      if (!preview)
        try {
          moves = await progress(b);
          if (
            !moves.length &&
            (await (await storage()).getAllKeys("moves")).some((k) =>
              k.startsWith(id + "/"),
            )
          )
            warning = "Nowa wersja obrazka. Zaczynasz od początku.";
        } catch {
          warning = "Zapis niedostępny";
        }
      set({ b, map, moves, warning });
    })().catch((e) => fail(e.message));
  }, []);
  return data ? (
    <Play {...data} preview={preview} />
  ) : (
    <article>
      {error || "Przygotowuję pola…"} <a href={appRoot + "/"}>Galeria</a>
    </article>
  );
}
function Play({ b, map, moves, warning, preview }) {
  const canvas = ref(),
    view = ref({ x: 0, y: 0, z: 1 }),
    points = ref(new Map()),
    drag = ref(false);
  const [done, fill] = state(new Set(moves)),
    [active, choose] = state(0),
    [note, warn] = state(warning);
  const { w, h, fields, palette } = b;
  const left = palette.map(
    (_, i) => fields.filter((f) => f.color === i + 1 && !done.has(f.id)).length,
  );
  const complete = done.size === fields.length;
  const layer = ref(document.createElement("canvas"));
  function paint() {
    const el = canvas.current,
      v = view.current,
      d = devicePixelRatio,
      W = el.clientWidth,
      H = el.clientHeight;
    el.width = W * d;
    el.height = H * d;
    const ctx = el.getContext("2d");
    v.s = Math.min(W / w, H / h) * v.z;
    for (const [k, max] of [
      ["x", Math.max(0, (w * v.s - W) / 2)],
      ["y", Math.max(0, (h * v.s - H) / 2)],
    ])
      v[k] = Math.max(-max, Math.min(max, v[k]));
    v.l = (W - w * v.s) / 2 + v.x;
    v.t = (H - h * v.s) / 2 + v.y;
    ctx.scale(d, d);
    ctx.translate(v.l, v.t);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(layer.current, 0, 0, w * v.s, h * v.s);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const f of fields)
      if (!done.has(f.id)) {
        const size = Math.min(17, f.radius * v.s * 0.95);
        if (size < 10) continue;
        ctx.font = "600 " + size + "px system-ui";
        ctx.fillStyle = "#414055";
        ctx.fillText(f.color, (f.x + 0.5) * v.s, (f.y + 0.5) * v.s);
      }
  }
  effect(() => {
    drawFields(layer.current, b, map, done, active);
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(canvas.current);
    const wheel = (e) => {
      e.preventDefault();
      zoom(e.deltaY < 0 ? 1.25 : 0.8, e.offsetX, e.offsetY);
    };
    canvas.current.addEventListener("wheel", wheel, { passive: false });
    const target = canvas.current;
    return () => {
      observer.disconnect();
      target.removeEventListener("wheel", wheel);
    };
  }, [done, active]);
  function zoom(by, x, y) {
    const el = canvas.current,
      v = view.current,
      z = Math.max(1, Math.min(16, v.z * by)),
      ratio = z / v.z;
    v.x =
      v.x * ratio +
      ((x ?? el.clientWidth / 2) - el.clientWidth / 2) * (1 - ratio);
    v.y =
      v.y * ratio +
      ((y ?? el.clientHeight / 2) - el.clientHeight / 2) * (1 - ratio);
    v.z = z;
    paint();
  }
  function pointer(e) {
    const p = points.current,
      el = e.currentTarget,
      v = view.current,
      { offsetX: x, offsetY: y } = e.nativeEvent;
    if (e.type === "pointerdown") {
      el.setPointerCapture(e.pointerId);
      drag.current = p.size > 0;
      p.set(e.pointerId, { x, y, sx: x, sy: y });
      return;
    }
    const a = p.get(e.pointerId);
    if (!a) return;
    if (Math.hypot(x - a.sx, y - a.sy) > 6) drag.current = true;
    if (e.type === "pointermove") {
      if (!drag.current) return;
      const other = [...p.values()].find((t) => t !== a);
      if (other)
        zoom(
          Math.max(1, Math.hypot(x - other.x, y - other.y)) /
            Math.max(1, Math.hypot(a.x - other.x, a.y - other.y)),
          (x + other.x) / 2,
          (y + other.y) / 2,
        );
      else {
        v.x += x - a.x;
        v.y += y - a.y;
        paint();
      }
      a.x = x;
      a.y = y;
      return;
    }
    p.delete(e.pointerId);
    if (e.type !== "pointerup" || drag.current) return;
    const col = Math.floor((x - v.l) / v.s),
      row = Math.floor((y - v.t) / v.s);
    if (col < 0 || col >= w || row < 0 || row >= h) return;
    const id = map[row * w + col];
    if (done.has(id) || fields[id - 1].color !== active) return;
    const next = new Set(done).add(id);
    fill(next);
    if (!preview)
      save(b, next).catch(() =>
        warn(
          "Nie można zapisać postępu. Po zamknięciu strony możesz utracić zmiany.",
        ),
      );
  }
  return (
    <div className="game">
      <div className="bar">
        <strong>
          {complete ? "Gotowe!" : b.title}　{done.size}/{fields.length}
        </strong>
        <div>
          <button aria-label="Pomniejsz" onClick={() => zoom(0.75)}>
            −
          </button>
          <button onClick={() => zoom(0)}>Dopasuj</button>
          <button aria-label="Powiększ" onClick={() => zoom(1.5)}>
            +
          </button>
        </div>
      </div>
      {note && <button onClick={() => warn("")}>{note} ×</button>}
      <div className="desk">
        <canvas
          ref={canvas}
          onPointerDown={pointer}
          onPointerMove={pointer}
          onPointerUp={pointer}
          onPointerCancel={pointer}
        />
        <div className="palette">
          {palette.map((color, i) => (
            <button
              key={i}
              style={{
                background: color,
                color:
                  [1, 3, 5].reduce(
                    (s, j, k) =>
                      s +
                      [0.299, 0.587, 0.114][k] *
                        parseInt(color.slice(j, j + 2), 16),
                    0,
                  ) > 145
                    ? "#171729"
                    : "white",
              }}
              aria-pressed={active === i + 1}
              disabled={!left[i]}
              onClick={() => choose(i + 1)}
            >
              {i + 1}
              <span>{left[i] || "✓"}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
function Admin() {
  const [items, set] = state([]),
    [login, auth] = state(false),
    [error, fail] = state(""),
    [form, edit] = state(null),
    [preview, show] = state(false);
  const [dragging, setDragging] = state(false);
  const [uploading, setUploading] = state(false);

  function upload(files) {
    if (uploading || !files.length) return;
    if (files.length > 1) {
      fail("Dodaj jeden obraz naraz.");
      return;
    }
    const data = new FormData();
    data.append("file", files[0]);
    setUploading(true);
    action(async () => {
      const picture = await api(pics, "POST", data);
      location.href = appRoot + "/admin/" + picture.id;
    }).finally(() => setUploading(false));
  }

  const id = appPath.split("/")[2],
    base = pics + "/" + id,
    p = items.find((a) => a.id === id);
  async function action(fn) {
    try {
      fail("");
      await fn();
    } catch (e) {
      if (e.status === 401) auth(true);
      fail(e.message);
    }
  }
  async function refresh() {
    const all = await api(pics);
    set(all);
    auth(false);
    const p = all.find((a) => a.id === id);
    if (p) edit((old) => old || { title: p.title, settings: p.settings });
  }
  const busy = ["working", "waiting"].includes(p?.job?.state);
  effect(() => {
    action(refresh);
  }, []);
  effect(() => {
    if (busy) {
      const timer = setInterval(() => action(refresh), 1500);
      return () => clearInterval(timer);
    }
  }, [busy]);
  const ready = p?.job?.state === "ready";
  const dirty = JSON.stringify(form?.settings) !== p?.job?.settings;
  const button = (label, fn, disabled = false) => (
    <button disabled={disabled} onClick={() => action(fn)}>
      {label}
    </button>
  );
  const save = () => api(base, "PATCH", form);
  function select(label, key, options) {
    return (
      <label>
        {label}
        <select
          value={form.settings[key]}
          onChange={(e) =>
            edit({
              ...form,
              settings: {
                ...form.settings,
                [key]: key === "mode" ? e.target.value : Number(e.target.value),
              },
            })
          }
        >
          {options.map(([value, name]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </select>
      </label>
    );
  }
  if (preview)
    return (
      <>
        {button("← Edytor", () => show(false))}
        <Game id={id} preview />
      </>
    );
  return (
    <main>
      {error && <p role="alert">{error}</p>}
      {login ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const password = e.target.password.value;
            action(async () => {
              await api(panel + "/login", "POST", { password });
              await refresh();
            });
          }}
        >
          <h2>Panel administratora</h2>
          <input placeholder="Hasło" type="password" name="password" required />
          <button>Zaloguj</button>
        </form>
      ) : (
        <>
          <div className="bar">
            <a href={appRoot + "/admin"}>Wszystkie prace</a>
            {button("Wyloguj", async () => {
              await api(panel + "/logout", "POST");
              location.href = appRoot + "/";
            })}
          </div>
          {!id ? (
            <>
              <h1>Pracownia</h1>
              <label
                className={dragging ? "upload dragging" : "upload"}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "copy";
                  setDragging(true);
                }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget))
                    setDragging(false);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  upload(event.dataTransfer.files);
                }}
              >
                <strong aria-live="polite">
                  {uploading ? "Przesyłam obraz…" : "Przeciągnij tu obraz lub wybierz plik"}
                </strong>
                <small>JPG, PNG lub WebP · do 20 MB</small>
                <input
                  type="file"
                  disabled={uploading}
                  accept="image/jpeg,image/webp,image/png"
                  onChange={(event) => {
                    upload(event.target.files);
                    event.target.value = "";
                  }}
                />
              </label>
              {items.map((a) => (
                <article key={a.id}>
                  <a href={appRoot + "/admin/" + a.id}>
                    {a.title} · {a.active ? "W galerii" : "Szkic"} ·{" "}
                    {a.job?.stage} →
                  </a>
                </article>
              ))}
            </>
          ) : (
            form &&
            p && (
              <>
                <h2>
                  {p.active ? "W galerii" : "Szkic"} · {p.job?.stage}
                </h2>
                <Crop
                  src={base + "/assets/source"}
                  crop={form.settings.crop}
                  onChange={(crop) => {
                    const settings = { ...form.settings };
                    if (crop) settings.crop = crop;
                    else delete settings.crop;
                    edit({ ...form, settings });
                  }}
                />
                <div className="controls">
                  <label>
                    Tytuł
                    <input
                      value={form.title}
                      maxLength={100}
                      onChange={(e) => edit({ ...form, title: e.target.value })}
                    />
                  </label>
                  {select("Tryb", "mode", [
                    ["photo", "Zdjęcie"],
                    ["art", "Ilustracja"],
                  ])}
                  {select("Limit kolorów", "limit", [
                    [32, 32],
                    [64, 64],
                  ])}
                  {form.settings.mode === "photo" &&
                    select("Filtr", "strength", [
                      [2, "Lekki"],
                      [3, "Średni"],
                      [4, "Silny"],
                    ])}
                  {select("Minimalne pole", "size", [
                    [0.0001, "Małe"],
                    [0.0004, "Średnie"],
                    [0.001, "Duże"],
                  ])}
                </div>
                {button(
                  "Zapisz",
                  async () => {
                    await save();
                    await refresh();
                  },
                  busy,
                )}
                {button(
                  "Generuj",
                  async () => {
                    await save();
                    await api(base + "/jobs", "POST");
                    await refresh();
                  },
                  busy,
                )}
                {ready && button("Zagraj próbnie", () => show(true), dirty)}
                {ready &&
                  p.active !== p.draft &&
                  button(
                    "Publikuj",
                    async () => {
                      if (
                        p.active &&
                        !confirm(
                          "Nowa wersja wyzeruje postęp graczy. Kontynuować?",
                        )
                      )
                        return;
                      await save();
                      await api(base + "/publication", "PUT", { id: p.draft });
                      await refresh();
                    },
                    dirty,
                  )}
                {p.active &&
                  button("Wycofaj", async () => {
                    await api(base + "/publication", "DELETE");
                    await refresh();
                  })}
                {ready &&
                  (dirty ? (
                    <p>Wygeneruj ponownie po zmianie ustawień.</p>
                  ) : (
                    <Stats key={p.draft} base={base} />
                  ))}
                <section>
                  {[
                    ...(ready
                      ? [
                          ["filter.png", "Po przygotowaniu"],
                          ["result.png", "Wynik"],
                        ]
                      : []),
                  ].map(([file, text]) => (
                    <article key={file + p.draft}>
                      {text}
                      <img src={base + "/assets/" + file} />
                    </article>
                  ))}
                </section>
              </>
            )
          )}
        </>
      )}
    </main>
  );
}
function Stats({ base }) {
  const [b, set] = state();
  effect(() => {
    api(base + "/assets/board.json").then(set);
  }, []);
  return (
    b && (
      <p>
        {b.palette.length} kolorów · {b.fields.length} pól
      </p>
    )
  );
}
function Demo() {
  const { map, b } = window.demo;
  const [data] = state(
    () =>
      new Uint16Array(
        Uint8Array.from(atob(map), (x) => x.charCodeAt(0)).buffer,
      ),
  );
  return (
    <>
      <header>
        <a href="../index.html">← Porównanie</a>Próba bez zapisu
      </header>
      <Play b={b} map={data} moves={[]} preview />
    </>
  );
}
const [, page, id] = appPath.split("/");
createRoot(document.querySelector("#root")).render(
  window.demo ? (
    <Demo />
  ) : (
    <>
      <header>
        <a href={appRoot + "/"}>
          <i />
          Plamka
        </a>
        <a href={page === "gra" ? appRoot + "/" : appRoot + "/admin"}>
          {page === "gra" ? "← Galeria" : "Pracownia"}
        </a>
      </header>
      {page === "admin" ? (
        <Admin />
      ) : page === "gra" ? (
        <Game id={id} />
      ) : (
        <Gallery />
      )}
    </>
  ),
);
