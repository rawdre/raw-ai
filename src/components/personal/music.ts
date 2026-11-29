"use client";

import { useEffect, useState } from "react";

// Workout soundtrack: a YouTube / YouTube Music playlist (or single track) the user pastes once.
// We never trust the pasted text: we pull out the id and rebuild every URL ourselves.
const BASE_KEY = "raw-personal-cali-music-v1";
const keyFor = (scope?: string) => (scope ? `${BASE_KEY}:${scope}` : BASE_KEY);
const ID_PATTERN = /^[A-Za-z0-9_-]{6,64}$/;
const YT_HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"];

export type Track = { kind: "list" | "video"; id: string };

export function parseYouTube(raw: string): Track | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (!YT_HOSTS.includes(url.hostname)) return null;

  const list = url.searchParams.get("list");
  if (list && ID_PATTERN.test(list)) return { kind: "list", id: list };
  const v = url.hostname === "youtu.be" ? url.pathname.slice(1) : url.searchParams.get("v");
  if (v && ID_PATTERN.test(v)) return { kind: "video", id: v };
  return null;
}

/** In-page player. youtube-nocookie keeps tracking cookies off until play. */
export function embedUrl(t: Track): string {
  const base = "https://www.youtube-nocookie.com/embed";
  return t.kind === "list"
    ? `${base}/videoseries?list=${encodeURIComponent(t.id)}&rel=0&playsinline=1`
    : `${base}/${encodeURIComponent(t.id)}?loop=1&playlist=${encodeURIComponent(t.id)}&rel=0&playsinline=1`;
}

/** Opens the YouTube Music app on the phone (or the site on desktop). */
export function appUrl(t: Track): string {
  return t.kind === "list" ? `https://music.youtube.com/playlist?list=${encodeURIComponent(t.id)}` : `https://music.youtube.com/watch?v=${encodeURIComponent(t.id)}`;
}

export const SEARCH_URL = "https://music.youtube.com/search?q=treino%20academia%20playlist";

function read(key: string): Track | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Track;
    return parsed && (parsed.kind === "list" || parsed.kind === "video") && ID_PATTERN.test(parsed.id) ? parsed : null;
  } catch {
    return null;
  }
}

/** The saved soundtrack, kept in this browser only. */
export function useSoundtrack(scope?: string) {
  const key = keyFor(scope);
  const [track, setTrack] = useState<Track | null>(null);
  useEffect(() => setTrack(read(key)), [key]);

  function save(next: Track | null): boolean {
    try {
      if (next) window.localStorage.setItem(key, JSON.stringify(next));
      else window.localStorage.removeItem(key);
      setTrack(next);
      return true;
    } catch {
      return false;
    }
  }
  return { track, save };
}
