"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { voiceUrl, type Line } from "./voice";

/**
 * Plays André's recorded lines in order through one audio element (phones only let a page
 * play sound on an element it already started). Clips are fetched once when the workout opens,
 * so a bad signal mid-set does not cut the coach off. If a clip can't play, the phone's own
 * voice reads its text instead.
 */
export function useCoachVoice(enabled: boolean, ids: string[], speak: (text: string) => void) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const urls = useRef(new Map<string, string>());
  const queue = useRef<Line[]>([]);
  const idsKey = ids.join(",");

  useEffect(() => {
    const cache = urls.current;
    let cancelled = false;
    for (const id of idsKey.split(",")) {
      if (!id || cache.has(id)) continue;
      fetch(voiceUrl(id), { credentials: "same-origin" })
        .then((res) => (res.ok ? res.blob() : null))
        .then((blob) => {
          if (blob && !cancelled) cache.set(id, URL.createObjectURL(blob));
        })
        .catch(() => undefined); // offline: the direct URL or the phone's voice takes over
    }
    return () => {
      cancelled = true;
    };
  }, [idsKey]);

  useEffect(() => {
    const cache = urls.current;
    return () => {
      audio.current?.pause();
      for (const url of cache.values()) URL.revokeObjectURL(url);
      cache.clear();
    };
  }, []);

  const current = useRef<Line | null>(null);

  /** Blocked or missing clip: read what is left with the phone's voice, once. */
  const fallBack = useCallback(() => {
    const rest = [current.current, ...queue.current].filter((l): l is Line => l !== null);
    current.current = null;
    queue.current = [];
    if (rest.length > 0) speak(rest.map((l) => l.text).join(" "));
  }, [speak]);

  const next = useCallback(() => {
    const line = queue.current.shift() ?? null;
    current.current = line;
    const el = audio.current;
    if (!line || !el) return;
    el.src = urls.current.get(line.id) ?? voiceUrl(line.id);
    el.play().catch(fallBack);
  }, [fallBack]);

  const play = useCallback(
    (lines: Line[]) => {
      if (!enabled || typeof window === "undefined" || lines.length === 0) return;
      if (!audio.current) {
        const el = new Audio();
        el.preload = "auto";
        el.addEventListener("ended", () => next());
        el.addEventListener("error", fallBack);
        audio.current = el;
      }
      audio.current.pause();
      queue.current = [...lines];
      next();
    },
    [enabled, next, fallBack],
  );

  /** True while a line is still playing: used to skip a push line instead of cutting a cue. */
  const busy = useCallback(() => Boolean(audio.current && !audio.current.paused && !audio.current.ended), []);

  const stop = useCallback(() => {
    queue.current = [];
    current.current = null;
    audio.current?.pause();
  }, []);

  // Stable object: the player's timer effect depends on it and must not restart every tick.
  return useMemo(() => ({ play, busy, stop }), [play, busy, stop]);
}
