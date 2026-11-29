"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, Camera, Check, Plus, Sparkles, Utensils } from "lucide-react";
import { dateKey, parseNumber, type GameState, type LogEntry } from "./game";
import { MEALS, POINTS, SPORTS, SPORT_IDS, completedDays, dayMissions, dayPoints, missionLabel, type MealId, type MissionStatus, type SportId } from "./score";
import { chapterFor, type Chapter } from "./story";
import { NarratedStory } from "./StoryDiary";
import { SPORT_ICONS } from "./GoalsSetup";

// Meal photos stay on this phone (resized, today's only). The account just records that the
// photo was taken, which is what earns the points.
const PHOTO_KEY = "raw-personal-meal-photos-v1";
const MAX_SIDE = 480;
const JPEG_QUALITY = 0.75;
const MAX_MINUTES = 600;
const MAX_KM = 300;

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
  /** Per-person storage scope for photos on a shared phone (undefined = André). */
  scope?: string;
  onOpenCali: () => void;
  onEditGoals: () => void;
};

export function DailyMissions({ state, update, celebrate, scope, onOpenCali, onEditGoals }: Props) {
  const today = dateKey();
  const day = dayMissions(state, today);
  const points = dayPoints(state, today);
  const key = `${PHOTO_KEY}:${scope ?? "andre"}`;
  const [photos, setPhotos] = useState<TodayPhotos>({ day: today, src: {} });
  const [error, setError] = useState<string | null>(null);
  const [extraOpen, setExtraOpen] = useState(false);
  const [story, setStory] = useState<Chapter | null>(null);

  useEffect(() => setPhotos(readPhotos(key, today)), [key, today]);

  function finishCheck(change: (prev: GameState) => GameState) {
    const next = change(state);
    if (!day.allDone && dayMissions(next, today).allDone) {
      celebrate("Dia completo", `Todas as missões de hoje · +${POINTS.combo} bônus`);
      // Finishing the day is the end-of-day mission: it plays the next story chapter.
      setStory(chapterFor(completedDays(next)));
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
        finishCheck(change);
      }
    } catch {
      setError("Não consegui ler essa foto. Tente outra.");
    }
  }

  function addSport(sport: SportId, minutes: number, km: number | null) {
    const entry: LogEntry = { id: `${Date.now()}`, date: today, activity: sport, minutes, km };
    const change = (prev: GameState): GameState => ({ ...prev, log: [...prev.log, entry] });
    update(change);
    celebrate(`${SPORTS[sport].label} registrada`, `${minutes} min${km ? ` · ${km} km` : ""} · +${minutes * POINTS.movePerMin}`);
    finishCheck(change);
    setExtraOpen(false);
  }

  const chosen = new Set(day.missions.map((m) => m.mission.kind));
  const extras = SPORT_IDS.filter((s) => !chosen.has(s));
  const left = [...day.missions.filter((m) => !m.done), ...day.meals.filter((m) => !m.done)].length;

  return (
    <section className="gz-today" aria-labelledby="gz-today-title">
      <header className="gz-today-head">
        <div>
          <p className="pz-kicker">Missões de hoje</p>
          <h2 id="gz-today-title" className="pz-poster pz-h2">
            {day.allDone ? "Dia completo" : `${left} ${left === 1 ? "missão" : "missões"} na rua`}
          </h2>
        </div>
        <p className="gz-today-points">
          <strong className="pz-poster">{points}</strong>
          <span>pontos hoje</span>
        </p>
      </header>

      <ul className="gz-missions">
        {day.missions.map((m) =>
          m.mission.kind === "cali" ? (
            <CaliRow key="cali" done={m.done} onOpen={onOpenCali} />
          ) : (
            <SportRow key={m.mission.kind} status={m} onLog={(min, km) => addSport(m.mission.kind as SportId, min, km)} />
          ),
        )}
        {day.meals.map((m) => (
          <MealSlot key={m.id} id={m.id} done={m.done} src={photos.src[m.id]} onPick={(f) => addMeal(m.id, f)} />
        ))}
      </ul>

      {day.allDone && (
        <button type="button" className="pz-btn pz-btn-hot gz-story-btn" onClick={() => setStory(chapterFor(completedDays(state)))}>
          <BookOpen size={16} aria-hidden="true" /> Dia completo · ver o capítulo de hoje
        </button>
      )}

      {extras.length > 0 &&
        (extraOpen ? (
          <ExtraForm sports={extras} onLog={addSport} onCancel={() => setExtraOpen(false)} />
        ) : (
          <button type="button" className="pz-link gz-extra-btn" onClick={() => setExtraOpen(true)}>
            <Plus size={14} aria-hidden="true" /> Fez outra coisa hoje? Registrar ({extras.map((s) => SPORTS[s].label.toLowerCase()).join(", ")}) · também dá pontos
          </button>
        ))}

      <p className="gz-today-foot">
        <Sparkles size={13} aria-hidden="true" /> Tudo o que você registra dá pontos ({POINTS.movePerMin} por minuto). Missões completas: +{POINTS.combo} de bônus.{" "}
        <button type="button" className="pz-link" onClick={onEditGoals}>
          Mudar minhas missões
        </button>
      </p>
      {error && (
        <p className="pz-err" role="alert">
          {error}
        </p>
      )}
      {story && <NarratedStory chapter={story} onClose={() => setStory(null)} />}
    </section>
  );
}

