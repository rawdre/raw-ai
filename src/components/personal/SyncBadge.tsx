"use client";

import { Cloud, CloudOff, RefreshCw, Smartphone } from "lucide-react";
import type { SyncStatus } from "./useGameState";

const LABELS: Record<SyncStatus, string> = {
  synced: "Salvo na conta",
  syncing: "Sincronizando…",
  offline: "Sem sinal · salvo no celular",
  local: "Salvo neste celular",
};

/** Tiny status pill: is this phone's progress also safe in the account? */
export function SyncBadge({ status }: { status: SyncStatus }) {
  const Icon = status === "synced" ? Cloud : status === "syncing" ? RefreshCw : status === "offline" ? CloudOff : Smartphone;
  return (
    <span className={`pz-sync ${status}`} role="status" aria-live="polite">
      <Icon size={12} aria-hidden="true" /> <span>{LABELS[status]}</span>
    </span>
  );
}
