"use client";

import { ASSETS } from "@/lib/mtb/assets";
import { comicSrc, type Look } from "@/lib/mtb/looks";

export type Layer = { key: string; look: Look };

interface BackdropProps {
  /** Background of every scene, in reading order. */
  layers: Layer[];
  active: number;
}

const layerId = (l: Layer) => `${l.key}:${l.look}`;

/** The fixed full-screen picture behind the text. Only the current, previous and next
 *  pictures are mounted, so a long book never downloads every image up front. A photo
 *  the reader has already seen comes back drawn as a comic or as a soft memory. */
export function Backdrop({ layers, active }: BackdropProps) {
  const nearby = new Map<string, Layer>();
  for (const l of [layers[active - 1], layers[active], layers[active + 1]]) if (l) nearby.set(layerId(l), l);
  const current = layers[active] ? layerId(layers[active]) : "";
  return (
    <div className="mtb-backdrop" aria-hidden="true">
      {[...nearby.entries()].map(([id, { key, look }]) => {
        const a = ASSETS[key];
        if (!a) return null;
        return (
          <div key={id} className={`mtb-layer mtb-look--${look}${id === current ? " is-on" : ""}`}>
            {a.kind === "video" ? (
              <>
                <video className="mtb-media mtb-media--blur" src={a.src} poster={a.poster} autoPlay muted loop playsInline />
                <video className="mtb-media mtb-media--contain" src={a.src} poster={a.poster} autoPlay muted loop playsInline />
              </>
            ) : (
              <img className="mtb-media mtb-kenburns" src={look === "comic" ? comicSrc(a.src) : a.src} alt="" style={{ objectPosition: a.focus ?? "50% 50%" }} />
            )}
          </div>
        );
      })}
      <div className="mtb-shade" />
    </div>
  );
}
