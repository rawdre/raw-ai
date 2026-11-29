"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { levelInfo, withSynced, type LogEntry } from "./game";
import type { StravaFeed } from "@/lib/personal/types";
import { ConnectApps } from "./ConnectApps";
import { scoreOf } from "./score";
import { useGameState } from "./useGameState";
import { CalisthenicsTab } from "./CalisthenicsTab";
import { DailyMissions } from "./DailyMissions";
import { GoalsSetup } from "./GoalsSetup";
import { Scoreboard } from "./Scoreboard";
import { SyncBadge } from "./SyncBadge";

const TOAST_MS = 2600;
const TABS = [
  { id: "today", label: "Hoje" },
  { id: "cali", label: "Calistenia" },
  { id: "board", label: "Placar" },
] as const;
type TabId = (typeof TABS)[number]["id"];

/** What an invited person sees: their own missions, the calisthenics challenge and the scoreboard. */
type Props = {
  viewer: { id: string; name: string };
  strava: StravaFeed;
  stravaLink: { linked: boolean; name: string | null; owner: boolean };
  linkResult: string | null;
};

export function GuestDashboard({ viewer, strava, stravaLink, linkResult }: Props) {
  const router = useRouter();
  const { state: saved, update, ready, saveFailed, sync } = useGameState(viewer.id, false);
  // The doctor-clearance lock is about André's health: it never applies to guests.
  // Their Strava walks and rides are layered on top for display and points; never saved.
  const state = useMemo(() => {
    const synced: LogEntry[] = strava.activities.map((a) => ({ ...a, source: "strava" }));
    return withSynced({ ...saved, cleared: true }, synced);
  }, [saved, strava]);
  const [toast, setToast] = useState<{ title: string; detail: string } | null>(null);
  const [tab, setTab] = useState<TabId>("today");
  const [editingGoals, setEditingGoals] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const score = scoreOf(state);
  const { level, into, span } = levelInfo(score.total);
  const celebrate = (title: string, detail: string) => setToast({ title, detail });
  const save = (change: Parameters<typeof update>[0]) => update((prev) => change({ ...prev, cleared: true }));

  async function signOut() {
    try {
      await fetch("/api/personal/session", { method: "DELETE" });
    } finally {
      router.refresh();
    }
  }

  const askGoals = ready && (!state.profile || editingGoals);

  return (
    <main className="pz-shell">
      <header className="pz-guest-bar">
        <div>
          <p className="pz-kicker">RAW Treino</p>
          <p className="pz-poster pz-guest-name">{viewer.name}</p>
        </div>
        <span className="pz-top-right">
          <SyncBadge status={sync} />
          <button type="button" onClick={signOut} className="pz-back">
            <LogOut size={13} /> Sair
          </button>
        </span>
      </header>

      <div className="pz-guest-xp">
        <span className="pz-chip">Nível {level}</span>
        <div className="pz-bar" role="progressbar" aria-valuemin={0} aria-valuemax={span} aria-valuenow={into} aria-label="Pontos do nível">
          <div className="pz-bar-fill pz-bar-xp" style={{ width: `${(into / span) * 100}%` }} />
        </div>
        <span className="pz-hud-xp">{ready ? `${score.total} pontos` : "Carregando…"}</span>
      </div>

      {saveFailed && <p className="pz-warn-line">Não consegui salvar neste celular — confira se o navegador não está em modo anônimo.</p>}

      {askGoals ? (
        <GoalsSetup
          name={viewer.name}
          current={state.profile}
          onSave={(profile) => {
            save((prev) => ({ ...prev, profile }));
            setEditingGoals(false);
            celebrate("Metas salvas", "Suas missões de hoje estão prontas");
          }}
          onCancel={state.profile ? () => setEditingGoals(false) : undefined}
        />
      ) : (
        <>
          <nav className="pz-tabs" aria-label="Seções">
            {TABS.map((t) => (
              <button key={t.id} type="button" onClick={() => setTab(t.id)} className={tab === t.id ? "pz-tab on" : "pz-tab"} aria-current={tab === t.id}>
                {t.label}
              </button>
            ))}
          </nav>

          {tab === "today" && (
            <div className="pz-stack">
              <DailyMissions state={state} update={save} celebrate={celebrate} canLogMove scope={viewer.id} onOpenCali={() => setTab("cali")} onEditGoals={() => setEditingGoals(true)} />
              <ConnectApps status={stravaLink} result={linkResult} syncedCount={strava.activities.length} feedStatus={strava.status} />
              <Scoreboard state={state} compact />
            </div>
          )}
          {tab === "cali" && <CalisthenicsTab state={state} update={save} celebrate={celebrate} viewer={{ id: viewer.id, owner: false }} />}
          {tab === "board" && <Scoreboard state={state} />}
        </>
      )}

      <footer className="pz-foot">
        Treino geral de peso corporal, não é orientação médica. Sentiu dor, tontura ou falta de ar: pare. O progresso fica no seu celular e é copiado
        para a sua conta. As fotos das refeições ficam só no seu celular.
      </footer>

      {toast && (
        <div className="pz-toast" role="status">
          <span className="pz-poster">{toast.title}</span>
          <span>{toast.detail}</span>
        </div>
      )}
    </main>
  );
}
