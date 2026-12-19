"use client";

import { ASSETS } from "@/lib/mtb/assets";
import { parseInline, UI } from "@/lib/mtb/i18n";
import type { Lang, SceneArt, SceneText } from "@/lib/mtb/types";
import type { ReactNode } from "react";
import { StatCounter } from "./StatCounter";
import { Checklist } from "./Widgets";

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
  /** Interactive piece rendered inside the caption (map, quiz, season switch). */
  widget?: ReactNode;
}

/** One scroll beat: a comic-style caption box riding over the backdrop. */
export function SceneCard({ index, art, text, lang, chapterLabel, fallback, director, widget }: SceneCardProps) {
  const ui = UI[lang];
  const kind = art.kind ?? "text";
  const HeadingTag = kind === "title" ? "h1" : kind === "chapter" ? "h2" : "h3";
  const anchor = `${art.id}`;
  const asset = ASSETS[art.bg];

  return (
    <section className={`mtb-scene mtb-scene--${kind}`} data-scene={index} aria-label={text.heading ?? undefined}>
      <div className="mtb-caption">
        {kind === "chapter" && chapterLabel && <p className="mtb-eyebrow">{chapterLabel}</p>}
        {kind === "chapter" && fallback && <p className="mtb-fallback">{ui.pending}</p>}
        {text.heading && <HeadingTag className="mtb-heading"><Rich text={text.heading} /></HeadingTag>}
        {text.rating && <p className="mtb-rating"><Rich text={text.rating} /></p>}
        {text.facts && (
          <dl className="mtb-facts">
            {text.facts.map((f) => (
              <div key={f.label}><dt>{f.label}</dt><dd><Rich text={f.value} /></dd></div>
            ))}
          </dl>
        )}
        {text.body.map((p, i) => <p key={i} className={kind === "title" && i > 0 ? "mtb-byline" : undefined}><Rich text={p} /></p>)}
        {text.list && (art.widget === "checklist"
          ? <Checklist id={anchor} items={text.list} />
          : <ul className="mtb-list">{text.list.map((li, i) => <li key={i}><Rich text={li} /></li>)}</ul>)}
        {text.groups?.map((g, i) => (
          <div key={g.title}>
            <p className="mtb-group-title">{g.title}</p>
            <Checklist id={`${anchor}-${i}`} items={g.items} />
          </div>
        ))}
        {text.table && (
          <div className="mtb-table">
            <table>
              <thead><tr>{text.table.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>{text.table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}><Rich text={c} /></td>)}</tr>)}</tbody>
            </table>
          </div>
        )}
        {widget}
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
