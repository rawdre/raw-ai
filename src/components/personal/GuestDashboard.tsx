"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { levelInfo } from "./game";
import { caliXp } from "./calisthenics";
import { useGameState } from "./useGameState";
import { CalisthenicsTab } from "./CalisthenicsTab";
import { SyncBadge } from "./SyncBadge";

const TOAST_MS = 2600;

/** What an invited person sees: only the calisthenics challenge, with their own progress. */
export function GuestDashboard({ viewer }: { viewer: { id: string; name: string } }) {
  const router = useRouter();
  const { state: saved, update, ready, saveFailed, sync } = useGameState(viewer.id, false);
  // The doctor-clearance lock is about André's health: it never applies to guests.
  const state = useMemo(() => ({ ...saved, cleared: true }), [saved]);
  const [toast, setToast] = useState<{ title: string; detail: string } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const xp = caliXp(state);
  const { level, into, span } = levelInfo(xp);

  async function signOut() {
    try {
      await fetch("/api/personal/session", { method: "DELETE" });
    } finally {
      router.refresh();
    }
  }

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
        <div className="pz-bar" role="progressbar" aria-valuemin={0} aria-valuemax={span} aria-valuenow={into} aria-label="XP do nível">
          <div className="pz-bar-fill pz-bar-xp" style={{ width: `${(into / span) * 100}%` }} />
        </div>
        <span className="pz-hud-xp">{ready ? `${xp} XP` : "Carregando…"}</span>
      </div>

      {saveFailed && <p className="pz-warn-line">Não consegui salvar neste celular — confira se o navegador não está em modo anônimo.</p>}

      <CalisthenicsTab state={state} update={(change) => update((prev) => change({ ...prev, cleared: true }))} celebrate={(title, detail) => setToast({ title, detail })} viewer={{ id: viewer.id, owner: false }} />

      <footer className="pz-foot">
        Treino geral de peso corporal, não é orientação médica. Sentiu dor, tontura ou falta de ar: pare. O progresso fica no seu celular e é copiado
        para a sua conta.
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
