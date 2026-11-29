"use client";

import { useCallback, useEffect, useRef } from "react";

const BEEP_GAIN = 0.18;
const SPEECH_RATE = 1.05;

type AudioCtor = typeof AudioContext;

/** Short beeps (WebAudio) and spoken cues (speechSynthesis, pt-BR). Both are silent no-ops where unsupported. */
export function useCueAudio(enabled: boolean) {
  const ctx = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      ctx.current?.close().catch(() => undefined);
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  const beep = useCallback(
    (frequency: number, seconds: number) => {
      if (!enabled || typeof window === "undefined") return;
      try {
        const Ctor: AudioCtor | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
        if (!Ctor) return;
        ctx.current ??= new Ctor();
        const audio = ctx.current;
        if (audio.state === "suspended") void audio.resume();
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = "square";
        osc.frequency.value = frequency;
        gain.gain.setValueAtTime(BEEP_GAIN, audio.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
        osc.connect(gain).connect(audio.destination);
        osc.start();
        osc.stop(audio.currentTime + seconds);
      } catch {
        // Audio blocked by the browser: the visual timer still runs.
      }
    },
    [enabled],
  );

  const say = useCallback(
    (text: string) => {
      if (!enabled || typeof window === "undefined" || !("speechSynthesis" in window)) return;
      try {
        window.speechSynthesis.cancel();
        const line = new SpeechSynthesisUtterance(text);
        line.lang = "pt-BR";
        line.rate = SPEECH_RATE;
        window.speechSynthesis.speak(line);
      } catch {
        // No voice available: the on-screen text carries the cue.
      }
    },
    [enabled],
  );

  return { beep, say };
}

/** Stops the page behind a fullscreen overlay from scrolling (iOS rubber-band included). */
export function useScrollLock() {
  useEffect(() => {
    const { overflow, overscrollBehavior } = document.body.style;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    return () => {
      document.body.style.overflow = overflow;
      document.body.style.overscrollBehavior = overscrollBehavior;
    };
  }, []);
}

type WakeLockSentinelLike = { release: () => Promise<void> };
type WakeLockNavigator = Navigator & { wakeLock?: { request: (type: "screen") => Promise<WakeLockSentinelLike> } };

/** Keeps the phone screen on while a workout runs; re-acquires it when the tab comes back. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === "undefined") return;
    const nav = navigator as WakeLockNavigator;
    if (!nav.wakeLock) return;
    let lock: WakeLockSentinelLike | null = null;
    let cancelled = false;

    const acquire = async () => {
      try {
        const next = await nav.wakeLock!.request("screen");
        if (cancelled) await next.release();
        else lock = next;
      } catch {
        // Denied (battery saver, unsupported): the workout still works, the screen may dim.
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void acquire();
    };

    void acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release().catch(() => undefined);
    };
  }, [active]);
}
