"use client";

import { useState } from "react";
import { Check, Flame, Lock, Phone, Play, Skull } from "lucide-react";
import type { TabProps } from "./MissionsTab";
import { dateKey, lastDays } from "./game";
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
  sessionSeconds,
  weekMoves,
  weekStatus,
  type Week,
} from "./calisthenics";
import { WorkoutPlayer } from "./WorkoutPlayer";
import { CaliPhotos } from "./CaliPhotos";
import { CaliMusic } from "./CaliMusic";
import { useSoundtrack } from "./music";

const STREAK_WINDOW = 120;
const BOSS_LINES_TODO = [
  "Amor, são 15 minutos. Hoje. Sem enrolar.",
  "Missão do dia na mesa. Tô de olho, hein.",
  "Quem pula o treino lava a louça. Bora.",
  "Você prometeu 28 dias. Hoje é mais um. Vai lá.",
  "Coloca o tênis. Depois a gente conversa.",
];
const BOSS_LINES_DONE = ["Mandou bem. Amanhã tem mais.", "Missão cumprida. Tô orgulhosa de você.", "Viu? Quinze minutos e pronto. Descansa."];
const BOSS_LINE_MISSED = "Sumiu ontem, hein? Hoje você volta.";

function pick(lines: string[], seed: string): string {
  const n = [...seed].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return lines[n % lines.length];
}

export function CalisthenicsTab({ state, update, celebrate }: TabProps) {
  const [playing, setPlaying] = useState<Week | null>(null);
  const { track, save: saveTrack } = useSoundtrack();
  const today = dateKey();
  const yesterday = lastDays(2)[0];
  const doneToday = Boolean(state.cali[today]);
  const week = currentWeek(state);
  const status = weekStatus(week, state);
  const day = Math.min(DAYS_PER_WEEK, status.done + (doneToday ? 0 : 1));
  const streak = caliStreak(state, lastDays(STREAK_WINDOW));
  const totalSessions = Object.keys(state.cali).length;
  const missedYesterday = totalSessions > 0 && !doneToday && !state.cali[yesterday];
  const bossLine = doneToday ? pick(BOSS_LINES_DONE, today) : missedYesterday ? BOSS_LINE_MISSED : pick(BOSS_LINES_TODO, today);
  const session = buildSession(week);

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

      <section className="cz-call" aria-label="Ligação da Chefe">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/personal/cali/diana.webp" alt="Diana, a Chefe" className="cz-call-face" />
        <div className="cz-call-body">
          <p className="cz-call-who">
            <Phone size={13} aria-hidden="true" /> Diana · A Chefe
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
            const move = MOVES[id];
            const steps = session.filter((s) => s.move === id && s.kind !== "rest");
            const note = week.notes?.[id];
            return (
              <li key={id}>
                <details>
                  <summary>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={movePoster(id)} alt="" loading="lazy" />
                    <span className="cz-brief-name">
                      <strong>{move.name}</strong>
                      <span>{move.target}</span>
                    </span>
                    <span className="cz-brief-time">
                      {steps.length > 1 ? `${steps.length} × ` : ""}
                      {steps[0]?.seconds}s
                    </span>
                  </summary>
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
          })}
        </ul>
        <p className="cz-safety-line">Respire sempre, nunca prenda o ar. Tontura, dor no peito ou falta de ar: pare na hora.</p>
      </section>

      <CaliPhotos today={today} avatarSrc="/personal/cali/avatar.webp" />

      {playing && (
        <WorkoutPlayer
          week={playing}
          day={day}
          counts={!doneToday}
          music={track}
          onFinish={() => finish(playing)}
          onClose={() => setPlaying(null)}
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
