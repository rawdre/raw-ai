"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { BOOK1_ART, BOOK1_CHAPTERS, BOOK1_EN } from "@/lib/mtb/book1/chapters";
import { BOOK1_ES, BOOK1_PT } from "@/lib/mtb/book1/translations";
import { chapterText, HTML_LANG, LANG_LABEL, parseLang, UI } from "@/lib/mtb/i18n";
import { parsePage, placePictures, spreadOf, turn } from "@/lib/mtb/pages";
import { LANGS, type Lang } from "@/lib/mtb/types";
import { SITE_VERSION } from "@/lib/version";
import { BookPage } from "./BookPage";
import { ShareButton, useTextScale } from "./ReaderTools";
import { SeasonToggle, TrailMap, TrailQuiz } from "./Widgets";

const BOOKS = { en: BOOK1_EN, pt: BOOK1_PT, es: BOOK1_ES };
const LANG_KEY = "mtb-lang";
const PAGE_KEY = "mtb-page";
/** Wide, landscape screens get the open-book spread; everything else reads one page at a time. */
const WIDE_QUERY = "(min-width: 1000px) and (min-aspect-ratio: 5/4)";
const SWIPE_MIN_PX = 60;

function readStored(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function store(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* private mode: the choice just isn't remembered */ }
}

function useWide(): boolean {
  return useSyncExternalStore(
    (cb) => { const mq = window.matchMedia(WIDE_QUERY); mq.addEventListener("change", cb); return () => mq.removeEventListener("change", cb); },
    () => window.matchMedia(WIDE_QUERY).matches,
    () => false,
  );
}

/** The book: pages turned with arrows, swipes or the keyboard; one page on phones, a spread on desktops. */
export function MtbReader() {
  const [lang, setLang] = useState<Lang>("en");
  const [page, setPage] = useState(0);
  const [dir, setDir] = useState<"next" | "prev">("next");
  const [menuOpen, setMenuOpen] = useState(false);
  const [textScale, cycleTextScale] = useTextScale();
  const [shareUrl, setShareUrl] = useState("");
  const [seasonPic, setSeasonPic] = useState<Record<number, string>>({});
  const wide = useWide();
  const touch = useRef<{ x: number; y: number } | null>(null);

  const pages = useMemo(() => BOOK1_CHAPTERS.filter((c) => c.ready).flatMap((ch) => {
    const found = chapterText(BOOKS, lang, ch.id);
    if (!found) return [];
    return BOOK1_ART[ch.id].map((art) => ({
      ch, art, text: found.text.scenes[art.id], fallback: found.fallback,
      label: ch.label ? `${UI[lang].chapter} ${ch.label}` : undefined,
    }));
  }), [lang]);
  const total = pages.length;

  // Each photo is printed once in the whole book; covers, chapter openers, pinned pages and the season page go first.
  const pictures = useMemo(() => placePictures(
    pages.map((p) => p.art.bg),
    pages.map((p) => p.art.pin || p.art.kind === "title" || p.art.kind === "chapter" || p.art.widget === "seasons"),
  ), [pages]);

  // Language and the page come from the URL first, then the reader's last visit.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setLang(parseLang(q.get("lang") ?? readStored(LANG_KEY)));
    const start = parsePage(window.location.hash, total) ?? parsePage(readStored(PAGE_KEY), total);
    if (start !== null) setPage(start);
  }, [total]);

  useEffect(() => {
    document.documentElement.lang = HTML_LANG[lang];
    setShareUrl(`${window.location.origin}/mtb?lang=${lang}`);
  }, [lang]);

  const goTo = useCallback((target: number) => {
    if (target < 0 || target >= total) return;
    setDir(target >= page ? "next" : "prev");
    setPage(target);
    setMenuOpen(false);
    store(PAGE_KEY, String(target + 1));
    const url = new URL(window.location.href);
    url.hash = `p${target + 1}`;
    window.history.replaceState(null, "", url);
    window.scrollTo({ top: 0 });
  }, [page, total]);

  const flip = useCallback((step: 1 | -1) => goTo(turn(page, step, wide, total)), [goTo, page, wide, total]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowRight") flip(1);
      if (e.key === "ArrowLeft") flip(-1);
    };
    const onGoto = (e: Event) => {
      const i = pages.findIndex((p) => `${p.ch.id}-${p.art.id}` === (e as CustomEvent<string>).detail);
      if (i >= 0) goTo(i);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mtb-goto", onGoto);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("mtb-goto", onGoto); };
  }, [flip, goTo, pages]);

  const chooseLang = (l: Lang) => {
    setLang(l);
    store(LANG_KEY, l);
    const url = new URL(window.location.href);
    url.searchParams.set("lang", l);
    window.history.replaceState(null, "", url);
  };

  const onTouchStart = (e: React.TouchEvent) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start || (e.target as HTMLElement).closest(".mtb-table")) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy) * 1.5) flip(dx < 0 ? 1 : -1);
  };

  const ui = UI[lang];
  const shown = spreadOf(page, wide, total);
  const current = pages[page]?.ch;
  const firstPageOf = (chId: string) => pages.findIndex((p) => p.ch.id === chId);
  const atStart = turn(page, -1, wide, total) === page;
  const atEnd = turn(page, 1, wide, total) === page;
  const where = page === 0 ? ui.swipe : `${ui.page} ${shown.map((p) => p + 1).join("–")} ${ui.of} ${total}`;

  const widgetFor = (i: number, widget?: string) => {
    if (widget === "map") return <TrailMap lang={lang} />;
    if (widget === "quiz") return <TrailQuiz lang={lang} />;
    if (widget === "seasons") return <SeasonToggle lang={lang} onChange={(bg) => bg && setSeasonPic((o) => ({ ...o, [i]: bg }))} />;
    return undefined;
  };

  return (
    <div className="mtb-root" style={{ "--read-scale": textScale } as React.CSSProperties}>
      <header className="mtb-bar">
        <button type="button" className="mtb-bar__menu" onClick={() => setMenuOpen(true)} aria-expanded={menuOpen} aria-controls="mtb-contents">
          ☰ <span>{ui.contents}</span>
        </button>
        <p className="mtb-bar__where">{current?.title[lang]}</p>
        <button type="button" className="mtb-bar__tool" onClick={cycleTextScale} aria-label={ui.textSize} title={ui.textSize}>Aa</button>
        <ShareButton title={BOOK1_CHAPTERS[0].title[lang]} label={ui.share} copiedLabel={ui.copied} url={shareUrl} />
        <div className="mtb-langs" role="group" aria-label="Language">
          {LANGS.map((l) => (
            <button key={l} type="button" className={l === lang ? "is-on" : undefined} aria-pressed={l === lang} onClick={() => chooseLang(l)} title={LANG_LABEL[l]}>
              {l.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="mtb-progress" style={{ transform: `scaleX(${total > 1 ? (shown[shown.length - 1]) / (total - 1) : 1})` }} />
      </header>

      {menuOpen && (
        <nav id="mtb-contents" className="mtb-contents" aria-label={ui.contents}>
          <button type="button" className="mtb-contents__close" onClick={() => setMenuOpen(false)}>{ui.close} ✕</button>
          <ol>
            {BOOK1_CHAPTERS.filter((ch) => ch.ready).map((ch) => (
              <li key={ch.id}>
                <button type="button" onClick={() => goTo(firstPageOf(ch.id))}>
                  <b>{ch.label || "★"}</b> {ch.title[lang]} <i>{firstPageOf(ch.id) + 1}</i>
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <main className="mtb-desk" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <button type="button" className="mtb-side mtb-side--prev" onClick={() => flip(-1)} disabled={atStart} aria-label={ui.prev}>‹</button>
        <div key={shown.join("-")} className={`mtb-book mtb-turn--${dir}${shown.length === 1 ? " is-single" : ""}`}>
          {shown.map((i) => {
            const p = pages[i];
            return (
              <div key={i} className="mtb-leaf">
                <BookPage
                  number={i + 1} art={p.art} text={p.text} lang={lang} chapterLabel={p.label} fallback={p.fallback}
                  picture={seasonPic[i] ?? pictures[i]} widget={widgetFor(i, p.art.widget)}
                />
              </div>
            );
          })}
        </div>
        <button type="button" className="mtb-side mtb-side--next" onClick={() => flip(1)} disabled={atEnd} aria-label={ui.next}>›</button>
      </main>

      <nav className="mtb-pager" aria-label={ui.page}>
        <button type="button" onClick={() => flip(-1)} disabled={atStart} aria-label={ui.prev}>←</button>
        <p aria-live="polite">{where}</p>
        <button type="button" onClick={() => flip(1)} disabled={atEnd} aria-label={ui.next}>→</button>
        <span className="mtb-version">v{SITE_VERSION}</span>
      </nav>
    </div>
  );
}
