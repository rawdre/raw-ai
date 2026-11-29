// "RAW: Vida Real · Operação Shape" — the 28-day story. One chapter unlocks per workout,
// shown as a cutscene after "Missão cumprida" and narrated in André's voice.
// Written in the second person, so it works for every player.

export type Chapter = {
  day: number;
  week: 1 | 2 | 3 | 4;
  title: string;
  /** The scene, narrated. */
  text: string;
  /** The hook for tomorrow, shown during the day-change transition. */
  next: string;
};

export const CHAPTERS: Chapter[] = [
  // Semana 1 · Despertar · chefão: O Sofá
  { day: 1, week: 1, title: "O primeiro passo", text: "Brasília acordou do mesmo jeito de sempre. Você, não. Quinze minutos, e o sofá percebeu que perdeu o dono.", next: "Amanhã o sofá vai tentar te puxar de volta." },
  { day: 2, week: 1, title: "A tentação", text: "Controle remoto na mão, série nova esperando. Você largou tudo e foi treinar. O sofá anotou seu nome.", next: "Amanhã: o corpo reclama. Você responde." },
  { day: 3, week: 1, title: "Dor de quem começou", text: "As pernas reclamaram na escada. Isso não é fraqueza, é o corpo avisando que a mudança chegou.", next: "Amanhã o Eixão te espera." },
  { day: 4, week: 1, title: "Eixão livre", text: "Do alto do Eixo, a cidade parecia menor. Você está maior do que ontem, por dentro e por fora.", next: "Amanhã a rotina tenta te derrubar." },
  { day: 5, week: 1, title: "Dia corrido", text: "Trabalho, trânsito, cansaço. Mesmo assim você achou quinze minutos. É assim que os fortes fazem.", next: "Amanhã a próxima semana destrava." },
  { day: 6, week: 1, title: "Respeito na rua", text: "Alguém em casa reparou: você anda diferente. Mais firme. Ninguém falou nada, mas todo mundo viu.", next: "Amanhã: o confronto com o Sofá." },
  { day: 7, week: 1, title: "Chefão: O Sofá", text: "Sete dias. O Sofá tentou de tudo: almofada, cochilo, preguiça de domingo. Perdeu. Ele agora é só um móvel.", next: "Semana 2 começa amanhã. A Preguiça está de olho." },

  // Semana 2 · Base · chefão: A Preguiça
  { day: 8, week: 2, title: "Território novo", text: "Saiu da parede, saiu da cadeira. O chão agora é seu campo de batalha. A Preguiça mandou um recado: ela é mais esperta que o Sofá.", next: "Amanhã ela ataca pela manhã." },
  { day: 9, week: 2, title: "O despertador", text: "Cinco minutinhos a mais, ela sussurrou. Você levantou mesmo assim. Primeiro round é seu.", next: "Amanhã: o Parque da Cidade." },
  { day: 10, week: 2, title: "Parque da Cidade", text: "Gente correndo, gente pedalando, gente igual a você: que decidiu. Você não está sozinho nessa.", next: "Amanhã a Preguiça muda de tática." },
  { day: 11, week: 2, title: "Desculpa perfeita", text: "Chuva, cansaço, compromisso. A Preguiça trouxe a desculpa perfeita. Você treinou do mesmo jeito.", next: "Amanhã você descobre um novo músculo." },
  { day: 12, week: 2, title: "Músculo novo", text: "Doeu num lugar que você nem sabia que existia. Bom sinal. O corpo está construindo a base.", next: "Amanhã: o pôr do sol no Lago." },
  { day: 13, week: 2, title: "Pôr do sol no Paranoá", text: "O céu de Brasília ficou laranja sobre o Lago. Você parou um minuto e percebeu: está gostando disso.", next: "Amanhã: o duelo com a Preguiça." },
  { day: 14, week: 2, title: "Chefão: A Preguiça", text: "Ela tentou te convencer que amanhã era melhor. Não era. Quatorze dias. A Preguiça caiu e não levanta mais.", next: "Semana 3: a Gravidade vai testar sua força." },

  // Semana 3 · Força · chefão: A Gravidade
  { day: 15, week: 3, title: "Contra a Gravidade", text: "Flexão no chão, prancha completa. A Gravidade puxa, você empurra. Agora a briga é de verdade.", next: "Amanhã a prancha parece mais longa." },
  { day: 16, week: 3, title: "Quarenta segundos", text: "Quarenta segundos nunca foram tão longos. Mas o relógio chegou no zero e você ainda estava lá.", next: "Amanhã: a Ponte JK." },
  { day: 17, week: 3, title: "Ponte JK", text: "Os arcos da ponte cruzam o Lago como você cruza cada série: um de cada vez, sem parar no meio.", next: "Amanhã: alguém pede a sua dica." },
  { day: 18, week: 3, title: "Inspiração", text: "Alguém perguntou o que você anda fazendo. Você respondeu: quinze minutos, todo dia. Simples assim.", next: "Amanhã: o dia mais difícil da semana." },
  { day: 19, week: 3, title: "O dia difícil", text: "Hoje não foi bonito. Foi feito. E feito é melhor que perfeito.", next: "Amanhã você vê o progresso no espelho." },
  { day: 20, week: 3, title: "O espelho", text: "A foto de antes parece de outra pessoa. A de depois ainda não chegou, mas já dá para imaginar.", next: "Amanhã: o duelo com a Gravidade." },
  { day: 21, week: 3, title: "Chefão: A Gravidade", text: "Vinte e um dias. A Gravidade continua lá, mas agora ela respeita você. Mais forte, mais firme, mais você.", next: "Semana final. O último chefão é você mesmo." },

  // Semana 4 · Chefão · chefão: O Velho Eu
  { day: 22, week: 4, title: "O último chefão", text: "Não é sofá, não é preguiça, não é gravidade. O último inimigo é a voz antiga que dizia que você não conseguia.", next: "Amanhã ele lembra de tudo que você já desistiu." },
  { day: 23, week: 4, title: "Memórias", text: "Ele trouxe as dietas abandonadas, as academias pagas e vazias. Você respondeu com vinte e três dias seguidos.", next: "Amanhã: a Torre de TV." },
  { day: 24, week: 4, title: "Torre de TV", text: "Lá de cima a cidade inteira aparece. Daqui a pouco, a cidade inteira vai notar a sua mudança também.", next: "Amanhã o Velho Eu joga sujo." },
  { day: 25, week: 4, title: "Golpe baixo", text: "Só hoje não, ele disse. Você conhece esse truque. Treinou, e ele ficou menor.", next: "Amanhã você treina pela família." },
  { day: 26, week: 4, title: "Por quem você treina", text: "Não é só sobre o espelho. É sobre estar inteiro para quem você ama, hoje e daqui a vinte anos.", next: "Amanhã: a véspera da final." },
  { day: 27, week: 4, title: "Véspera", text: "Amanhã é o dia vinte e oito. A cidade dorme. Você dorme tranquilo: o trabalho já está feito.", next: "Amanhã: a final. Tire a foto do depois." },
  { day: 28, week: 4, title: "Final: O Velho Eu", text: "Vinte e oito dias. O Velho Eu ficou para trás, na foto de antes. Missão cumprida. Temporada um, completa.", next: "A temporada dois começa quando você quiser." },
];

/** Served privately: the scenes show the real family. */
export const weekArt = (week: Chapter["week"]) => `/api/personal/story-art/${week}`;

export const WEEK_NAMES: Record<Chapter["week"], string> = { 1: "Despertar", 2: "Base", 3: "Força", 4: "Chefão" };

/** The chapter for the Nth finished workout (1-based); after day 28 the finale repeats. */
export function chapterFor(sessionNumber: number): Chapter {
  const n = Math.min(CHAPTERS.length, Math.max(1, Math.floor(sessionNumber)));
  return CHAPTERS[n - 1];
}

export const storyClipId = (day: number) => `story-${String(day).padStart(2, "0")}`;
export const storyNarration = (c: Chapter) => `${c.title}. ${c.text} ${c.next}`;
