"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/useReducedMotion";
import type { Stat } from "@/lib/mtb/types";

const DURATION_MS = 1400;

/** A big number that counts up the first time it scrolls into view. */
export function StatCounter({ stat }: { stat: Stat }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [shown, setShown] = useState(stat.value);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    let raf = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / DURATION_MS);
        setShown(Math.round(stat.value * (1 - Math.pow(1 - t, 3))));
        if (t < 1) raf = requestAnimationFrame(step);
      };
      setShown(0);
      raf = requestAnimationFrame(step);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [stat.value, reduced]);

  return (
    <div ref={ref} className="mtb-stat">
      <span className="mtb-stat__value">{shown.toLocaleString("en-US")}{stat.suffix ?? ""}</span>
      <span className="mtb-stat__label">{stat.label}</span>
    </div>
  );
}
