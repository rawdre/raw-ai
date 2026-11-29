"use client";

import { useCallback, useEffect, useState } from "react";
import { Crown, Flame, RefreshCw, Utensils } from "lucide-react";
import { dateKey, type GameState } from "./game";
import { scoreOf, type Score } from "./score";
import { SPORT_ICONS } from "./GoalsSetup";

type Row = { id: string; name: string; me: boolean; score: Score };
type Status = "loading" | "ok" | "error" | "off";

type Props = {
  /** This phone's own progress: always fresher than the server copy, so it replaces "me". */
  state: GameState;
  compact?: boolean;
};

function isRow(v: unknown): v is Row {
  if (typeof v !== "object" || v === null) return false;
  const r = v as Record<string, unknown>;
  return typeof r.id === "string" && typeof r.name === "string" && typeof r.me === "boolean" && typeof r.score === "object" && r.score !== null;
}

export function Scoreboard({ state, compact = false }: Props) {
  const [rows, setRows] = useState<Row[]>([]);
  const [status, setStatus] = useState<Status>("loading");

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const res = await fetch(`/api/personal/board?today=${dateKey()}`, { cache: "no-store" });
      if (res.status === 503) return setStatus("off");
      if (!res.ok) throw new Error(`board ${res.status}`);
      const json: unknown = await res.json();
      const list = (json as { rows?: unknown }).rows;
      setRows(Array.isArray(list) ? list.filter(isRow) : []);
      setStatus("ok");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const mine = scoreOf(state);
  const merged = rows
    .map((r) => (r.me ? { ...r, score: mine } : r))
    .sort((a, b) => b.score.week - a.score.week || b.score.total - a.score.total);
  const leader = merged[0]?.score.week ?? 0;

  return (
    <section className={compact ? "gz-board compact" : "gz-board"} aria-labelledby="gz-board-title">
      <header className="gz-board-head">
        <h2 id="gz-board-title" className="pz-poster pz-h2">
          Placar da semana <small>zera toda segunda</small>
        </h2>
        <button type="button" className="pz-icon-btn" onClick={() => void load()} aria-label="Atualizar placar" disabled={status === "loading"}>
          <RefreshCw size={15} className={status === "loading" ? "gz-spin" : ""} />
        </button>
      </header>

      {status === "off" && <p className="pz-fine">O placar precisa do servidor de contas ligado.</p>}
      {status === "error" && <p className="pz-warn-line">Sem conexão com o placar agora. Toque em atualizar.</p>}

      <ol className="gz-rows">
        {merged.map((r, i) => (
          <li key={r.id} className={r.me ? "gz-row me" : "gz-row"}>
            <span className="gz-rank pz-poster">{i === 0 && r.score.week > 0 ? <Crown size={18} aria-label="Primeiro lugar" /> : i + 1}</span>
            <div className="gz-who">
              <strong>
                {r.name}
                {r.me && <em> · você</em>}
              </strong>
              {!compact && <Today score={r.score} />}
              <div className="pz-bar gz-bar" aria-hidden="true">
                <div className="pz-bar-fill pz-bar-xp" style={{ width: `${leader > 0 ? (r.score.week / leader) * 100 : 0}%` }} />
              </div>
            </div>
            <div className="gz-pts">
              <strong className="pz-poster">{r.score.week}</strong>
              <span>
                <Flame size={12} aria-hidden="true" /> {r.score.streak}d · hoje +{r.score.today}
              </span>
            </div>
          </li>
        ))}
      </ol>
      {status === "ok" && merged.length < 2 && <p className="pz-fine">Ninguém mais no jogo ainda. Convide alguém na aba Calistenia.</p>}
    </section>
  );
}

function Today({ score }: { score: Score }) {
  const m = score.missions;
  const mealsDone = m.meals.filter((x) => x.done).length;
  return (
    <p className="gz-ticks" aria-label="Missões de hoje">
      {m.missions.map((s) => {
        const Icon = SPORT_ICONS[s.mission.kind];
        const text = s.mission.kind === "cali" ? "treino" : `${s.progress}/${s.mission.target} ${s.mission.unit}`;
        return (
          <span key={s.mission.kind} className={s.done ? "on" : ""}>
            <Icon size={12} aria-hidden="true" /> {text}
          </span>
        );
      })}
      {m.meals.length > 0 && (
        <span className={mealsDone === m.meals.length ? "on" : ""}>
          <Utensils size={12} aria-hidden="true" /> {mealsDone}/{m.meals.length}
        </span>
      )}
    </p>
  );
}