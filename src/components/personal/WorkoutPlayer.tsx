"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Music, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import { MOVES, buildSession, formatClock, movePoster, moveVideo, sessionSeconds, XP_PER_SESSION, type MoveId, type Step, type Week } from "./calisthenics";
import { useCueAudio, useScrollLock, useWakeLock } from "./playerEffects";
import { useCoachVoice } from "./useCoachVoice";
import { EVENT_LINES, STORY_LINES, cueLines, pickLine, pushLine, sessionClipIds } from "./voice";
import { storyClipId, type Chapter } from "./story";
import { StoryScene } from "./StoryScene";
import { appUrl, embedUrl, type Track } from "./music";

const INTRO_SECONDS = 5; // time to hit play on the music before the first move
const TICK_MS = 200;
const BEEP_FROM = 3;
const RING_RADIUS = 54;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

const KIND_LABEL: Record<Step["kind"], string> = { warm: "Aquecimento", work: "Round", rest: "Descanso", cool: "Desaquecimento" };

type Props = {
  week: Week;
  day: number;
  /** False when today's session is already logged: this run is extra and earns nothing. */
  counts: boolean;
  music: Track | null;
  onFinish: () => void;
  onClose: () => void;
  /** Shown under "Missão cumprida": the scoreboard. */
  after?: React.ReactNode;
  /** The story chapter this workout unlocks (only when it counts). */
  chapter?: Chapter | null;
};

