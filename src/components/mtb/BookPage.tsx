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

/** A photo printed on the page like a plate in a book: sharp, framed, never filtered. */
function Plate({ assetKey }: { assetKey: string }) {
  const a = ASSETS[assetKey];
  if (!a) return null;
  return (
    <figure className="mtb-plate">
      {a.kind === "video"
        ? <video src={a.src} poster={a.poster} autoPlay muted loop playsInline aria-label={a.alt} />
        : <img src={a.src} alt={a.alt} loading="lazy" decoding="async" style={{ objectPosition: a.focus ?? "50% 50%" }} />}
    </figure>
  );
}

interface BookPageProps {
  number: number;
  art: SceneArt;
  text: SceneText;
  lang: Lang;
  chapterLabel?: string;
  fallback: boolean;
  director: boolean;
  /** The picture printed on this page, or null for a text-only page. */
  picture: string | null;
  /** Interactive piece rendered in the page (map, quiz, season switch). */
  widget?: ReactNode;
}

/** One page of the book: an optional photo plate, the words, and the page number. */
export function BookPage({ number, art, text, lang, chapterLabel, fallback, director, picture, widget }: BookPageProps) {
  const ui = UI[lang];
  const kind = art.kind ?? "text";

  if (kind === "title") {
    return (
      <article className="mtb-page mtb-page--cover">
        {picture && <Plate assetKey={picture} />}
        <div className="mtb-cover__words">
          <h1><Rich text={text.heading ?? ""} /></h1>
          {text.body.map((p, i) => <p key={i} className={i > 0 ? "mtb-byline" : undefined}><Rich text={p} /></p>)}
        </div>
      </article>
    );
  }

  const HeadingTag = kind === "chapter" ? "h2" : "h3";
  const asset = picture ? ASSETS[picture] : undefined;

  return (
    <article className={`mtb-page mtb-page--${kind}${picture ? " has-plate" : ""}`}>
      {kind === "chapter" && chapterLabel && <p className="mtb-eyebrow">{chapterLabel}</p>}
      {kind === "chapter" && text.heading && <HeadingTag className="mtb-heading"><Rich text={text.heading} /></HeadingTag>}
      {picture && <Plate assetKey={picture} />}
      {kind === "chapter" && fallback && <p className="mtb-fallback">{ui.pending}</p>}
      {kind !== "chapter" && text.heading && <HeadingTag className="mtb-heading"><Rich text={text.heading} /></HeadingTag>}
      {text.rating && <p className="mtb-rating"><Rich text={text.rating} /></p>}
      {text.facts && (
        <dl className="mtb-facts">
          {text.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd><Rich text={f.value} /></dd></div>)}
        </dl>
      )}
      <div className={kind === "chapter" ? "mtb-prose mtb-prose--opener" : "mtb-prose"}>
        {text.body.map((p, i) => <p key={i}><Rich text={p} /></p>)}
      </div>
      {text.list && (art.widget === "checklist"
        ? <Checklist id={art.id} items={text.list} />
        : <ul className="mtb-list">{text.list.map((li, i) => <li key={i}><Rich text={li} /></li>)}</ul>)}
      {text.groups?.map((g, i) => (
        <div key={g.title}>
          <p className="mtb-group-title">{g.title}</p>
          <Checklist id={`${art.id}-${i}`} items={g.items} />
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

      {director && (
        <aside className="mtb-director">
          <p><b>{ui.director} · {art.id}</b></p>
          <p>{asset ? `${asset.origin === "real" ? ui.real : "Cartoon"}: ${asset.source}` : `(${art.bg} printed elsewhere)`}</p>
          {art.artNote && <p><b>{ui.photoNote}:</b> {art.artNote}</p>}
          {art.question && <p className="mtb-director__q"><b>{ui.question}:</b> {art.question}</p>}
        </aside>
      )}
      <p className="mtb-folio">{number}</p>
    </article>
  );
}
