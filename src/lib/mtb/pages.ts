// Which page of the book prints which picture. Every scene names the picture it would
// like, but the book has far more pages than photos, so each photo is printed exactly
// once: anchor pages (cover, chapter openers) claim theirs first, then every other photo
// lands on the page that wants it and sits farthest from the pictures already printed.

/** One entry per page: the picture to print there, or null for a text-only page. */
export function placePictures(keys: readonly string[], anchors: readonly boolean[]): (string | null)[] {
  const placed: (string | null)[] = keys.map(() => null);
  const used = new Set<string>();
  const printedAt: number[] = [];

  const print = (i: number) => {
    placed[i] = keys[i];
    used.add(keys[i]);
    printedAt.push(i);
  };

  keys.forEach((k, i) => { if (anchors[i] && !used.has(k)) print(i); });

  const wanted = new Map<string, number[]>();
  keys.forEach((k, i) => { if (!used.has(k)) wanted.set(k, [...(wanted.get(k) ?? []), i]); });

  // Photos with the fewest choices go first, so a one-off photo is never crowded out.
  const queue = [...wanted.entries()].sort((a, b) => a[1].length - b[1].length || a[1][0] - b[1][0]);
  const gap = (i: number) => (printedAt.length ? Math.min(...printedAt.map((p) => Math.abs(p - i))) : Infinity);

  for (const [, pages] of queue) {
    const best = pages.reduce((a, b) => (gap(b) > gap(a) ? b : a));
    print(best);
  }
  return placed;
}

/** The pages on screen. Phones show one page; wide screens show an open book: the cover
 *  alone, then pages 1–2, 3–4, … side by side. */
export function spreadOf(page: number, wide: boolean, total: number): number[] {
  if (!wide || page === 0) return [page];
  const left = page % 2 === 1 ? page : page - 1;
  return [left, left + 1].filter((p) => p < total);
}

/** Where the next / previous arrow goes from `page`; stays put at either end of the book. */
export function turn(page: number, step: 1 | -1, wide: boolean, total: number): number {
  const first = spreadOf(page, wide, total)[0];
  const size = wide && first > 0 ? 2 : 1;
  const target = step === 1 ? first + size : wide && first === 1 ? 0 : first - (wide && first > 1 ? 2 : 1);
  return target < 0 || target >= total ? page : target;
}

/** Reads a 1-based "#p12" page link (or a stored page) into a safe 0-based index. */
export function parsePage(value: string | null | undefined, total: number): number | null {
  const m = /^#?p?(\d{1,4})$/.exec(value ?? "");
  if (!m) return null;
  const n = Number(m[1]) - 1;
  return n >= 0 && n < total ? n : null;
}