export function WorkoutPlayer({ week, day: startDay, counts: startCounts, music, onFinish, onClose, after, chapter: startChapter }: Props) {
  // Frozen at start: finishing logs today's session, which flips the parent's props mid-celebration.
  const [counts] = useState(startCounts);
  const [day] = useState(startDay);
  const [chapter] = useState(startCounts ? (startChapter ?? null) : null);
  const [storyOpen, setStoryOpen] = useState(true);
  const steps = useMemo(() => buildSession(week), [week]);
  const total = sessionSeconds(steps);
  const [index, setIndex] = useState(-1); // -1 = the 3-2-1 intro
  const [left, setLeft] = useState(INTRO_SECONDS);
  const [paused, setPaused] = useState(false);
  const [done, setDone] = useState(false);
  const [sound, setSound] = useState(true);
  const [confirmExit, setConfirmExit] = useState(false);
  const [broken, setBroken] = useState<Partial<Record<MoveId, boolean>>>({});
  const [musicOpen, setMusicOpen] = useState(Boolean(music));
  useScrollLock();

  const endAt = useRef(Date.now() + INTRO_SECONDS * 1000);
  const pausedLeft = useRef(0);
  const indexRef = useRef(-1);
  const lastBeep = useRef<number | null>(null);
  const finished = useRef(false);
  const { beep, say } = useCueAudio(sound);
  const clipIds = useMemo(() => [...sessionClipIds(steps), ...(chapter ? [storyClipId(chapter.day)] : [])], [steps, chapter]);
  const coach = useCoachVoice(sound, clipIds, say);
  const seed = week.n * 7 + day; // lines change day to day, stay put within a session
  const pushedAt = useRef<number | null>(null);
  useWakeLock(!done);

  // André opens the mission while the 3-2-1 runs.
  const introSaid = useRef(false);
  useEffect(() => {
    if (introSaid.current) return;
    introSaid.current = true;
    coach.play([pickLine(EVENT_LINES.intro, seed)]);
  }, [coach, seed]);

  const goTo = useCallback(
    (next: number) => {
      if (next >= steps.length) {
        setDone(true);
        beep(880, 0.6);
        const story = chapter ? STORY_LINES.find((l) => l.id === storyClipId(chapter.day)) : undefined;
        coach.play([counts ? pickLine(EVENT_LINES.done, seed) : EVENT_LINES.extra[0], ...(story ? [story] : [])]);
        if (!finished.current) {
          finished.current = true;
          onFinish();
        }
        return;
      }
      const target = Math.max(0, next);
      const step = steps[target];
      indexRef.current = target;
      setIndex(target);
      endAt.current = Date.now() + step.seconds * 1000;
      pausedLeft.current = step.seconds * 1000;
      setLeft(step.seconds);
      lastBeep.current = null;
      beep(step.kind === "rest" ? 440 : 660, 0.25);
      pushedAt.current = null;
      coach.play(cueLines(steps, target, seed));
    },
    [steps, beep, coach, seed, counts, chapter, onFinish],
  );

  useEffect(() => {
    if (paused || done) return;
    const timer = window.setInterval(() => {
      const ms = endAt.current - Date.now();
      const secs = Math.max(0, ms / 1000);
      setLeft(secs);
      const whole = Math.ceil(secs);
      if (whole > 0 && whole <= BEEP_FROM && lastBeep.current !== whole) {
        lastBeep.current = whole;
        beep(520, 0.12);
      }
      // Halfway through a work interval, André pushes (unless he is still talking).
      const at = indexRef.current;
      const current = steps[at];
      if (current?.kind === "work" && pushedAt.current !== at && secs <= current.seconds / 2) {
        pushedAt.current = at;
        const line = pushLine(steps, at, seed);
        if (line && !coach.busy()) coach.play([line]);
      }
      if (ms <= 0) goTo(indexRef.current + 1);
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [paused, done, goTo, beep, steps, seed, coach]);

  function togglePause() {
    if (paused) {
      endAt.current = Date.now() + pausedLeft.current;
      setPaused(false);
    } else {
      pausedLeft.current = Math.max(0, endAt.current - Date.now());
      setPaused(true);
    }
  }

  const step: Step = steps[Math.max(0, index)];
  const shown: Step = step.kind === "rest" ? (steps[index + 1] ?? step) : step;
  const move = MOVES[shown.move];
  const intro = index < 0;
  const before = steps.slice(0, Math.max(0, index)).reduce((s, x) => s + x.seconds, 0);
  const elapsed = intro ? 0 : before + (step.seconds - left);
  const stepFraction = intro ? left / INTRO_SECONDS : left / step.seconds;
  const kindLabel = step.kind === "work" ? `${KIND_LABEL.work} ${step.round}/2` : KIND_LABEL[step.kind];
  const upNext = steps.slice(index + 1).filter((s) => s.kind !== "rest").slice(0, 2);

  if (done && chapter && storyOpen) {
    return <StoryScene chapter={chapter} onDone={() => setStoryOpen(false)} />;
  }

  if (done) {
    return (
      <div className="cz-player cz-done" role="dialog" aria-modal="true" aria-label="Missão cumprida">
        <div className="cz-done-card">
          <p className="cz-done-kicker">Semana {week.n} · Dia {day}/7</p>
          <h2 className="pz-poster cz-passed">{counts ? "Missão cumprida" : "Treino extra"}</h2>
          <p className="cz-done-xp">{counts ? `+${XP_PER_SESSION} XP · Respeito +1` : "Hoje já estava valendo. Esse foi de bônus, sem XP."}</p>
          <p className="pz-fine">15 minutos feitos. Amanhã a Chefe liga de novo.</p>
          {after}
          <button type="button" className="pz-btn pz-btn-hot cz-big-btn" onClick={onClose}>
            Voltar ao mapa
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="cz-player" role="dialog" aria-modal="true" aria-label={`Treino da semana ${week.n}`}>
      <header className="cz-player-top">
        <div>
          <p className="cz-player-kicker">
            Semana {week.n} · {week.title} · Dia {day}/7
          </p>
          <div className="pz-bar cz-total" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.round(elapsed)} aria-label="Progresso do treino">
            <div className="pz-bar-fill pz-bar-xp" style={{ width: `${(elapsed / total) * 100}%` }} />
          </div>
          <p className="pz-fine">
            {formatClock(elapsed)} / {formatClock(total)}
          </p>
        </div>
        <div className="cz-top-actions">
          <button type="button" className={musicOpen ? "pz-icon-btn cz-ctrl-sm on" : "pz-icon-btn cz-ctrl-sm"} onClick={() => setMusicOpen((o) => !o)} aria-label={musicOpen ? "Esconder música" : "Mostrar música"} aria-pressed={musicOpen}>
            <Music size={18} />
          </button>
          <button type="button" className="pz-icon-btn cz-ctrl-sm" onClick={() => { if (sound) coach.stop(); setSound((s) => !s); }} aria-label={sound ? "Desligar voz e bipes" : "Ligar voz e bipes"}>
            {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button type="button" className="pz-icon-btn cz-ctrl-sm" onClick={() => setConfirmExit(true)} aria-label="Sair do treino">
            <X size={18} />
          </button>
        </div>
      </header>

      {confirmExit && (
        <div className="cz-exit" role="alertdialog" aria-label="Abandonar missão?">
          <p>Abandonar a missão? O treino de hoje não conta.</p>
          <button type="button" className="pz-btn" onClick={() => setConfirmExit(false)}>
            Continuar
          </button>
          <button type="button" className="pz-btn cz-btn-danger" onClick={onClose}>
            Abandonar
          </button>
        </div>
      )}

      {/* The iframe stays mounted when the drawer closes, so the music keeps playing. */}
      <div className={musicOpen ? "cz-music-drawer open" : "cz-music-drawer"} aria-hidden={!musicOpen}>
        {music ? (
          <>
            <iframe src={embedUrl(music)} title="Trilha do treino" allow="autoplay; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" tabIndex={musicOpen ? 0 : -1} />
            <div className="cz-music-drawer-copy">
              <p>Dê play na trilha. Ela continua tocando com o timer.</p>
              <a className="pz-link" href={appUrl(music)} target="_blank" rel="noopener noreferrer" tabIndex={musicOpen ? 0 : -1}>
                <ExternalLink size={12} aria-hidden="true" /> Abrir no app
              </a>
            </div>
          </>
        ) : (
          <p className="cz-music-drawer-copy">Sem trilha ainda. Cole o link de uma playlist do YouTube Music em “Trilha sonora”, na aba Calistenia.</p>
        )}
      </div>

      <div className="cz-stage">
        <div className={step.kind === "rest" || intro ? "cz-screen dim" : "cz-screen"}>
          {broken[move.id] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={movePoster(move.id)} alt="" />
          ) : (
            <video
              key={move.id}
              src={moveVideo(move.id)}
              poster={movePoster(move.id)}
              autoPlay
              muted
              loop
              playsInline
              onError={() => setBroken((prev) => ({ ...prev, [move.id]: true }))}
            />
          )}
          <span className={`cz-kind cz-kind-${intro ? "intro" : step.kind}`}>{intro ? "Prepare-se" : kindLabel}</span>
          {(intro || step.kind === "rest") && (
            <div className="cz-overlay">
              <p className="pz-poster cz-overlay-big">{intro ? Math.ceil(left) || "Vai!" : "Respira"}</p>
              <p>Próximo: {move.name}</p>
            </div>
          )}
        </div>

        <aside className="cz-side">
          <div className="cz-ring">
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r={RING_RADIUS} className="cz-ring-bg" />
              <circle cx="60" cy="60" r={RING_RADIUS} className={`cz-ring-fg cz-ring-${intro ? "intro" : step.kind}`} strokeDasharray={RING_LENGTH} strokeDashoffset={RING_LENGTH * (1 - stepFraction)} />
            </svg>
            <span className="pz-poster" aria-live="off">
              {Math.ceil(left)}
            </span>
          </div>
          <h2 className="pz-poster cz-move-name">{move.name}</h2>
          <p className="cz-target">{move.target}</p>
          {shown.note && <p className="cz-note">{shown.note}</p>}
          <ol className="cz-cues">
            {move.cues.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ol>
          <p className="pz-fine">Mais fácil: {move.easier}</p>
          {upNext.length > 0 && (
            <p className="cz-upnext">
              Depois: {upNext.map((s) => MOVES[s.move].name).join(" → ")}
            </p>
          )}
        </aside>
      </div>

      <footer className="cz-controls">
        <button type="button" className="cz-ctrl" onClick={() => goTo(indexRef.current - 1)} disabled={index <= 0} aria-label="Exercício anterior">
          <SkipBack size={22} />
        </button>
        <button type="button" className="cz-ctrl cz-ctrl-main" onClick={togglePause} aria-label={paused ? "Continuar" : "Pausar"}>
          {paused ? <Play size={30} /> : <Pause size={30} />}
        </button>
        <button type="button" className="cz-ctrl" onClick={() => goTo(indexRef.current + 1)} aria-label="Pular exercício">
          <SkipForward size={22} />
        </button>
      </footer>
      <p className="cz-safety">Respire sempre, nunca prenda o ar. Tontura, dor no peito ou falta de ar: pare na hora.</p>
    </div>
  );
}
