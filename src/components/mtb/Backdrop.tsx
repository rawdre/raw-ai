"use client";

import { ASSETS } from "@/lib/mtb/assets";

interface BackdropProps {
  /** Background keys of every scene, in reading order. */
  keys: string[];
  active: number;
}

/** The fixed full-screen picture behind the text. Only the current, previous and next
 *  pictures are mounted, so a long book never downloads every image up front. */
export function Backdrop({ keys, active }: BackdropProps) {
  const nearby = new Set([keys[active - 1], keys[active], keys[active + 1]].filter(Boolean));
  const current = keys[active];
  return (
    <div className="mtb-backdrop" aria-hidden="true">
      {[...nearby].map((key) => {
        const a = ASSETS[key];
        if (!a) return null;
        const on = key === current;
        return (
          <div key={key} className={`mtb-layer${on ? " is-on" : ""}`}>
            {a.kind === "video" ? (
              <>
                <video className="mtb-media mtb-media--blur" src={a.src} poster={a.poster} autoPlay muted loop playsInline />
                <video className="mtb-media mtb-media--contain" src={a.src} poster={a.poster} autoPlay muted loop playsInline />
              </>
            ) : (
              <img className="mtb-media mtb-kenburns" src={a.src} alt="" style={{ objectPosition: a.focus ?? "50% 50%" }} />
            )}
          </div>
        );
      })}
      <div className="mtb-shade" />
    </div>
  );
}
