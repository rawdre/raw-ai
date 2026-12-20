"use client";

import { useEffect, useMemo, useState } from "react";
import { ASSETS } from "@/lib/mtb/assets";
import { backdropLooks } from "@/lib/mtb/looks";
import { BOOK1_ART, BOOK1_CHAPTERS, BOOK1_EN } from "@/lib/mtb/book1/chapters";
import { BOOK1_ES, BOOK1_PT } from "@/lib/mtb/book1/translations";
import { chapterText, HTML_LANG, LANG_LABEL, parseLang, UI } from "@/lib/mtb/i18n";
import { LANGS, type Lang } from "@/lib/mtb/types";
import { SITE_VERSION } from "@/lib/version";
import { Backdrop } from "./Backdrop";
import { SceneCard } from "./SceneCard";
import { SeasonToggle, TrailMap, TrailQuiz } from "./Widgets";

const BOOKS = { en: BOOK1_EN, pt: BOOK1_PT, es: BOOK1_ES };
const LANG_KEY = "mtb-lang";

function readStoredLang(): string | null {
  try { return localStorage.getItem(LANG_KEY); } catch { return null; }
}
function storeLang(l: Lang) {
  try { localStorage.setItem(LANG_KEY, l); } catch { /* private mode: the choice just isn't remembered */ }
}

function widgetFor(widget: string | undefined, lang: Lang, setBg: (bg: string | null) => void) {
  if (widget === "map") return <TrailMap lang={lang} />;
  if (widget === "quiz") return <TrailQuiz lang={lang} />;
  if (widget === "seasons") return <SeasonToggle lang={lang} onChange={setBg} />;
  return undefined;
}

/** The interactive book: fixed backdrop, scenes scrolling over it, language switch and contents. */
export function MtbReader() {
  const [lang, setLang] = useState<Lang>("en");
  const [director, setDirector] = useState(false);
  const [active, setActive] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [bgOverride, setBgOverride] = useState<Record<number, string>>({});

  // Language and director mode come from the URL first, then the reader's last choice.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setLang(parseLang(q.get("lang") ?? readStoredLang()));
    setDirector(q.has("director"));
  }, []);

  useEffect(() => { document.documentElement.lang = HTML_LANG[lang]; }, [lang]);

  const chooseLang = (l: Lang) => {
    setLang(l);
    storeLang(l);
    const url = new URL(window.location.href);
    url.searchParams.set("lang", l);
    window.history.replaceState(null, "", url);
  };

  const scenes = useMemo(() => BOOK1_CHAPTERS.filter((c) => c.ready).flatMap((ch) => {
    const found = chapterText(BOOKS, lang, ch.id);
    if (!found) return [];
    return BOOK1_ART[ch.id].map((art) => ({
      ch, art, text: found.text.scenes[art.id], fallback: found.fallback,
      label: ch.label ? `${UI[lang].chapter} ${ch.label}` : undefined,
    }));
  }), [lang]);

  // The scene crossing the middle of the screen owns the backdrop.
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.scene));
    }, { rootMargin: "-50% 0px -50% 0px" });
    document.querySelectorAll<HTMLElement>("[data-scene]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [scenes]);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? window.scrollY / max : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Looks come from the book's own pictures (not the season switch), so they never shift.
  const looks = useMemo(() => backdropLooks(scenes.map((s) => s.art.bg), (k) => ASSETS[k]?.kind !== "video"), [scenes]);
  const layers = scenes.map((s, i) => (bgOverride[i] ? { key: bgOverride[i], look: "photo" as const } : { key: s.art.bg, look: looks[i] }));

  const ui = UI[lang];
  const current = scenes[active]?.ch;

  return (
    <div className="mtb-root">
      <Backdrop layers={layers} active={active} />

      <header className="mtb-bar">
        <button type="button" className="mtb-bar__menu" onClick={() => setMenuOpen(true)} aria-expanded={menuOpen} aria-controls="mtb-contents">
          ☰ <span>{ui.contents}</span>
        </button>
        <p className="mtb-bar__where">{current?.title[lang]}</p>
        <div className="mtb-langs" role="group" aria-label="Language">
          {LANGS.map((l) => (
            <button key={l} type="button" className={l === lang ? "is-on" : undefined} aria-pressed={l === lang} onClick={() => chooseLang(l)} title={LANG_LABEL[l]}>
              {l.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="mtb-progress" style={{ transform: `scaleX(${progress})` }} />
      </header>

      {menuOpen && (
        <nav id="mtb-contents" className="mtb-contents" aria-label={ui.contents}>
          <button type="button" className="mtb-contents__close" onClick={() => setMenuOpen(false)}>{ui.close} ✕</button>
          <ol>
            {BOOK1_CHAPTERS.map((ch) => (
              <li key={ch.id} className={ch.ready ? undefined : "is-soon"}>
                {ch.ready
                  ? <a href={`#${ch.id}`} onClick={() => setMenuOpen(false)}><b>{ch.label || "★"}</b> {ch.title[lang]}</a>
                  : <span><b>{ch.label}</b> {ch.title[lang]} <i>{ui.soon}</i></span>}
              </li>
            ))}
          </ol>
        </nav>
      )}

      <main className="mtb-story">
        {scenes.map((s, i) => (
          <div key={`${s.ch.id}-${s.art.id}`} id={s.art.kind === "chapter" || s.art.kind === "title" ? s.ch.id : `${s.ch.id}-${s.art.id}`}>
            <SceneCard
              index={i} art={s.art} text={s.text} lang={lang} chapterLabel={s.label} fallback={s.fallback} director={director}
              widget={widgetFor(s.art.widget, lang, (bg) => setBgOverride((o) => (bg ? { ...o, [i]: bg } : o)))}
            />
          </div>
        ))}
        <footer className="mtb-end">
          <p>{BOOK1_CHAPTERS.every((c) => c.ready) ? "Bora pedalar!" : `${ui.soon}: ${BOOK1_CHAPTERS.find((c) => !c.ready)?.title[lang]}`}</p>
          <p className="mtb-version">v{SITE_VERSION}</p>
        </footer>
      </main>
    </div>
  );
}
