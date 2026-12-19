"use client";

import { ASSETS } from "@/lib/mtb/assets";
import { parseInline, UI } from "@/lib/mtb/i18n";
import type { Lang, SceneArt, SceneText } from "@/lib/mtb/types";
import { StatCounter } from "./StatCounter";

function Rich({ text }: { text: string }) {
  return <>{parseInline(text).map((s, i) => (s.em ? <em key={i}>{s.text}</em> : <span key={i}>{s.text}</span>))}</>;
}

interface SceneCardProps {
  index: number;
  art: SceneArt;
  text: SceneText;
  lang: Lang;
  chapterLabel?: string;
  fallback: boolean;
  director: boolean;
}

/** One scroll beat: a comic-style caption box riding over the backdrop. */
export function SceneCard({ index, art, text, lang, chapterLabel, fallback, director }: SceneCardProps) {
  const ui = UI[lang];
  const kind = art.kind ?? "text";
  const HeadingTag = kind === "title" ? "h1" : kind === "chapter" ? "h2" : "h3";
  const asset = ASSETS[art.bg];

  return (
    <section className={`mtb-scene mtb-scene--${kind}`} data-scene={index} aria-label={text.heading ?? undefined}>
      <div className="mtb-caption">
        {kind === "chapter" && chapterLabel && <p className="mtb-eyebrow">{chapterLabel}</p>}
        {kind === "chapter" && fallback && <p className="mtb-fallback">{ui.pending}</p>}
        {text.heading && <HeadingTag className="mtb-heading"><Rich text={text.heading} /></HeadingTag>}
        {text.body.map((p, i) => <p key={i} className={kind === "title" && i > 0 ? "mtb-byline" : undefined}><Rich text={p} /></p>)}
        {text.stats && <div className="mtb-stats">{text.stats.map((s) => <StatCounter key={s.label} stat={s} />)}</div>}
        {text.quote && <blockquote className="mtb-quote"><Rich text={text.quote} /></blockquote>}
        {text.tip && (
          <aside className="mtb-tip">
            <span className="mtb-tip__label">{ui.tip}</span>
            <Rich text={text.tip} />
          </aside>
        )}
        {kind === "title" && <p className="mtb-scrollhint">{ui.scroll} ↓</p>}
      </div>

      {director && (
        <aside className="mtb-director">
          <p><b>{ui.director} · {art.id}</b></p>
          <p>{asset?.origin === "real" ? ui.real : "Cartoon"}: {asset?.source}</p>
          {art.artNote && <p><b>{ui.photoNote}:</b> {art.artNote}</p>}
          {art.question && <p className="mtb-director__q"><b>{ui.question}:</b> {art.question}</p>}
        </aside>
      )}
    </section>
  );
}
