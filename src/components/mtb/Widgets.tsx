"use client";

import { useEffect, useState } from "react";
import { band, recommendTrail, TRAILS, type Band, type QuizAnswers, type Trail } from "@/lib/mtb/trails";
import type { Lang } from "@/lib/mtb/types";

const T = {
  en: { all: "All", beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced", noGps: "No fixed trailhead in the book (start varies)", dry: "☀️ Dry season · May–Sep", rainy: "🌧️ Rainy season · Oct–Apr", yours: "Your trail", ride: "Ride it →", again: "Start over",
    q: [["How much have you ridden off-road?", ["Never", "A few times", "I ride every week", "I race"]], ["Longest ride you'd enjoy?", ["Up to 10 km", "Up to 25 km", "Up to 50 km", "Bring on 100"]], ["Creeks and waterfalls on the way?", ["Yes, please", "Not needed"]], ["Staying near the north (Sobradinho, Fercal, Grande Colorado)?", ["Yes", "No / anywhere"]]] },
  pt: { all: "Todas", beginner: "Iniciante", intermediate: "Intermediária", advanced: "Avançada", noGps: "Sem ponto de partida fixo no livro (a largada varia)", dry: "☀️ A seca · mai–set", rainy: "🌧️ As chuvas · out–abr", yours: "Sua trilha", ride: "Bora pedalar →", again: "Recomeçar",
    q: [["Quanto você já pedalou na terra?", ["Nunca", "Algumas vezes", "Pedalo toda semana", "Eu competo"]], ["Qual o pedal mais longo que você curtiria?", ["Até 10 km", "Até 25 km", "Até 50 km", "Manda 100"]], ["Riachos e cachoeiras no caminho?", ["Sim, por favor", "Não precisa"]], ["Vai ficar no norte (Sobradinho, Fercal, Grande Colorado)?", ["Sim", "Não / tanto faz"]]] },
  es: { all: "Todos", beginner: "Principiante", intermediate: "Intermedio", advanced: "Avanzado", noGps: "Sin punto de salida fijo en el libro (la salida varía)", dry: "☀️ Temporada seca · may–sep", rainy: "🌧️ Temporada de lluvias · oct–abr", yours: "Tu sendero", ride: "¡A pedalear! →", again: "Empezar de nuevo",
    q: [["¿Cuánto has pedaleado fuera del asfalto?", ["Nunca", "Algunas veces", "Pedaleo cada semana", "Compito"]], ["¿La salida más larga que disfrutarías?", ["Hasta 10 km", "Hasta 25 km", "Hasta 50 km", "Dame 100"]], ["¿Arroyos y cascadas en el camino?", ["Sí, por favor", "No hace falta"]], ["¿Te quedas en el norte (Sobradinho, Fercal, Grande Colorado)?", ["Sí", "No / da igual"]]] },
} as const;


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
export function SeasonToggle({ onChange, lang }: { onChange: (bg: string | null) => void; lang: Lang }) {
  const [season, setSeason] = useState<"dry" | "rainy">("dry");
  const pick = (s: "dry" | "rainy") => { setSeason(s); onChange(s === "dry" ? "golden-singletrack" : "tv-tower-storm"); };
  return (
    <div className="mtb-seasons" role="group" aria-label="Season">
      <button type="button" aria-pressed={season === "dry"} onClick={() => pick("dry")}>{T[lang].dry}</button>
      <button type="button" aria-pressed={season === "rainy"} onClick={() => pick("rainy")}>{T[lang].rainy}</button>
    </div>
  );
}

/** Asks the book reader to turn to a trail's page (see MtbReader's GOTO_EVENT listener). */
const jumpTo = (t: Trail) => window.dispatchEvent(new CustomEvent("mtb-goto", { detail: `${t.chapter}-${t.scene}` }));

// Map frame: the DF trailheads in the book, plus Brasília's center as a landmark.
const BOUNDS = { latN: -15.42, latS: -15.88, lonW: -48.25, lonE: -47.78 };
const CENTER = { lat: -15.7939, lon: -47.8828 };
const project = (lat: number, lon: number) => ({
  x: ((lon - BOUNDS.lonW) / (BOUNDS.lonE - BOUNDS.lonW)) * 100,
  y: ((BOUNDS.latN - lat) / (BOUNDS.latN - BOUNDS.latS)) * 100,
});

