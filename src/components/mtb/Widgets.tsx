"use client";

import { useEffect, useState } from "react";
import { band, recommendTrail, TRAILS, type Band, type QuizAnswers, type Trail } from "@/lib/mtb/trails";

const BAND_LABEL: Record<Band, string> = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" };

function readJson<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}
function writeJson(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode: ticks just aren't remembered */ }
}

/** A list the reader can tick off. Ticks are remembered on this device. */
export function Checklist({ id, items }: { id: string; items: string[] }) {
  const key = `mtb-check-${id}`;
  const [done, setDone] = useState<number[]>([]);
  useEffect(() => { setDone(readJson<number[]>(key, [])); }, [key]);
  const toggle = (i: number) => {
    const next = done.includes(i) ? done.filter((x) => x !== i) : [...done, i];
    setDone(next);
    writeJson(key, next);
  };
  return (
    <div className="mtb-checklist">
      <p className="mtb-checklist__count">{done.length} / {items.length} ✓</p>
      <ul>
        {items.map((item, i) => (
          <li key={i}>
            <label>
              <input type="checkbox" checked={done.includes(i)} onChange={() => toggle(i)} />
              <span>{item}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Repaints the backdrop: dry-season gold or rainy-season storm. */
export function SeasonToggle({ onChange }: { onChange: (bg: string | null) => void }) {
  const [season, setSeason] = useState<"dry" | "rainy">("dry");
  const pick = (s: "dry" | "rainy") => { setSeason(s); onChange(s === "dry" ? "golden-singletrack" : "tv-tower-storm"); };
  return (
    <div className="mtb-seasons" role="group" aria-label="Season">
      <button type="button" aria-pressed={season === "dry"} onClick={() => pick("dry")}>☀️ A seca · May–Sep</button>
      <button type="button" aria-pressed={season === "rainy"} onClick={() => pick("rainy")}>🌧️ As chuvas · Oct–Apr</button>
    </div>
  );
}

const jumpTo = (t: Trail) => document.getElementById(`${t.chapter}-${t.scene}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

// Map frame: the DF trailheads in the book, plus Brasília's center as a landmark.
const BOUNDS = { latN: -15.42, latS: -15.88, lonW: -48.25, lonE: -47.78 };
const CENTER = { lat: -15.7939, lon: -47.8828 };
const project = (lat: number, lon: number) => ({
  x: ((lon - BOUNDS.lonW) / (BOUNDS.lonE - BOUNDS.lonW)) * 100,
  y: ((BOUNDS.latN - lat) / (BOUNDS.latN - BOUNDS.latS)) * 100,
});

/** Every trailhead with GPS in the book, filterable by difficulty; tap a pin to jump to the trail. */
export function TrailMap() {
  const [filter, setFilter] = useState<Band | "all">("all");
  const shown = TRAILS.filter((t) => filter === "all" || band(t.difficulty) === filter);
  const pins = new Map<string, Trail[]>();
  for (const t of shown) if (t.lat != null && t.lon != null) {
    const k = `${t.lat},${t.lon}`;
    pins.set(k, [...(pins.get(k) ?? []), t]);
  }
  const noGps = shown.filter((t) => t.lat == null);
  const c = project(CENTER.lat, CENTER.lon);
  return (
    <div className="mtb-map">
      <div className="mtb-chips" role="group" aria-label="Difficulty">
        {(["all", "beginner", "intermediate", "advanced"] as const).map((b) => (
          <button key={b} type="button" aria-pressed={filter === b} onClick={() => setFilter(b)}>{b === "all" ? "All" : BAND_LABEL[b]}</button>
        ))}
      </div>
      <div className="mtb-map__frame">
        <span className="mtb-map__center" style={{ left: `${c.x}%`, top: `${c.y}%` }}>★ Brasília</span>
        <span className="mtb-map__n">N ↑</span>
        {[...pins.values()].map((group) => {
          const p = project(group[0].lat!, group[0].lon!);
          return (
            <div key={`${group[0].lat}`} className="mtb-pin-group" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
              {group.map((t) => (
                <button key={t.n} type="button" className={`mtb-pin mtb-pin--${band(t.difficulty)}`} onClick={() => jumpTo(t)} title={`${t.n}. ${t.name}`} aria-label={`${t.n}. ${t.name}`}>
                  <span>{t.n}</span>
                </button>
              ))}
            </div>
          );
        })}
      </div>
      <ol className="mtb-map__list">
        {shown.map((t) => (
          <li key={t.n}>
            <button type="button" onClick={() => jumpTo(t)}>
              <b className={`mtb-dot mtb-pin--${band(t.difficulty)}`}>{t.n}</b> <span>{t.name}</span> <i>{t.distance}</i>
            </button>
          </li>
        ))}
      </ol>
      {noGps.length > 0 && <p className="mtb-map__note">No fixed trailhead in the book (start varies): {noGps.map((t) => t.n).join(", ")}</p>}
    </div>
  );
}

const QUESTIONS: { key: keyof QuizAnswers; q: string; options: [string, QuizAnswers[keyof QuizAnswers]][] }[] = [
  { key: "experience", q: "How much have you ridden off-road?", options: [["Never", 1], ["A few times", 2], ["I ride every week", 3], ["I race", 4]] },
  { key: "range", q: "Longest ride you'd enjoy?", options: [["Up to 10 km", 10], ["Up to 25 km", 25], ["Up to 50 km", 50], ["Bring on 100", 100]] },
  { key: "water", q: "Creeks and waterfalls on the way?", options: [["Yes, please", true], ["Not needed", false]] },
  { key: "north", q: "Staying near the north (Sobradinho, Fercal, Grande Colorado)?", options: [["Yes", true], ["No / anywhere", false]] },
];

/** Four questions → one trail from the book to start with. */
export function TrailQuiz() {
  const [answers, setAnswers] = useState<Partial<QuizAnswers>>({});
  const step = QUESTIONS.findIndex((q) => answers[q.key] === undefined);
  const done = step === -1;
  const result = done ? recommendTrail(answers as QuizAnswers) : null;
  return (
    <div className="mtb-quiz">
      {!done && (
        <>
          <p className="mtb-quiz__step">{step + 1} / {QUESTIONS.length}</p>
          <p className="mtb-quiz__q">{QUESTIONS[step].q}</p>
          <div className="mtb-chips">
            {QUESTIONS[step].options.map(([label, value]) => (
              <button key={label} type="button" onClick={() => setAnswers({ ...answers, [QUESTIONS[step].key]: value })}>{label}</button>
            ))}
          </div>
        </>
      )}
      {result && (
        <div className="mtb-quiz__result">
          <p className="mtb-quiz__step">Your trail</p>
          <p className="mtb-quiz__q">{result.n}. {result.name}</p>
          <p>{result.distance} · {result.difficulty}</p>
          <div className="mtb-chips">
            <button type="button" onClick={() => jumpTo(result)}>Ride it →</button>
            <button type="button" onClick={() => setAnswers({})}>Start over</button>
          </div>
        </div>
      )}
    </div>
  );
}
