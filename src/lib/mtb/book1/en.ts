import type { ChapterText } from "../types";

// English text of Book 1, from André's manuscript (EPUB), lightly trimmed to fit scroll scenes.
export const EN: Record<string, ChapterText> = {
  opening: {
    label: "",
    title: "Red Dirt & Big Skies",
    scenes: {
      title: {
        heading: "Red Dirt & Big Skies",
        body: ["Mountain Biking in Brasília: A Rider's Guide to Brazil's Hidden Trail Capital", "By André Raw"],
      },
      dedication: {
        heading: "Dedication",
        body: [
          "To every rider who's ever crested a hill in the cerrado and felt the warm wind hit their face. To the Rebas do Cerrado crew who maintain trails with machetes and love. To the capybaras who judge us silently from the shores of Lago Paranoá. And to Brasília, the city that nobody expects to fall in love with, but everyone does.",
          "This one's for you, pedal heads.",
        ],
      },
      "note-1": {
        heading: "A Note from the Author",
        body: [
          "I never planned to write a book about mountain biking.",
          "I planned to ride. That was the whole idea when I came back to Brazil after sixteen years in the United States: I left at fourteen to study, went through high school there, and later lived there again from 2000 to 2010. I came home to Brasília, moved to Grande Colorado on the edge of the Fercal region, and bought a bike. A simple plan.",
          "But the cerrado had other ideas.",
        ],
      },
      "note-2": {
        body: [
          "From my first ride on the red dirt of Tonéis, I was hooked. Not just on the riding, on the *everything*. The sky here does things I've never seen anywhere else on Earth. The trails twist through landscapes that look like another planet. The community rides with a warmth and *alegria* (joy) that makes you forget you just climbed 800 meters of elevation.",
          "Within a year, I'd ridden hundreds of kilometers of trails I didn't even know existed when I moved here. I'd discovered waterfalls hidden in limestone canyons, raced through the FLONA (Floresta Nacional de Brasília) at dawn, and shared *café com pão de queijo* (coffee with cheese bread) at trailheads with riders who became lifelong friends.",
        ],
        quote: "Why doesn't anyone know about this?",
      },
      "note-3": {
        body: [
          "Brasília has over 400 kilometers of mapped mountain biking trails. It has the largest signposted MTB trail system in a conservation unit in all of Brazil. It has a 136-kilometer circuit, the largest MTB circuit in the country. It has trails for absolute beginners and trails that would make World Cup riders sweat.",
          "Yet when you search for \"mountain biking in Brazil,\" you get… Florianópolis. Maybe São Paulo. Nobody talks about Brasília.",
          "This book changes that.",
        ],
      },
      "note-4": {
        body: [
          "Whether you're an international traveler looking for your next adventure, an expat who just landed in the Planalto Central, a Brazilian rider from another state, or a complete beginner who's never thrown a leg over a mountain bike, this book is for you.",
          "I'll take you trail by trail, season by season, from gear selection to race day. I'll share the mistakes I made so you don't have to.",
          "*Bora pedalar!* (Let's ride!)",
          "André Raw · Grande Colorado, Brasília DF · 2026",
        ],
      },
    },
  },
  ch1: {
    label: "Chapter 1",
    title: "Why Brasília Is an MTB Paradise",
    scenes: {
      climb: {
        heading: "Why Brasília Is an MTB Paradise",
        body: [
          "There's a moment on every ride that makes everything worth it.",
          "For me, it happens about forty minutes into the climb out of Fercal, when the trail crests a limestone ridge and the entire Planalto Central opens up below you. The cerrado stretches in every direction, a rolling sea of twisted trees, golden grasses, and red earth that seems to pulse with heat. Above it all, that sky. That impossible, enormous, blazing Brasília sky.",
          "You're standing over your bike, chest heaving, sweat dripping off your chin onto the red dirt, and you think: *How does nobody know about this place?*",
          "That question is why this book exists.",
        ],
      },
      secret: {
        heading: "The Secret Capital",
        body: [
          "Let me tell you what most people think they know about Brasília.",
          "They know it's the capital of Brazil. They know it was built in the 1960s, carved out of nothing in the middle of the *cerrado* (savanna), designed by Oscar Niemeyer and Lúcio Costa to look like an airplane from the air. They know it's full of politicians and bureaucrats.",
          "And that's where their knowledge ends.",
        ],
      },
      unknown: {
        body: [
          "What they don't know, what I didn't know, is that Brasília sits at the center of one of the most extraordinary natural landscapes in South America. The Distrito Federal is 5,802 square kilometers of rolling plateau, limestone valleys, cerrado forest, crystal-clear streams, and dramatic escarpments.",
          "It sits at roughly 1,100 meters of elevation: warm days, cool mornings, low humidity in the dry season, and none of the suffocating heat of the coast.",
          "And someone, actually a lot of someones, has been quietly building a world-class trail network through all of it.",
        ],
      },
      numbers: {
        heading: "The Numbers Don't Lie",
        body: [
          "Trails range from flat, smooth *estradas de terra* (dirt roads) for your first-ever ride to 100-kilometer death marches with nearly 2,000 meters of climbing. Dozens of waterfalls are reachable by bike, and thousands of riders join organized group rides multiple times per week.",
          "When I first discovered these numbers, I thought there must be some mistake. Then I started riding. And I stopped questioning.",
        ],
        stats: [
          { value: 400, suffix: "+ km", label: "of mapped trails: the Caminhos do Planalto Central" },
          { value: 136, suffix: " km", label: "in one connected circuit, the largest in Brazil" },
          { value: 7, label: "signposted routes in FLONA alone" },
          { value: 2000, suffix: " m", label: "of climbing on the longest rides" },
        ],
      },
      "story-1": {
        heading: "My Story",
        body: [
          "I should probably explain how a guy who spent sixteen years in the United States ended up writing a mountain biking guide to Brasília.",
          "I grew up in Guará II. At fourteen I left for the United States to study, and went through high school in Newton, Massachusetts.",
          "Sixteen years all together: high school first, then 2000 to 2010. Massachusetts: beautiful state, terrible winters. Florida: beautiful beaches, terrible flatness. I'd drive two hours to find a proper trail and be done in forty-five minutes.",
          "When I came back in 2010, I found a house in Grande Colorado, a *condomínio* on the edge of the Fercal region, and settled in.",
        ],
      },
      "story-2": {
        body: [
          "Fercal turned out to be the greatest accident of my life.",
          "My first real trail was Tonéis, with my friend Luizinho from Guará, most likely back in 2014. I was hooked before we got back to the car.",
          "My backyard is essentially the gateway to a trail system that stretches for hundreds of kilometers. Within twenty minutes of my front door, I'm on singletrack that feels like British Columbia or Moab. Within forty, a waterfall. Within an hour, deep in the FLONA with nothing but cerrado, birdsong, and tires on packed red earth.",
          "Within months, I was doing 40-kilometer rides with 800+ meters of climbing. Then, in 2015, I lined up for my first race in Unaí, Minas Gerais: a race I had no business entering.",
        ],
        tip: "Moving to Brasília? Live in the north: Sobradinho, Grande Colorado, Fercal or Lago Norte. You can ride from your doorstep to world-class singletrack.",
      },
      terrain: {
        heading: "What Makes Brasília Different: The Terrain",
        body: [
          "The Planalto Central sits on ancient geology: limestone karst, laterite, quartzite outcrops. In a single ride you go from packed red clay to loose rocky descents to sandy creek crossings to smooth singletrack through gallery forest.",
          "Brasília ranges from about 750 to 1,350 meters, so you're always climbing or descending. Flat is rare. Your legs know it.",
        ],
      },
      climate: {
        heading: "The Climate",
        body: [
          "The *seca* (dry season), May to September: sunny skies, 18–28°C, virtually zero rain, and a golden light that makes everything look like a film set. Humidity can drop below 15%, so hydration is not optional. It's survival.",
          "The *chuvas* (rainy season), October to April, turns the cerrado into an explosion of green. The ipês bloom yellow and purple, the waterfalls run at full force, and if you time it right you ride out of a thunderstorm into a sunset that makes you pull over and just stare. The sunset in this chapter? That's the spot near Grande Colorado I ride to.",
        ],
      },
      infrastructure: {
        heading: "The Infrastructure",
        body: [
          "This isn't a random collection of social trails hacked through the bush. Rebas do Cerrado has spent years mapping, signing and maintaining trails. FLONA is professionally signposted with difficulty ratings, distances and QR codes for GPS tracks. The Caminhos do Planalto Central project has mapped three arcs of trail totaling over 400 kilometers.",
          "This is not a frontier discovery mission. It's a mature, mapped trail system that happens to be completely unknown outside of Brazil.",
        ],
      },
      community: {
        heading: "The Community",
        body: [
          "I saved the best for last.",
          "There's a word, *pedalada*, that carries an entire culture of shared experience. On a group ride here you're sharing stories, jokes, *rapadura* at the rest stop, cold guaraná at the trailhead after. You're invited to someone's *churrasco* next weekend and given a WhatsApp invite before you finish your first loop.",
          "My first crew was Bravos, the yellow jerseys. Later came Utopia Bike from RK and Império dos Nobres. Every one of them adopted me the same way. One Bravos day I will never forget: the ride to Ônibus Fantasma. A real hard ride. Real hard.",
          "It doesn't matter if you ride a R$2,000 hardtail or a R$50,000 carbon rocket ship. Show up with a smile and a willingness to suffer a little, and you're family.",
        ],
        tip: "The fastest way in: join a Rebas do Cerrado group ride (pedal.rebas.com.br). Just show up. Someone will adopt you before the first kilometer.",
      },
      who: {
        heading: "Who This Book Is For",
        body: [
          "*The International Traveler*, who wants dirt under the tires, even with a day or two. *The Expat*, who needs something to stay sane. Mountain biking saved me; it'll save you too. *The Visiting Brazilian Rider*, who heard the rumors. They're true. *The Curious Beginner*, who's never ridden. Chapter 3 is written for you.",
        ],
      },
      how: {
        heading: "How to Use This Book",
        body: [
          "Complete beginner? Start at Chapter 3. Just want trail beta? Skip to Part III: every trail has distance, elevation, difficulty and my honest take. Here for the culture? Part IV is where the magic is.",
          "Or read it cover to cover. I promise you'll want to book a flight by the end.",
        ],
      },
      love: {
        heading: "A Love Letter",
        body: [
          "This book is biased. Wildly, unapologetically biased.",
          "I love this city. Its weird spaceship architecture. Its absurd sky. That you can ride from a government ministry to a waterfall in under an hour. The red dirt that permanently stains everything I own. The way the cerrado smells after rain, like earth and honey and something ancient you can't name.",
          "I love the riders here. The weekend warriors who show up before dawn. The women's groups growing the sport faster than anyone. The kids doing wheelies on the bike paths.",
          "This is a love letter to Brasília, written in red dirt and sweat and *saudade*. Let's ride.",
        ],
      },
    },
  },
};