/** Every trailhead with GPS in the book, filterable by difficulty; tap a pin to jump to the trail. */
export function TrailMap({ lang }: { lang: Lang }) {
  const t = T[lang];
  const [filter, setFilter] = useState<Band | "all">("all");
  const shown = TRAILS.filter((tr) => filter === "all" || band(tr.difficulty) === filter);
  const pins = new Map<string, Trail[]>();
  for (const tr of shown) if (tr.lat != null && tr.lon != null) {
    const k = `${tr.lat},${tr.lon}`;
    pins.set(k, [...(pins.get(k) ?? []), tr]);
  }
  const noGps = shown.filter((tr) => tr.lat == null);
  const c = project(CENTER.lat, CENTER.lon);
  return (
    <div className="mtb-map">
      <div className="mtb-chips" role="group" aria-label="Difficulty">
        {(["all", "beginner", "intermediate", "advanced"] as const).map((b) => (
          <button key={b} type="button" aria-pressed={filter === b} onClick={() => setFilter(b)}>{t[b]}</button>
        ))}
      </div>
      <div className="mtb-map__frame">
        <span className="mtb-map__center" style={{ left: `${c.x}%`, top: `${c.y}%` }}>★ Brasília</span>
        <span className="mtb-map__n">N ↑</span>
        {[...pins.values()].map((group) => {
          const p = project(group[0].lat!, group[0].lon!);
          return (
            <div key={`${group[0].lat}`} className="mtb-pin-group" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
              {group.map((tr) => (
                <button key={tr.n} type="button" className={`mtb-pin mtb-pin--${band(tr.difficulty)}`} onClick={() => jumpTo(tr)} title={`${tr.n}. ${tr.name}`} aria-label={`${tr.n}. ${tr.name}`}>
                  <span>{tr.n}</span>
                </button>
              ))}
            </div>
          );
        })}
      </div>
      <ol className="mtb-map__list">
        {shown.map((tr) => (
          <li key={tr.n}>
            <button type="button" onClick={() => jumpTo(tr)}>
              <b className={`mtb-dot mtb-pin--${band(tr.difficulty)}`}>{tr.n}</b> <span>{tr.name}</span> <i>{tr.distance}</i>
            </button>
          </li>
        ))}
      </ol>
      {noGps.length > 0 && <p className="mtb-map__note">{t.noGps}: {noGps.map((tr) => tr.n).join(", ")}</p>}
    </div>
  );
}

const QUESTIONS: { key: keyof QuizAnswers; values: QuizAnswers[keyof QuizAnswers][] }[] = [
  { key: "experience", values: [1, 2, 3, 4] },
  { key: "range", values: [10, 25, 50, 100] },
  { key: "water", values: [true, false] },
  { key: "north", values: [true, false] },
];

/** Four questions → one trail from the book to start with. */
export function TrailQuiz({ lang }: { lang: Lang }) {
  const t = T[lang];
  const [answers, setAnswers] = useState<Partial<QuizAnswers>>({});
  const step = QUESTIONS.findIndex((q) => answers[q.key] === undefined);
  const done = step === -1;
  const result = done ? recommendTrail(answers as QuizAnswers) : null;
  return (
    <div className="mtb-quiz">
      {!done && (
        <>
          <p className="mtb-quiz__step">{step + 1} / {QUESTIONS.length}</p>
          <p className="mtb-quiz__q">{t.q[step][0]}</p>
          <div className="mtb-chips">
            {QUESTIONS[step].values.map((value, i) => (
              <button key={String(value)} type="button" onClick={() => setAnswers({ ...answers, [QUESTIONS[step].key]: value })}>{t.q[step][1][i]}</button>
            ))}
          </div>
        </>
      )}
      {result && (
        <div className="mtb-quiz__result">
          <p className="mtb-quiz__step">{t.yours}</p>
          <p className="mtb-quiz__q">{result.n}. {result.name}</p>
          <p>{result.distance} · {result.difficulty}</p>
          <div className="mtb-chips">
            <button type="button" onClick={() => jumpTo(result)}>{t.ride}</button>
            <button type="button" onClick={() => setAnswers({})}>{t.again}</button>
          </div>
        </div>
      )}
    </div>
  );
}
