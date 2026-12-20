// Every picture the book uses, where it came from, and whether it is André's real
// photo or a cartoon twin. Real photos are the source of truth; cartoon twins come later.

export type Asset = {
  src: string;
  alt: string;
  kind: "image" | "video";
  poster?: string;
  origin: "real" | "cartoon";
  /** Where the original lives (credit / provenance). */
  source: string;
  /** CSS object-position, so the subject stays in frame on phones. */
  focus?: string;
};

const B = "/mtb/book1";

export const ASSETS: Record<string, Asset> = {
  reel: { src: `${B}/reel.mp4`, poster: `${B}/reel-poster.jpg`, kind: "video", origin: "real", alt: "André's reel: red-dirt POV cutting to illustrated cerrado scenes", source: "Instagram reel Dc9tm3vzkOH" },
  "sunset-lake": { src: `${B}/sunset-lake.webp`, kind: "image", origin: "real", alt: "Red sun setting over Lago Paranoá", source: "Book photo, p. 206" },
  "daughter-trail": { src: `${B}/daughter-trail.webp`, kind: "image", origin: "real", alt: "André's daughter riding a red-dirt singletrack through cerrado flowers, the TV tower behind her", source: "Book photo, p. 8 (shared with André's OK, 12/20)", focus: "50% 40%" },
  "spider-helmet": { src: `${B}/spider-helmet.webp`, kind: "image", origin: "cartoon", alt: "Cartoon: a hairy spider sitting inside André's bike helmet on the red dirt", source: "Higgsfield cartoon from André's story (12/20)" },
  capybara: { src: `${B}/capybara.webp`, kind: "image", origin: "real", alt: "A capybara grazing, ignoring everyone", source: "Book photo, p. 30" },
  "andre-orange": { src: `${B}/andre-orange.webp`, kind: "image", origin: "real", alt: "André in an orange jersey and helmet above a green valley", source: "Book photo, p. 25", focus: "50% 30%" },
  "red-road": { src: `${B}/red-road.webp`, kind: "image", origin: "real", alt: "A straight red-dirt road between green walls of cerrado", source: "Book photo, p. 82" },
  "campo-sujo": { src: `${B}/campo-sujo.webp`, kind: "image", origin: "real", alt: "Open cerrado with scattered twisted trees under a big sky", source: "Book photo, p. 28" },
  "creek-crossing": { src: `${B}/creek-crossing.webp`, kind: "image", origin: "real", alt: "A rider splashing through a creek under green canopy", source: "Book photo, p. 105" },
  "uniao-arch-2018": { src: `${B}/uniao-arch-2018.webp`, kind: "image", origin: "real", alt: "André's selfie under the Trilha União arch", source: "Google Photos, 14 Sep 2018", focus: "50% 25%" },
  "uniao-mirante": { src: `${B}/uniao-mirante.webp`, kind: "image", origin: "real", alt: "André's bike under the Mirante da Trilha União lookout sign", source: "Google Photos, 7 Oct 2019" },
  "golden-grass": { src: `${B}/golden-grass.webp`, kind: "image", origin: "real", alt: "A rider in a yellow jersey through tall golden grass", source: "Google Photos video, 19 Aug 2021" },
  "lone-tree-sunset": { src: `${B}/lone-tree-sunset.webp`, kind: "image", origin: "real", alt: "Orange cerrado sunset with a lone tree above the city lights", source: "Pixel, 18 Oct 2026 (near Grande Colorado)" },
  "uniao-map": { src: `${B}/uniao-map.webp`, kind: "image", origin: "real", alt: "André beside the Trilha União trail map at the Parque Nacional gate", source: "Google Photos, 7 Oct 2019", focus: "40% 40%" },
  "group-2018": { src: `${B}/group-2018.webp`, kind: "image", origin: "real", alt: "Bravos riders in their yellow jerseys at a trailhead sign", source: "Google Photos, 13 Oct 2018 · Bravos" },
  "utopia-club": { src: `${B}/utopia-club.webp`, kind: "image", origin: "real", alt: "Utopia Bike (RK) and Império dos Nobres riders with their banner", source: "Book photo, p. 161 · Utopia Bike + Império dos Nobres" },
  "overlook-bike": { src: `${B}/overlook-bike.webp`, kind: "image", origin: "real", alt: "A bike resting at a rocky overlook under blue sky", source: "Book photo, p. 53" },
  "pedra-dos-amigos": { src: `${B}/pedra-dos-amigos.webp`, kind: "image", origin: "real", alt: "The Pedra dos Amigos sign with Brasília spread out below", source: "Google Photos, 19 Jun 2022" },
  "flowers": { src: `${B}/flowers.webp`, kind: "image", origin: "real", alt: "Cerrado wildflowers, white puffs on tall stems", source: "Book photo, p. 32" },
  "jk-bridge": { src: `${B}/jk-bridge.webp`, kind: "image", origin: "real", alt: "The JK Bridge lit up at night over Lago Paranoá", source: "Book photo, p. 34" },
  "specialized-forest": { src: `${B}/specialized-forest.webp`, kind: "image", origin: "real", alt: "A Specialized mountain bike on a forest trail", source: "Book photo, p. 42" },
  "singletrack-sky": { src: `${B}/singletrack-sky.webp`, kind: "image", origin: "real", alt: "Singletrack under a huge blue sky", source: "Book photo, p. 68" },
  "flona-sign": { src: `${B}/flona-sign.webp`, kind: "image", origin: "real", alt: "André's selfie at the FLONA / Água Mineral trail signs", source: "Book photo, p. 85" },
  "golden-singletrack": { src: `${B}/golden-singletrack.webp`, kind: "image", origin: "real", alt: "Golden singletrack stretching through the cerrado", source: "Book photo, p. 99" },
  "forest-singletrack": { src: `${B}/forest-singletrack.webp`, kind: "image", origin: "real", alt: "Narrow singletrack climbing through gallery forest", source: "Book photo, p. 114" },
  "rocky-descent": { src: `${B}/rocky-descent.webp`, kind: "image", origin: "real", alt: "A loose, rocky descent seen over the handlebars", source: "Book photo, p. 118" },
  "forest-bridge": { src: `${B}/forest-bridge.webp`, kind: "image", origin: "real", alt: "A bike on a wooden bridge in the forest", source: "Book photo, p. 130" },
  "waterfall-swim": { src: `${B}/waterfall-swim.webp`, kind: "image", origin: "real", alt: "Riders swimming under a tall waterfall", source: "Book photo, p. 142" },
  "bike-hikers": { src: `${B}/bike-hikers.webp`, kind: "image", origin: "real", alt: "André's bike at a trailhead with the group heading in", source: "Book photo, p. 145" },
  "canyon-waterfall": { src: `${B}/canyon-waterfall.webp`, kind: "image", origin: "real", alt: "A waterfall dropping into a green canyon", source: "Book photo, p. 149" },
  "wheel-view": { src: `${B}/wheel-view.webp`, kind: "image", origin: "real", alt: "The trail seen through a bike wheel", source: "Book photo, p. 164" },
  "race-dust": { src: `${B}/race-dust.webp`, kind: "image", origin: "real", alt: "A racer kicking up dust on a cerrado trail", source: "Book photo, p. 172" },
  "andre-yellow": { src: `${B}/andre-yellow.webp`, kind: "image", origin: "real", alt: "André in a yellow jersey and red helmet", source: "Book photo, p. 195", focus: "50% 35%" },
  "bike-overlook-rail": { src: `${B}/bike-overlook-rail.webp`, kind: "image", origin: "real", alt: "A bike leaning on a wooden rail above the valley", source: "Book photo, p. 212" },
  "indio-professor": { src: `${B}/indio-professor.webp`, kind: "image", origin: "real", alt: "André at the Trilha Índio / Trilha Professor signpost: Nada tire, além de fotos", source: "Google Photos, 22 Jun 2019", focus: "50% 30%" },
  "pov-rocky": { src: `${B}/pov-rocky.webp`, kind: "image", origin: "real", alt: "POV: a rocky drop in the trail", source: "Google Photos, 12 Jan 2020" },
  "pov-grass": { src: `${B}/pov-grass.webp`, kind: "image", origin: "real", alt: "POV: doubletrack through tall green grass", source: "Google Photos, 27 Feb 2020" },
  "pov-forest": { src: `${B}/pov-forest.webp`, kind: "image", origin: "real", alt: "POV: a forest singletrack between eucalyptus", source: "Google Photos, 5 Jun 2020" },
  "pump-track": { src: `${B}/pump-track.webp`, kind: "image", origin: "real", alt: "André at a pump track with tire jumps", source: "Google Photos, 14 Apr 2021", focus: "50% 40%" },
  "lake-view": { src: `${B}/lake-view.webp`, kind: "image", origin: "real", alt: "POV: singletrack with Lago Paranoá on the horizon", source: "Google Photos, 25 Mar 2022" },
  "carolina-rider": { src: `${B}/carolina-rider.webp`, kind: "image", origin: "real", alt: "A rider climbing a red-dirt trail at Carolina", source: "Google Photos, 1 Apr 2023 · Carolina" },
  "andre-cliffs": { src: `${B}/andre-cliffs.webp`, kind: "image", origin: "real", alt: "André with his bike by a lake below stone cliffs", source: "Google Photos, 1 Apr 2023", focus: "50% 60%" },
  "singletrack-2024": { src: `${B}/singletrack-2024.webp`, kind: "image", origin: "real", alt: "A rider on tight singletrack through the brush", source: "Google Photos, 27 Apr 2024" },
  "jump-pov": { src: `${B}/jump-pov.webp`, kind: "image", origin: "real", alt: "POV: a dirt jump line", source: "Google Photos, 4 Jul 2024" },
  "green-valley-rider": { src: `${B}/green-valley-rider.webp`, kind: "image", origin: "real", alt: "A rider dropping into a green valley", source: "Google Photos, 15 May 2025" },
  "waterfall-bike-2026": { src: `${B}/waterfall-bike-2026.webp`, kind: "image", origin: "real", alt: "André\'s bike resting beside Cachoeira do Buriti, near his house", source: "Google Photos, 27 Jan 2026" },
  "pedra-2026": { src: `${B}/pedra-2026.webp`, kind: "image", origin: "real", alt: "A bike at the Pedra dos Amigos lookout", source: "Google Photos, 2 May 2026" },
  "crash": { src: `${B}/crash.webp`, kind: "image", origin: "real", alt: "A rider down on the trail after a crash", source: "Google Photos" },
  "andre-green": { src: `${B}/andre-green.webp`, kind: "image", origin: "real", alt: "André grinning in a green jersey on the trail", source: "Google Photos, 31 Dec 2023", focus: "50% 30%" },
  "group-arch": { src: `${B}/group-arch.webp`, kind: "image", origin: "real", alt: "Riders passing under the Trilha Inclusiva Pedra dos Amigos arch", source: "Google Photos · group ride" },
  "group-dust": { src: `${B}/group-dust.webp`, kind: "image", origin: "real", alt: "A group riding into the sun on red dirt", source: "Google Photos · group ride" },
  "group-climb": { src: `${B}/group-climb.webp`, kind: "image", origin: "real", alt: "Riders climbing through tall cerrado grass", source: "Google Photos · group ride" },
  "group-red-road": { src: `${B}/group-red-road.webp`, kind: "image", origin: "real", alt: "A rider on a red road between golden grass", source: "Google Photos · group ride" },
  "group-pair": { src: `${B}/group-pair.webp`, kind: "image", origin: "real", alt: "Two riders side by side on a dusty climb", source: "Google Photos · group ride" },
  "red-puddle": { src: `${B}/red-puddle.webp`, kind: "image", origin: "real", alt: "A rider past a red-mud puddle in the rainy season", source: "Google Photos, 28 Nov 2025" },
  "bahia-pool": { src: `${B}/bahia-pool.webp`, kind: "image", origin: "real", alt: "A waterfall into an emerald pool in the Bahia cerrado", source: "Pixel, 27 Sep 2026 · western Bahia" },
  "andre-falls": { src: `${B}/andre-falls.webp`, kind: "image", origin: "real", alt: "André in the pool, arms up, facing the waterfall", source: "Pixel, 27 Sep 2026 · western Bahia" },
  "tv-tower-storm": { src: `${B}/tv-tower-storm.webp`, kind: "image", origin: "real", alt: "The TV Tower under storm clouds", source: "Pixel, 26 Nov 2026" },
  "cartoon-andre": { src: `${B}/cartoon-andre.webp`, kind: "image", origin: "cartoon", alt: "Cartoon of André riding red cerrado singletrack at sunset", source: "Higgsfield illustration" },
  "cartoon-lake-banner": { src: `${B}/cartoon-lake-banner.webp`, kind: "image", origin: "cartoon", alt: "Cartoon of André with his bike by the lake and the JK Bridge", source: "Higgsfield illustration" },
};
