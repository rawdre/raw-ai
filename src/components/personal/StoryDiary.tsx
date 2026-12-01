"use client";

import { useEffect, useState } from "react";
import { BookOpen, Lock, Play } from "lucide-react";
import { CHAPTERS, storyClipId, type Chapter } from "./story";
import { StoryScene } from "./StoryScene";
import { useCoachVoice } from "./useCoachVoice";
import { useCueAudio } from "./playerEffects";
import { STORY_LINES } from "./voice";

/** Every chapter unlocked so far (one per completed day), to watch again with André's narration.
 * `pending` names what is still missing today, so the lock says exactly what opens the next chapter. */
export function StoryDiary({ unlocked, pending = [] }: { unlocked: number; pending?: string[] }) {
  const [open, setOpen] = useState<Chapter | null>(null);
  const next = CHAPTERS[unlocked];

  return (
    <section>
      <h2 className="pz-poster pz-h2">
        <BookOpen size={18} aria-hidden="true" /> A história <small>um capítulo por dia completo</small>
      </h2>
      <ol className="sz-diary">
        {CHAPTERS.slice(0, Math.max(0, unlocked)).map((c) => (
          <li key={c.day}>
            <button type="button" className="sz-diary-item" onClick={() => setOpen(c)}>
              <span className="pz-poster">{c.day}</span>
              <span>{c.title}</span>
              <Play size={14} aria-hidden="true" />
            </button>
          </li>
        ))}
        {next && (
          <li>
            <p className="sz-diary-item locked">
              <span className="pz-poster">{next.day}</span>
              <span>
                Próximo capítulo: complete todas as missões de hoje
                {pending.length > 0 && <small className="sz-diary-pending">Falta: {pending.join(" · ")}</small>}
              </span>
              <Lock size={14} aria-hidden="true" />
            </p>
          </li>
        )}
      </ol>
      {open && <NarratedStory chapter={open} replay onClose={() => setOpen(null)} />}
    </section>
  );
}

/** A chapter cutscene with André's narration; `replay` skips the "Dia N → N+1" turn. */
export function NarratedStory({ chapter, replay = false, onClose }: { chapter: Chapter; replay?: boolean; onClose: () => void }) {
  const { say } = useCueAudio(true);
  const id = storyClipId(chapter.day);
  const coach = useCoachVoice(true, [id], say);

  useEffect(() => {
    const line = STORY_LINES.find((l) => l.id === id);
    if (line) coach.play([line]);
    return () => coach.stop();
  }, [coach, id]);

  return <StoryScene chapter={chapter} replay={replay} onDone={onClose} />;
}
