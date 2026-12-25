import React, { useRef, useState } from "react";

const full = { x: 0, y: 0, width: 1, height: 1 };
const clamp = (value, max) => Math.max(0, Math.min(max, value));

export default function Crop({ src, crop = full, onChange }) {
  const [ratio, setRatio] = useState(1);
  const drag = useRef(null);
  const zoom = 1 / Math.max(crop.width, crop.height);

  function resize(scale, aspect = crop.width / crop.height) {
    const width = Math.min(1, aspect) / scale;
    const height = Math.min(1, 1 / aspect) / scale;
    onChange({
      width,
      height,
      x: clamp(crop.x + (crop.width - width) / 2, 1 - width),
      y: clamp(crop.y + (crop.height - height) / 2, 1 - height),
    });
  }

  return (
    <article className="crop">
      <div className="bar">
        <strong>Kadr</strong>
        <button onClick={() => onChange(null)}>Cały obraz</button>
      </div>
      <div
        className="crop-area"
        style={{
          aspectRatio: ratio,
          width: "min(100%, " + ratio * 420 + "px)",
        }}
        onPointerDown={(event) => {
          const el = event.currentTarget;
          el.setPointerCapture(event.pointerId);
          drag.current = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            box: el.getBoundingClientRect(),
            crop,
          };
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (start?.id !== event.pointerId) return;
          onChange({
            ...start.crop,
            x: clamp(
              start.crop.x + (event.clientX - start.x) / start.box.width,
              1 - start.crop.width,
            ),
            y: clamp(
              start.crop.y + (event.clientY - start.y) / start.box.height,
              1 - start.crop.height,
            ),
          });
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
      >
        <img
          src={src}
          draggable={false}
          alt="Oryginał do kadrowania"
          onLoad={(e) =>
            setRatio(e.target.naturalWidth / e.target.naturalHeight)
          }
        />
        <div
          style={{
            left: crop.x * 100 + "%",
            top: crop.y * 100 + "%",
            width: crop.width * 100 + "%",
            height: crop.height * 100 + "%",
          }}
        />
      </div>
      <div className="crop-options">
        <label>
          Proporcje
          <select
            value={String(
              Number(((ratio * crop.width) / crop.height).toFixed(5)),
            )}
            onChange={(e) => resize(zoom, Number(e.target.value) / ratio)}
          >
            {[
              [ratio, "Oryginalne"],
              [1, "Kwadrat"],
              [3 / 4, "Pion 3:4"],
              [4 / 3, "Poziom 4:3"],
              [16 / 9, "Panorama 16:9"],
            ]
              .filter(([r], i) => !i || r !== ratio)
              .map(([r, label]) => (
                <option key={label} value={Number(r.toFixed(5))}>
                  {label}
                </option>
              ))}
          </select>
        </label>
        <label>
          Powiększenie {zoom.toFixed(1)}×
          <input
            type="range"
            min="1"
            max="8"
            step="0.05"
            value={zoom}
            onChange={(e) => resize(Number(e.target.value))}
          />
        </label>
      </div>
      Przesuń jasną ramkę myszą lub palcem. Do gry trafi jej wnętrze.
    </article>
  );
}
