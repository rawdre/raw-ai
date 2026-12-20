// How a backdrop is drawn. The first time a photo appears it is the real shot; when the
// story comes back to it later it returns drawn as a comic, then as a soft dreamy memory,
// so the reader never sees the exact same picture twice.

export type Look = "photo" | "comic" | "dream";

const REPEAT_LOOKS: Look[] = ["comic", "dream"];

/** One look per scene. Back-to-back scenes on the same picture share a look, so the
 *  picture doesn't flicker while the text scrolls over it. */
export function backdropLooks(keys: string[], canStylize: (key: string) => boolean = () => true): Look[] {
  const seen = new Map<string, number>();
  let prev: string | undefined;
  let prevLook: Look = "photo";
  return keys.map((key) => {
    if (key === prev) return prevLook;
    const times = seen.get(key) ?? 0;
    seen.set(key, times + 1);
    const look: Look = times === 0 || !canStylize(key) ? "photo" : REPEAT_LOOKS[(times - 1) % REPEAT_LOOKS.length];
    prev = key;
    prevLook = look;
    return look;
  });
}

/** The drawn version sits next to the photo: trail.webp → trail-comic.webp. */
export const comicSrc = (src: string) => src.replace(/\.webp$/, "-comic.webp");
