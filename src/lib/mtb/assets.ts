// Every picture the book uses, where it came from, and whether it is André's real
// photo or a cartoon twin. Real photos are the source of truth; cartoon twins come later.

export type Asset = {
  src: string;
  alt: string;
  kind: "image" | "video";
  poster?: string;
  origin: "real" | "cartoon";
  /** Where the original lives, for the director view. */
  source: string;
  /** CSS object-position, so the subject stays in frame on phones. */
  focus?: string;
};

const B = "/mtb/book1";

export const ASSETS: Record<string, Asset> = {
  reel: { src: `${B}/reel.mp4`, poster: `${B}/reel-poster.jpg`, kind: "video", origin: "real", alt: "André's reel: red-dirt POV cutting to illustrated cerrado scenes", source: "Instagram reel Dc9tm3vzkOH" },
  "sunset-lake": { src: `${B}/sunset-lake.webp`, kind: "image", origin: "real", alt: "Red sun setting over Lago Paranoá", source: "Book photo, p. 206" },
  capybara: { src: `${B}/capybara.webp`, kind: "image", origin: "real", alt: "A capybara grazing, ignoring everyone", source: "Book photo, p. 30" },
  "andre-orange": { src: `${B}/andre-orange.webp`, kind: "image", origin: "real", alt: "André in an orange jersey and helmet above a green valley", source: "Book photo, p. 25", focus: "50% 30%" },
  "young-rider": { src: `${B}/young-rider.webp`, kind: "image", origin: "real", alt: "A young rider on singletrack through cerrado wildflowers", source: "Book photo, p. 8" },
  "valley-crest": { src: `${B}/valley-crest.webp`, kind: "image", origin: "real", alt: "André with his bike on a ridge above a wide green valley and flat-topped mesas", source: "Google Photos, 1 Apr 2023" },
  "red-road": { src: `${B}/red-road.webp`, kind: "image", origin: "real", alt: "A straight red-dirt road between green walls of cerrado", source: "Book photo, p. 82" },
  "campo-sujo": { src: `${B}/campo-sujo.webp`, kind: "image", origin: "real", alt: "Open cerrado with scattered twisted trees under a big sky", source: "Book photo, p. 28" },
  "creek-crossing": { src: `${B}/creek-crossing.webp`, kind: "image", origin: "real", alt: "A rider splashing through a creek under green canopy", source: "Book photo, p. 105" },
  "uniao-arch-2018": { src: `${B}/uniao-arch-2018.webp`, kind: "image", origin: "real", alt: "André's selfie under the Trilha União arch", source: "Google Photos, 14 Sep 2018", focus: "50% 25%" },
  "uniao-mirante": { src: `${B}/uniao-mirante.webp`, kind: "image", origin: "real", alt: "André's bike under the Mirante da Trilha União lookout sign", source: "Google Photos, 7 Oct 2019" },
  "golden-grass": { src: `${B}/golden-grass.webp`, kind: "image", origin: "real", alt: "A rider in a yellow jersey through tall golden grass", source: "Google Photos video, 19 Aug 2021" },
  "lone-tree-sunset": { src: `${B}/lone-tree-sunset.webp`, kind: "image", origin: "real", alt: "Orange cerrado sunset with a lone tree above the city lights", source: "Pixel, 18 Oct 2026 (near Grande Colorado)" },
  "uniao-map": { src: `${B}/uniao-map.webp`, kind: "image", origin: "real", alt: "André beside the Trilha União trail map at the Parque Nacional gate", source: "Google Photos, 7 Oct 2019", focus: "40% 40%" },
  "group-2018": { src: `${B}/group-2018.webp`, kind: "image", origin: "real", alt: "A group of riders in matching jerseys at a trailhead sign", source: "Google Photos, 13 Oct 2018" },
  "utopia-club": { src: `${B}/utopia-club.webp`, kind: "image", origin: "real", alt: "Utopia Bike Club DF riders with their banner", source: "Book photo, p. 161" },
  "overlook-bike": { src: `${B}/overlook-bike.webp`, kind: "image", origin: "real", alt: "A bike resting at a rocky overlook under blue sky", source: "Book photo, p. 53" },
  "pedra-dos-amigos": { src: `${B}/pedra-dos-amigos.webp`, kind: "image", origin: "real", alt: "The Pedra dos Amigos sign with Brasília spread out below", source: "Google Photos, 19 Jun 2022" },
};