function CaliRow({ done, onOpen }: { done: boolean; onOpen: () => void }) {
  const Icon = SPORT_ICONS.cali;
  return (
    <li className={done ? "gz-mission done" : "gz-mission"}>
      <Icon size={20} aria-hidden="true" />
      <div>
        <strong>Treino de 15 minutos</strong>
        <span>+{POINTS.cali} pontos · libera o próximo capítulo</span>
      </div>
      {done ? (
        <Check size={18} aria-label="Feito" />
      ) : (
        <button type="button" className="pz-btn pz-btn-hot" onClick={onOpen}>
          Treinar
        </button>
      )}
    </li>
  );
}

function SportRow({ status, onLog }: { status: MissionStatus; onLog: (minutes: number, km: number | null) => void }) {
  const { mission, done, progress } = status;
  const sport = mission.kind as SportId;
  const Icon = SPORT_ICONS[sport];
  const [open, setOpen] = useState(false);
  return (
    <li className={done ? "gz-mission done" : "gz-mission"}>
      <Icon size={20} aria-hidden="true" />
      <div>
        <strong>
          {missionLabel(mission)} · {progress}/{mission.target} {mission.unit}
        </strong>
        <span>{SPORTS[sport].hint} Strava entra sozinho.</span>
        <div className="pz-bar gz-bar" role="progressbar" aria-valuemin={0} aria-valuemax={mission.target} aria-valuenow={Math.min(progress, mission.target)} aria-label={`Progresso: ${SPORTS[sport].label}`}>
          <div className="pz-bar-fill pz-bar-cyan" style={{ width: `${Math.min(100, (progress / mission.target) * 100)}%` }} />
        </div>
        {open && (
          <LogForm
            needsKm={mission.unit === "km"}
            label={SPORTS[sport].label}
            onLog={(min, km) => {
              onLog(min, km);
              setOpen(false);
            }}
          />
        )}
      </div>
      {done ? (
        <Check size={18} aria-label="Feito" />
      ) : (
        !open && (
          <button type="button" className="pz-btn" onClick={() => setOpen(true)} aria-label={`Registrar ${SPORTS[sport].label}`}>
            <Plus size={16} aria-hidden="true" />
          </button>
        )
      )}
    </li>
  );
}

function ExtraForm({ sports, onLog, onCancel }: { sports: SportId[]; onLog: (sport: SportId, minutes: number, km: number | null) => void; onCancel: () => void }) {
  const [sport, setSport] = useState<SportId>(sports[0]);
  return (
    <div className="gz-extra">
      <div className="gz-chips" role="group" aria-label="Qual atividade">
        {sports.map((s) => (
          <button key={s} type="button" className={sport === s ? "gz-chip on" : "gz-chip"} aria-pressed={sport === s} onClick={() => setSport(s)}>
            {SPORTS[s].label}
          </button>
        ))}
      </div>
      <LogForm needsKm={false} label={SPORTS[sport].label} onLog={(min, km) => onLog(sport, min, km)} />
      <button type="button" className="pz-link" onClick={onCancel}>
        Cancelar
      </button>
    </div>
  );
}

function LogForm({ needsKm, label, onLog }: { needsKm: boolean; label: string; onLog: (minutes: number, km: number | null) => void }) {
  const [minutes, setMinutes] = useState("");
  const [km, setKm] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const mins = parseNumber(minutes);
    if (mins === null || mins > MAX_MINUTES) return setError(`Minutos entre 1 e ${MAX_MINUTES}.`);
    const distance = km.trim() ? parseNumber(km) : null;
    if (km.trim() && (distance === null || distance > MAX_KM)) return setError("Km inválido.");
    if (needsKm && distance === null) return setError("Sua meta é em km: informe a distância.");
    onLog(Math.round(mins), distance === null ? null : Math.round(distance * 10) / 10);
    setMinutes("");
    setKm("");
    setError(null);
  }

  return (
    <form onSubmit={submit} className="pz-act-form gz-move-form">
      <input className="pz-input" inputMode="numeric" placeholder="min" aria-label={`Minutos de ${label}`} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
      <input className="pz-input" inputMode="decimal" placeholder={needsKm ? "km" : "km (opc.)"} aria-label={`Quilômetros de ${label}`} value={km} onChange={(e) => setKm(e.target.value)} />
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
