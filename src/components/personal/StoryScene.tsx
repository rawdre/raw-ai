"use client";

import { useEffect, useState } from "react";
import { ChevronRight, Sunrise } from "lucide-react";
import { WEEK_NAMES, weekArt, type Chapter } from "./story";

const TRANSITION_MS = 2600; // "Dia 3 → Dia 4" before the chapter opens
const WORD_MS = 90; // typewriter speed, close to André's narration pace

type Props = {
  chapter: Chapter;
  /** Skip the day-change intro (replaying an old chapter from the diary). */
  replay?: boolean;
  onDone: () => void;
};

/** The cutscene after a mission: the day turns, then the chapter plays over the week's art. */
export function StoryScene({ chapter, replay = false, onDone }: Props) {
  const [stage, setStage] = useState<"turn" | "chapter">(replay ? "chapter" : "turn");
  const words = chapter.text.split(" ");
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (stage !== "turn") return;
    const timer = window.setTimeout(() => setStage("chapter"), TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [stage]);

  useEffect(() => {
    if (stage !== "chapter" || shown >= words.length) return;
    const timer = window.setTimeout(() => setShown((n) => n + 1), WORD_MS);
    return () => window.clearTimeout(timer);
  }, [stage, shown, words.length]);

  const typing = shown < words.length;

  if (stage === "turn") {
    return (
      <div className="sz-scene sz-turn" role="dialog" aria-modal="true" aria-label={`Dia ${chapter.day} concluído`} onClick={() => setStage("chapter")}>
        <p className="pz-poster sz-passed">Missão cumprida</p>
        <div className="sz-days" aria-hidden="true">
          <span className="pz-poster sz-day-old">Dia {chapter.day}</span>
          <Sunrise size={34} className="sz-sun" />
          <span className="pz-poster sz-day-new">Dia {Math.min(28, chapter.day + 1)}</span>
        </div>
        <p className="sz-tap">toque para continuar</p>
      </div>
    );
  }

  return (
    <div className="sz-scene sz-chapter" role="dialog" aria-modal="true" aria-label={`Capítulo ${chapter.day}: ${chapter.title}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={weekArt(chapter.week)} alt="" className="sz-art" />
      <div className="sz-shade" aria-hidden="true" />
      <header className="sz-head">
        <p className="sz-kicker">
          Capítulo {chapter.day} · Semana {chapter.week} · {WEEK_NAMES[chapter.week]}
        </p>
        <h2 className="pz-poster sz-title">{chapter.title}</h2>
      </header>
      <div className="sz-body">
        <p className="sz-text" aria-live="polite">
          {words.slice(0, shown).join(" ")}
          {typing && <span className="sz-caret" aria-hidden="true" />}
        </p>
        <p className={typing ? "sz-next" : "sz-next on"}>
          <span>Próximo capítulo</span> {chapter.next}
        </p>
        <button type="button" className="pz-btn pz-btn-hot cz-big-btn sz-continue" onClick={typing ? () => setShown(words.length) : onDone}>
          {typing ? "Pular" : "Continuar"} <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
