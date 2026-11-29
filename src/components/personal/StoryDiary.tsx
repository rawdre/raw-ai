"use client";

import { useEffect, useState } from "react";
import { BookOpen, Lock, Play } from "lucide-react";
import { CHAPTERS, storyClipId, type Chapter } from "./story";
import { StoryScene } from "./StoryScene";
import { useCoachVoice } from "./useCoachVoice";
import { useCueAudio } from "./playerEffects";
import { STORY_LINES } from "./voice";

/** Every chapter unlocked so far, to watch again with André's narration. */
export function StoryDiary({ unlocked }: { unlocked: number }) {
  const [open, setOpen] = useState<Chapter | null>(null);
  const next = CHAPTERS[unlocked];

  return (
    <section>
      <h2 className="pz-poster pz-h2">
        <BookOpen size={18} aria-hidden="true" /> A história <small>um capítulo por treino</small>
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
              <span>Próximo capítulo: termine o treino de hoje</span>
              <Lock size={14} aria-hidden="true" />
            </p>
          </li>
        )}
      </ol>
      {open && <Replay chapter={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

function Replay({ chapter, onClose }: { chapter: Chapter; onClose: () => void }) {
  const { say } = useCueAudio(true);
  const id = storyClipId(chapter.day);
  const coach = useCoachVoice(true, [id], say);

  useEffect(() => {
    const line = STORY_LINES.find((l) => l.id === id);
    if (line) coach.play([line]);
    return () => coach.stop();
  }, [coach, id]);

  return <StoryScene chapter={chapter} replay onDone={onClose} />;
}
