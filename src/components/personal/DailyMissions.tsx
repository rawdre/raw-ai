"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Check, Dumbbell, Footprints, Sparkles, Utensils } from "lucide-react";
import { dateKey, parseNumber, type GameState, type LogEntry } from "./game";
import { MEALS, POINTS, dayMissions, dayPoints, type MealId } from "./score";

// Meal photos stay on this phone (resized, today's only). The account just records that the
// photo was taken, which is what earns the points.
const PHOTO_KEY = "raw-personal-meal-photos-v1";
const MAX_SIDE = 480;
const JPEG_QUALITY = 0.75;
const MAX_MINUTES = 600;

type TodayPhotos = { day: string; src: Partial<Record<MealId, string>> };

function readPhotos(key: string, today: string): TodayPhotos {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) || "null") as TodayPhotos | null;
    if (parsed?.day === today) return parsed;
  } catch {
    // blocked or corrupted storage: start empty
  }
  return { day: today, src: {} };
}

function shrink(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const g = canvas.getContext("2d");
      URL.revokeObjectURL(url);
      if (!g) return reject(new Error("canvas"));
      g.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", JPEG_QUALITY));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image"));
    };
    img.src = url;
  });
}

type Props = {
  state: GameState;
  update: (change: (prev: GameState) => GameState) => void;
  celebrate: (title: string, detail: string) => void;
  /** Guests log walks here; André logs them in the Missões cards and Strava. */
  canLogMove: boolean;
  /** Per-person storage scope for photos on a shared phone (undefined = André). */
  scope?: string;
  onOpenCali: () => void;
  onEditGoals: () => void;
};

