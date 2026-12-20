"use client";

import { useEffect, useState } from "react";

const SCALE_KEY = "mtb-text-scale";
/** Reading sizes the "Aa" button cycles through (multiplies the page font size). */
export const TEXT_SCALES = [1, 1.15, 1.3, 0.9] as const;
const COPIED_MS = 2200;

/** Remembered text size for the reader, cycled by the "Aa" button. */
export function useTextScale(): [number, () => void] {
  const [i, setI] = useState(0);
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(SCALE_KEY));
      const found = TEXT_SCALES.indexOf(saved as (typeof TEXT_SCALES)[number]);
      if (found >= 0) setI(found);
    } catch { /* storage blocked: default size */ }
  }, []);
  const cycle = () => setI((cur) => {
    const next = (cur + 1) % TEXT_SCALES.length;
    try { localStorage.setItem(SCALE_KEY, String(TEXT_SCALES[next])); } catch { /* size just isn't remembered */ }
    return next;
  });
  return [TEXT_SCALES[i], cycle];
}

interface ShareButtonProps {
  title: string;
  label: string;
  copiedLabel: string;
  /** Link to share: the book's start in the reader's language, not their current page. */
  url: string;
}

/** Opens the phone's share sheet (WhatsApp, Instagram, …); on a computer it copies the link. */
export function ShareButton({ title, label, copiedLabel, url }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title, url }); return; }
      catch (e) { if (e instanceof DOMException && e.name === "AbortError") return; }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      window.prompt(label, url);
    }
  };
  return (
    <button type="button" className="mtb-bar__tool" onClick={share} aria-label={label} title={label}>
      {copied ? copiedLabel : "⤴"}
    </button>
  );
}
