"use client";

import { useState } from "react";
import { Check, Flame, Lock, Phone, Play, Skull } from "lucide-react";
import { dateKey, lastDays, type GameState } from "./game";
import {
  DAYS_PER_WEEK,
  MOVES,
  UNLOCK_AFTER,
  WEEKS,
  XP_PER_SESSION,
  XP_PER_WEEK_CLEARED,
  buildSession,
  caliStreak,
  currentWeek,
  formatClock,
  movePoster,
  moveVideo,
  sessionSeconds,
  weekMoves,
  weekStatus,
  type MoveId,
  type Week,
} from "./calisthenics";
import { WorkoutPlayer } from "./WorkoutPlayer";
import { CaliPhotos } from "./CaliPhotos";
import { AvatarStudioPanel } from "./AvatarStudioPanel";
import { useAvatar } from "./useAvatar";
import { CaliMusic } from "./CaliMusic";
import { useSoundtrack } from "./music";
import { Scoreboard } from "./Scoreboard";
import { StoryDiary } from "./StoryDiary";
import { chapterFor } from "./story";
import { MEALS, completedDays, dayMissions, missionLabel } from "./score";

const STREAK_WINDOW = 120;
type Boss = { name: string; role: string; face: string; todo: string[]; done: string[]; missed: string };

// André's boss is Diana. Anyone else he invites gets André calling them instead.
const BOSSES: Record<"owner" | "guest", Boss> = {
  owner: {
    name: "Diana",
    role: "A Chefe",
    face: "/personal/cali/diana.webp",
    todo: [
      "Amor, são 15 minutos. Hoje. Sem enrolar.",
      "Missão do dia na mesa. Tô de olho, hein.",
      "Quem pula o treino lava a louça. Bora.",
      "Você prometeu 28 dias. Hoje é mais um. Vai lá.",
      "Coloca o tênis. Depois a gente conversa.",
    ],
    done: ["Mandou bem. Amanhã tem mais.", "Missão cumprida. Tô orgulhosa de você.", "Viu? Quinze minutos e pronto. Descansa."],
    missed: "Sumiu ontem, hein? Hoje você volta.",
  },
  guest: {
    name: "André",
    role: "O Parceiro",
    face: "/personal/portrait.webp",
    todo: [
      "São 15 minutos. Eu também tô fazendo. Bora junto.",
      "Missão do dia liberada. Quem terminar primeiro escolhe o jantar.",
      "28 dias, um de cada vez. Hoje é o seu.",
      "Coloca uma música e vamos. Quinze minutinhos.",
    ],
    done: ["Mandou muito bem. Amanhã de novo.", "Missão cumprida. Orgulho de você.", "Quinze minutos e pronto. Descansa."],
    missed: "Ontem passou batido. Hoje a gente volta.",
  },
};

type Props = {
  state: GameState;
  update: (change: (prev: GameState) => GameState) => void;
  celebrate: (title: string, detail: string) => void;
  /** Whose phone this is: photos and music are stored per person; only André has the avatar goal. */
  viewer: { id: string; owner: boolean };
};

function pick(lines: string[], seed: string): string {
  const n = [...seed].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return lines[n % lines.length];
}

