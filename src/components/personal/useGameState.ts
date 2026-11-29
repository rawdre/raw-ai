"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EMPTY_STATE, type GameState } from "./game";
import { mergeSaved, parseState, type Saved } from "./sync";

// Progress lives on the phone first (works offline, survives bad signal) and is copied to the
// server so the same person can continue on another device.
const LEGACY_KEY = "raw-personal-game-v1"; // André's progress from before accounts existed
const storageKey = (user: string) => `raw-personal-game-v2:${user}`;
const PUSH_DELAY_MS = 1200;

export type SyncStatus = "local" | "syncing" | "synced" | "offline";

function readLocal(user: string, owner: boolean): Saved {
  try {
    const raw = window.localStorage.getItem(storageKey(user));
    if (raw) {
      const parsed = JSON.parse(raw);
      const state = parseState(parsed?.state);
      if (state && typeof parsed.updatedAt === "number") return { state, updatedAt: parsed.updatedAt };
    }
    const legacy = owner ? parseState(JSON.parse(window.localStorage.getItem(LEGACY_KEY) || "null")) : null;
    if (legacy) return { state: legacy, updatedAt: Date.now() }; // upload once on first sync
  } catch {
    // storage blocked or corrupted: start fresh, the page still works
  }
  return { state: EMPTY_STATE, updatedAt: 0 };
}

function writeLocal(user: string, saved: Saved): boolean {
  try {
    window.localStorage.setItem(storageKey(user), JSON.stringify(saved));
    return true;
  } catch {
    return false;
  }
}

async function requestSaved(method: "GET" | "PUT", body?: Saved): Promise<Saved | null | "off"> {
  const res = await fetch("/api/personal/state", {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    keepalive: method === "PUT", // lets the last save finish when the app is closed
  });
  if (res.status === 503) return "off"; // server storage not set up: phone-only mode
  if (!res.ok) throw new Error(`sync ${method} ${res.status}`);
  const json = await res.json();
  const state = json.saved ? parseState(json.saved.state) : null;
  return state ? { state, updatedAt: json.saved.updatedAt } : null;
}

/** One person's game progress: saved on this phone, synced to their account when possible. */
export function useGameState(user: string, owner: boolean) {
  const [state, setState] = useState<GameState>(EMPTY_STATE);
  const [ready, setReady] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [sync, setSync] = useState<SyncStatus>("local");
  const current = useRef<Saved>({ state: EMPTY_STATE, updatedAt: 0 });
  const timer = useRef<number | null>(null);

  const apply = useCallback(
    (saved: Saved) => {
      current.current = saved;
      setState(saved.state);
      setSaveFailed(!writeLocal(user, saved));
    },
    [user],
  );

  const push = useCallback(async () => {
    const sent = current.current;
    setSync("syncing");
    try {
      const result = await requestSaved("PUT", sent);
      if (result === "off") return setSync("local");
      // Only adopt the server's answer if nothing changed on this phone meanwhile.
      if (result && current.current === sent) apply(result);
      setSync("synced");
    } catch {
      setSync("offline");
    }
  }, [apply]);

  const pull = useCallback(async () => {
    setSync("syncing");
    try {
      const remote = await requestSaved("GET");
      if (remote === "off") return setSync("local");
      const local = current.current;
      const merged = remote ? mergeSaved(local, remote) : local;
      if (merged !== local) apply(merged);
      if (!remote || local.updatedAt > remote.updatedAt) await push();
      else setSync("synced");
    } catch {
      setSync("offline");
    }
  }, [apply, push]);

  useEffect(() => {
    const local = readLocal(user, owner);
    current.current = local;
    setState(local.state);
    setReady(true);
    void pull();
    // Coming back to the app (phone unlocked, tab switched) picks up the other phone's progress.
    const onVisibility = () => {
      if (document.visibilityState === "visible") return void pull();
      // Leaving the app: send a pending save right away instead of waiting for the timer.
      if (timer.current) {
        window.clearTimeout(timer.current);
        timer.current = null;
        void push();
      }
    };
    const onOnline = () => void pull();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
    };
  }, [user, owner, pull, push]);

  const update = useCallback(
    (change: (prev: GameState) => GameState) => {
      apply({ state: change(current.current.state), updatedAt: Date.now() });
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        timer.current = null;
        void push();
      }, PUSH_DELAY_MS);
    },
    [apply, push],
  );

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  return { state, update, ready, saveFailed, sync };
}