export function DailyMissions({ state, update, celebrate, canLogMove, scope, onOpenCali, onEditGoals }: Props) {
  const today = dateKey();
  const missions = dayMissions(state, today);
  const points = dayPoints(state, today);
  const key = `${PHOTO_KEY}:${scope ?? "andre"}`;
  const [photos, setPhotos] = useState<TodayPhotos>({ day: today, src: {} });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setPhotos(readPhotos(key, today)), [key, today]);

  function finishCheck(next: GameState) {
    if (!dayMissions(state, today).allDone && dayMissions(next, today).allDone) {
      celebrate("Dia completo", `Todas as missões de hoje · +${POINTS.combo} bônus`);
    }
  }

  async function addMeal(id: MealId, file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Escolha uma foto.");
    try {
      const src = await shrink(file);
      const nextPhotos = { day: today, src: { ...photos.src, [id]: src } };
      try {
        window.localStorage.setItem(key, JSON.stringify(nextPhotos));
      } catch {
        // no room on the phone: the points still count, the picture just is not kept
      }
      setPhotos(nextPhotos);
      setError(null);
      const had = (state.meals[today] ?? []).includes(id);
      const change = (prev: GameState): GameState => ({ ...prev, meals: { ...prev.meals, [today]: [...new Set([...(prev.meals[today] ?? []), id])] } });
      update(change);
      if (!had) {
        celebrate("Refeição registrada", `${MEALS.find((m) => m.id === id)?.label} · +${POINTS.meal}`);
        finishCheck(change(state));
      }
    } catch {
      setError("Não consegui ler essa foto. Tente outra.");
    }
  }

  function addMove(minutes: number, km: number | null) {
    const entry: LogEntry = { id: `${Date.now()}`, date: today, activity: "walk", minutes, km };
    const change = (prev: GameState): GameState => ({ ...prev, log: [...prev.log, entry] });
    update(change);
    celebrate("Caminhada registrada", `${minutes} min · +${Math.min(POINTS.moveDayCap, minutes * POINTS.movePerMin)}`);
    finishCheck(change(state));
  }

  const left = [!missions.cali, !missions.move.done, ...missions.meals.map((m) => !m.done)].filter(Boolean).length;

  return (
    <section className="gz-today" aria-labelledby="gz-today-title">
      <header className="gz-today-head">
        <div>
          <p className="pz-kicker">Missões de hoje</p>
          <h2 id="gz-today-title" className="pz-poster pz-h2">
            {missions.allDone ? "Dia completo" : `${left} ${left === 1 ? "missão" : "missões"} na rua`}
          </h2>
        </div>
        <p className="gz-today-points">
          <strong className="pz-poster">{points}</strong>
          <span>pontos hoje</span>
        </p>
      </header>

      <ul className="gz-missions">
        <li className={missions.cali ? "gz-mission done" : "gz-mission"}>
          <Dumbbell size={20} aria-hidden="true" />
          <div>
            <strong>Treino de 15 minutos</strong>
            <span>+{POINTS.cali} pontos</span>
          </div>
          {missions.cali ? (
            <Check size={18} aria-label="Feito" />
          ) : (
            <button type="button" className="pz-btn pz-btn-hot" onClick={onOpenCali}>
              Treinar
            </button>
          )}
        </li>

        <li className={missions.move.done ? "gz-mission done" : "gz-mission"}>
          <Footprints size={20} aria-hidden="true" />
          <div>
            <strong>
              Caminhada · {missions.move.minutes}/{missions.move.goal} min
            </strong>
            <span>+{POINTS.movePerMin} ponto por minuto</span>
            <div className="pz-bar gz-bar" role="progressbar" aria-valuemin={0} aria-valuemax={missions.move.goal} aria-valuenow={Math.min(missions.move.minutes, missions.move.goal)} aria-label="Minutos de caminhada hoje">
              <div className="pz-bar-fill pz-bar-cyan" style={{ width: `${Math.min(100, (missions.move.minutes / missions.move.goal) * 100)}%` }} />
            </div>
            {canLogMove && <MoveForm onLog={addMove} />}
          </div>
          {missions.move.done && <Check size={18} aria-label="Feito" />}
        </li>

        {missions.meals.map((m) => (
          <MealSlot key={m.id} id={m.id} done={m.done} src={photos.src[m.id]} onPick={(f) => addMeal(m.id, f)} />
        ))}
      </ul>

      <p className="gz-today-foot">
        <Sparkles size={13} aria-hidden="true" /> Tudo feito no dia: +{POINTS.combo} de bônus.{" "}
        <button type="button" className="pz-link" onClick={onEditGoals}>
          Mudar minhas metas
        </button>
      </p>
      {error && (
        <p className="pz-err" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

function MealSlot({ id, done, src, onPick }: { id: MealId; done: boolean; src?: string; onPick: (file: File | undefined) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const label = MEALS.find((m) => m.id === id)?.label ?? id;
  return (
    <li className={done ? "gz-mission done" : "gz-mission"}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={label} className="gz-meal-thumb" />
      ) : (
        <Utensils size={20} aria-hidden="true" />
      )}
      <div>
        <strong>Foto · {label}</strong>
        <span>+{POINTS.meal} pontos</span>
      </div>
      {done && !src ? (
        <Check size={18} aria-label="Feito" />
      ) : (
        <button type="button" className={done ? "pz-link" : "pz-btn"} onClick={() => input.current?.click()} aria-label={`${done ? "Trocar" : "Tirar"} foto: ${label}`}>
          {done ? "Trocar" : <Camera size={16} aria-hidden="true" />}
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          onPick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </li>
  );
}

function MoveForm({ onLog }: { onLog: (minutes: number, km: number | null) => void }) {
  const [minutes, setMinutes] = useState("");
  const [km, setKm] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const mins = parseNumber(minutes);
    if (mins === null || mins > MAX_MINUTES) return setError(`Minutos entre 1 e ${MAX_MINUTES}.`);
    const distance = km.trim() ? parseNumber(km) : null;
    if (km.trim() && distance === null) return setError("Km inválido.");
    onLog(Math.round(mins), distance);
    setMinutes("");
    setKm("");
    setError(null);
  }

  return (
    <form onSubmit={submit} className="pz-act-form gz-move-form">
      <input className="pz-input" inputMode="numeric" placeholder="min" aria-label="Minutos de caminhada" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
      <input className="pz-input" inputMode="decimal" placeholder="km (opc.)" aria-label="Quilômetros" value={km} onChange={(e) => setKm(e.target.value)} />
      <button type="submit" className="pz-btn pz-btn-hot">
        Registrar
      </button>
      {error && (
        <p className="pz-err" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