export function CalisthenicsTab({ state, update, celebrate, viewer }: Props) {
  const scope = viewer.owner ? undefined : viewer.id;
  const boss = viewer.owner ? BOSSES.owner : BOSSES.guest;
  const [playing, setPlaying] = useState<Week | null>(null);
  // André already has his avatar; every invited player can request theirs from the studio.
  const studio = useAvatar(!viewer.owner);
  const { track, save: saveTrack } = useSoundtrack(scope);
  const today = dateKey();
  const yesterday = lastDays(2)[0];
  const doneToday = Boolean(state.cali[today]);
  const week = currentWeek(state);
  const status = weekStatus(week, state);
  const day = Math.min(DAYS_PER_WEEK, status.done + (doneToday ? 0 : 1));
  const streak = caliStreak(state, lastDays(STREAK_WINDOW));
  const totalSessions = Object.keys(state.cali).length;
  const missedYesterday = totalSessions > 0 && !doneToday && !state.cali[yesterday];
  const bossLine = doneToday ? pick(boss.done, today) : missedYesterday ? boss.missed : pick(boss.todo, today);
  const session = buildSession(week);
  const todayMissions = dayMissions(state, today);
  const pendingToday = [
    ...todayMissions.missions.filter((m) => !m.done).map((m) => missionLabel(m.mission)),
    ...todayMissions.meals.filter((m) => !m.done).map((m) => `Foto: ${MEALS.find((meal) => meal.id === m.id)?.label ?? m.id}`),
  ];
  // The story is the end-of-day mission: the workout plays a chapter only if it closes the day.
  const afterWorkout = { ...state, cali: { ...state.cali, [today]: week.n } };
  const closesDay = !doneToday && !dayMissions(state, today).allDone && dayMissions(afterWorkout, today).allDone;
  const nextChapter = closesDay ? chapterFor(completedDays(afterWorkout)) : null;

  function finish(w: Week) {
    if (state.cali[today]) return;
    const before = weekStatus(w, state).done;
    update((prev) => ({ ...prev, cali: { ...prev.cali, [today]: w.n } }));
    const clearsWeek = before + 1 >= DAYS_PER_WEEK;
    celebrate(clearsWeek ? `Chefão derrotado: ${w.boss}` : "Missão cumprida", clearsWeek ? `Semana ${w.n} completa · +${XP_PER_SESSION + XP_PER_WEEK_CLEARED} XP` : `Semana ${w.n} · dia ${before + 1}/7 · +${XP_PER_SESSION} XP`);
  }

  return (
    <div className="pz-stack">
      <section className="cz-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/personal/cali/hero.webp" alt="" className="cz-hero-art" />
        <div className="cz-hero-copy">
          <p className="pz-kicker">Desafio de 28 dias · 15 min por dia</p>
          <h2 className="pz-poster cz-hero-title">
            Operação
            <br />
            <span>Shape</span>
          </h2>
          <dl className="cz-hero-stats">
            <div>
              <dt>Sequência</dt>
              <dd>
                <Flame size={16} className="pz-flame" /> {streak} {streak === 1 ? "dia" : "dias"}
              </dd>
            </div>
            <div>
              <dt>Treinos</dt>
              <dd>{totalSessions}/28</dd>
            </div>
            <div>
              <dt>Semana</dt>
              <dd>
                {week.n} · {week.title}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="cz-call" aria-label={`Ligação: ${boss.name}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={boss.face} alt={`${boss.name}, ${boss.role}`} className="cz-call-face" />
        <div className="cz-call-body">
          <p className="cz-call-who">
            <Phone size={13} aria-hidden="true" /> {boss.name} · {boss.role}
          </p>
          <p className="cz-call-line">“{bossLine}”</p>
          <p className="cz-call-mission">
            Missão de hoje: <strong>Semana {week.n}, dia {day}</strong> · {formatClock(sessionSeconds(session))} · vence <strong>{week.boss}</strong>
          </p>
          <button type="button" className="pz-btn pz-btn-hot cz-big-btn" onClick={() => setPlaying(week)}>
            <Play size={18} aria-hidden="true" /> {doneToday ? "Treinar de novo (sem XP)" : "Iniciar missão"}
          </button>
          {doneToday && (
            <p className="cz-call-done">
              <Check size={14} aria-hidden="true" /> Treino de hoje registrado
            </p>
          )}
        </div>
      </section>

      <CaliMusic track={track} onSave={saveTrack} />

      <section>
        <h2 className="pz-poster pz-h2">
          Mapa do desafio <small>libera a próxima semana com {UNLOCK_AFTER} treinos</small>
        </h2>
        <ol className="cz-weeks">
          {WEEKS.map((w) => (
            <WeekCard key={w.n} week={w} current={w.n === week.n} status={weekStatus(w, state)} />
          ))}
        </ol>
      </section>

      <section>
        <h2 className="pz-poster pz-h2">
          Briefing · semana {week.n} <small>aquecimento 3 min · 2 rounds de 40 s + 20 s · desaquecimento 2 min</small>
        </h2>
        <ul className="cz-brief">
          {weekMoves(week).map((id) => {
            const steps = session.filter((s) => s.move === id && s.kind !== "rest");
            return <BriefMove key={id} id={id} reps={steps.length} seconds={steps[0]?.seconds ?? 0} note={week.notes?.[id]} />;
          })}
        </ul>
        <p className="cz-safety-line">Respire sempre, nunca prenda o ar. Tontura, dor no peito ou falta de ar: pare na hora.</p>
      </section>

      <StoryDiary unlocked={completedDays(state)} pending={pendingToday} />

      {!viewer.owner && <AvatarStudioPanel studio={studio} />}
      <CaliPhotos today={today} avatarSrc={viewer.owner ? "/personal/cali/avatar.webp" : (studio.avatarSrc ?? undefined)} scope={scope} />

      {playing && (
        <WorkoutPlayer
          week={playing}
          day={day}
          counts={!doneToday}
          music={track}
          onFinish={() => finish(playing)}
          onClose={() => setPlaying(null)}
          after={
            <>
              {!closesDay && !doneToday && <p className="cz-call-done">Feche as outras missões de hoje para liberar o próximo capítulo da história.</p>}
              <Scoreboard state={state} compact />
            </>
          }
          chapter={nextChapter}
        />
      )}
    </div>
  );
}

function WeekCard({ week, current, status }: { week: Week; current: boolean; status: ReturnType<typeof weekStatus> }) {
  const cls = ["cz-week", current ? "current" : "", status.cleared ? "cleared" : "", status.unlocked ? "" : "locked"].join(" ");
  return (
    <li className={cls}>
      <p className="cz-week-n">Semana {week.n}</p>
      <h3 className="pz-poster">{week.title}</h3>
      <p className="cz-week-boss">
        <Skull size={13} aria-hidden="true" /> Chefão: {status.cleared ? <s>{week.boss}</s> : week.boss}
      </p>
      <div className="cz-dots" aria-label={`${status.done} de 7 treinos`}>
        {Array.from({ length: DAYS_PER_WEEK }, (_, i) => (
          <span key={i} className={i < status.done ? "on" : ""} />
        ))}
      </div>
      {status.unlocked ? (
        <p className="pz-fine">{week.blurb}</p>
      ) : (
        <p className="cz-week-lock">
          <Lock size={13} aria-hidden="true" /> {status.lockReason}
        </p>
      )}
    </li>
  );
}

type BriefMoveProps = { id: MoveId; reps: number; seconds: number; note?: string };

/** One briefing card: tap to open the looping demo video plus the form cues. The video only loads once opened. */
function BriefMove({ id, reps, seconds, note }: BriefMoveProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hasVideoError, setHasVideoError] = useState(false);
  const move = MOVES[id];
  return (
    <li>
      <details onToggle={(e) => setIsOpen(e.currentTarget.open)}>
        <summary>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={movePoster(id)} alt="" loading="lazy" />
          <span className="cz-brief-name">
            <strong>{move.name}</strong>
            <span>{move.target}</span>
          </span>
          <span className="cz-brief-time">
            {reps > 1 ? `${reps} × ` : ""}
            {seconds}s
          </span>
          <span className="cz-brief-play" aria-hidden>
            <Play size={12} /> {isOpen ? "fechar" : "ver"}
          </span>
        </summary>
        {isOpen && !hasVideoError && (
          <video
            className="cz-brief-video"
            src={moveVideo(id)}
            poster={movePoster(id)}
            autoPlay
            muted
            loop
            playsInline
            aria-label={`Demonstração: ${move.name}`}
            onError={() => setHasVideoError(true)}
          />
        )}
        <ol className="cz-cues">
          {move.cues.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ol>
        {note && <p className="cz-note">{note}</p>}
        <p className="pz-fine">Mais fácil: {move.easier}</p>
      </details>
    </li>
  );
}
