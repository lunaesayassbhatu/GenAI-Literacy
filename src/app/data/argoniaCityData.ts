// ─── ARGONIA: EXPLORE THE CITY ───────────────────────────────────────────────
// A point-and-click view of the whole city. Every hotspot is a place, person or object the learner can click.
// Each one shows a short story moment, the idea behind it (tied to a module), and usually one quick question.
//
// All text lives here. The picture itself is drawn in components/games/ArgoniaCityScene.tsx; hotspot positions
// are percentages of the picture, so they keep working if CITY_BACKGROUND_IMAGE is set to a painted or
// AI-generated image of the city (use the same positions, or adjust x/y below to match the new picture).

/** The picture of the city. Set to null to use the drawn scene instead. */
import welcomePicture from "../assets/argonia-opening.webp";
import queenPortrait from "../assets/queen-portrait.jpg";
import tourVideo from "../assets/argonia-tour.mp4";
import tourVideoMeditation from "../assets/argonia-tour-meditation.mp4";
import tourPoster from "../assets/argonia-tour-poster.jpg";

/** The first screen of Explore the City: a view of the kingdom with a short welcome, before the player starts exploring. */
export const CITY_WELCOME = {
  image: welcomePicture,
  alt: "Argonia: a castle on a hill above a village, with a winding road up to its gate, a market, a stone bridge over a river, a windmill and a water wheel, and a farmer in a wheat field",
  title: "Welcome to Argonia",
  text: "Argonia is a faraway kingdom, ruled by a beloved king and queen. The people of the kingdom believe that if they work hard and are good, they will live happy and fulfilling lives.",
  button: "Start exploring the city",
};

/** The picture the city is explored on: the watercolour view of Argonia, the same picture as the welcome slide. It is 16:9. */
export const CITY_BACKGROUND_IMAGE: string | null = welcomePicture;

/** The game has no video: the picture is a still image. (To bring the looping video back, import "../assets/argonia-city.mp4" and set it here.) */
export const CITY_BACKGROUND_VIDEO: string | null = null;

/** Small animated extras drawn over the still picture (birds, smoke, people on the road). Off: the picture stays a calm still. */
export const CITY_ANIMATED_OVERLAY = false;

/** The guided tour video is kept in the project but is not shown in the game. */
export const SHOW_CITY_TOUR = false;

/**
 * The guided tour: about 78 seconds, with music and a quiet murmur of people, climbing the city one place at a time and ending with the queen.
 * It comes in two music versions (the picture is the same); the learner picks one. `chapters` are the places in the tour
 * (seconds from the start), so a learner can jump straight to one.
 */
export type TourVersionId = "bach" | "meditation";
export interface TourVersion { id: TourVersionId; label: string; detail: string; video: string; credit: string }

export const CITY_TOUR: { poster: string; versions: TourVersion[]; chapters: Array<{ label: string; at: number }> } = {
  poster: tourPoster,
  versions: [
    {
      id: "bach",
      label: "Bach",
      detail: "solo violin",
      video: tourVideo,
      credit: "Music: J. S. Bach, Violin Sonata No. 1 in G minor, BWV 1001, I. Adagio (CC0, public domain dedication).",
    },
    {
      id: "meditation",
      label: "Méditation",
      detail: "violin and piano",
      video: tourVideoMeditation,
      credit: "Music: “Meditation from Thaïs” by Jules Massenet, performed by Bomsori Kim and Pallavi Mahidhara. Recording by Premiere Performances of Hong Kong, licensed CC BY 3.0 (creativecommons.org/licenses/by/3.0/). Excerpt, with fades and a level change.",
    },
  ],
  chapters: [
    { label: "The whole city", at: 0 },
    { label: "The Eastgate", at: 7 },
    { label: "The lake and windmill", at: 14 },
    { label: "The workshop", at: 21 },
    { label: "The market", at: 28 },
    { label: "The notice board", at: 35 },
    { label: "The road", at: 42 },
    { label: "The clock tower", at: 49 },
    { label: "The dovecote", at: 56 },
    { label: "The castle", at: 63 },
    { label: "The queen", at: 70 },
  ],
};

/** Hotspot positions (percent of the picture) for CITY_BACKGROUND_IMAGE. The x/y on each spot below are for the drawn scene. */
export const IMAGE_SPOT_POSITIONS: Record<string, { x: number; y: number }> = {
  "palace": { x: 67.6, y: 14 }, // the castle keep, high on the hill
  "pigeon-loft": { x: 50.5, y: 58 }, // the tower among the village roofs
  "eastgate": { x: 70.6, y: 27 }, // the castle gate at the top of the winding road
  "north-rider": { x: 13.8, y: 85 }, // the traveller in the brown hooded cloak
  "rumor-board": { x: 11.4, y: 37 }, // the banner post by the road
  "workshop": { x: 84.3, y: 75.5 }, // the water wheel at the mill
  "university": { x: 40.7, y: 85 }, // the scholar reading on the wall
  "market": { x: 7.8, y: 64 }, // the striped market stall
  "scribes-hall": { x: 28, y: 63 }, // the big stone house in the village
  "lake": { x: 60, y: 90 }, // the river under the bridge
};

export interface CityQuestionOption { text: string; good: boolean; feedback: string }
export interface CityQuestion { prompt: string; options: CityQuestionOption[] }

export interface CitySpot {
  id: string;
  name: string;
  emoji: string;
  /** Position on the picture, as a percentage of its width and height. */
  x: number;
  y: number;
  /** Which module this connects to (0 = story clue only). */
  moduleNumber: number;
  module: string;
  /** The story moment. */
  story: string;
  /** The idea to take away. */
  idea: string;
  question?: CityQuestion;
  /** A clue for the mystery, if this spot holds one. */
  clue?: string;
  /** A painted portrait of the person at this spot, shown beside the story. */
  portrait?: { src: string; alt: string };
}

export const XP_LOOK = 5;
export const XP_CORRECT = 10;

export const CITY_SPOTS: CitySpot[] = [
  {
    id: "palace",
    name: "The Royal Palace",
    emoji: "🏰",
    x: 50,
    y: 17.5,
    moduleNumber: 1,
    module: "What is GenAI?",
    portrait: { src: queenPortrait, alt: "The queen of Argonia in a burgundy velvet gown and jewelled crown" },
    story:
      "High above the clouds, the palace doors are closing to the people. Somewhere inside, the queen waits for you. The king's codex vanished along with him, but yours is in your bag, ready to write.",
    idea:
      "Your codex writes a fresh answer from patterns every time. It doesn't look anything up, and it doesn't know where anyone is.",
    question: {
      prompt: "A servant whispers, “Just ask the codex where the king is. It knows everything.” Is that right?",
      options: [
        { text: "Yes. It searches the whole kingdom.", good: false, feedback: "It doesn't search anywhere. It writes a new answer from patterns, so it could invent a place that sounds right." },
        { text: "No. It can't know where he is, and it might invent an answer.", good: true, feedback: "Exactly. Use it to draft questions or ideas, then go and find the real facts yourself." },
        { text: "Only if you ask politely.", good: false, feedback: "Politeness doesn't change what it can do. It still has no way of seeing the king." },
      ],
    },
  },
  {
    id: "pigeon-loft",
    name: "The Pigeon Loft",
    emoji: "🕊️",
    x: 41.5,
    y: 33,
    moduleNumber: 0,
    module: "A clue",
    story:
      "The king's letters came here by pigeon. The keeper spreads the last few on a table: each shorter than the one before, until the final one is barely a line. “He stopped asking for advice,” she says quietly.",
    idea: "Noticing a pattern in real evidence is your job. A codex can help you draft questions, but you are the investigator.",
    clue: "The king's letters grew shorter and shorter, and he stopped asking his advisors for help.",
  },
  {
    id: "eastgate",
    name: "The Eastgate",
    emoji: "🚪",
    x: 63,
    y: 34.5,
    moduleNumber: 2,
    module: "Trust in GenAI",
    story:
      "Ysolde, the gatekeeper, keeps a daily log of everyone who passes through. “The codex says the king left through here? There's no one called Bram Holloway on my gate. Read the log yourself.”",
    idea:
      "When a claim matters, check it against an independent record: a log, a source, or someone who was really there.",
    question: {
      prompt: "The codex says the king left through the Eastgate. The gate log says he didn't. What do you do?",
      options: [
        { text: "Trust the codex. It sounded sure.", good: false, feedback: "Sounding sure isn't evidence, and the codex has no way of having seen anything." },
        { text: "Trust the log. It's an independent record you can read and check.", good: true, feedback: "Yes. A record made by someone who was there beats a confident answer from a tool that wasn't." },
        { text: "Ask the codex again until it agrees with you.", good: false, feedback: "Repeating a question until you hear what you want only collects agreement, not evidence." },
      ],
    },
  },
  {
    id: "north-rider",
    name: "The Hooded Rider",
    emoji: "🐎",
    x: 70,
    y: 42.5,
    moduleNumber: 0,
    module: "A clue",
    story:
      "On the north road a lone rider in a hooded cloak slips away at dusk. A shepherd saw him go. “He never once looked back,” she says.",
    idea: "One small, real observation can be worth more than a long, confident answer from a machine.",
    clue: "A hooded rider left Argonia by the north road at dusk.",
  },
  {
    id: "rumor-board",
    name: "The Rumor Board",
    emoji: "📌",
    x: 50.4,
    y: 49.5,
    moduleNumber: 2,
    module: "Trust in GenAI",
    story:
      "Notices cover the board: “The king fled with the treasury!” “He vanished in a storm!” “He's hiding in the clouds!” Every one is written in bold, confident ink, and not one is signed.",
    idea: "Confident wording isn't evidence. The same is true of an AI answer that sounds polished and certain.",
    question: {
      prompt: "What does a confident, well-written notice tell you about whether it's true?",
      options: [
        { text: "Nothing. Confidence isn't evidence.", good: true, feedback: "Right. Look for who said it and how you could check it." },
        { text: "That it's probably true.", good: false, feedback: "Plenty of false things are written confidently. That's why you check." },
        { text: "That someone fact-checked it.", good: false, feedback: "Nothing on this board shows any checking, and an AI answer won't either unless you do it." },
      ],
    },
  },
  {
    id: "workshop",
    name: "The Codex Workshop",
    emoji: "⚙️",
    x: 33.7,
    y: 49.5,
    moduleNumber: 3,
    module: "How does GenAI ‘learn’?",
    story:
      "Sparks, gears and the smell of hot metal. The engineer wipes her hands. “We fed it books, letters and tavern songs. Don't ask me exactly how it picks its words. Nobody can say for sure.”",
    idea: "A GenAI tool reflects what it was trained on, and even its makers can't always explain why it wrote something.",
    question: {
      prompt: "Nobody can fully explain why the codex wrote a particular answer. How should you treat what it gives you?",
      options: [
        { text: "As a final ruling. It has read a lot.", good: false, feedback: "Reading a lot doesn't make it reliable, and you can't see how it decided." },
        { text: "As a first draft to check against sources you can see.", good: true, feedback: "Yes. Use it to move quickly, then verify what matters." },
        { text: "As useless. Never use it.", good: false, feedback: "That wastes a useful tool. The skill is using it carefully." },
      ],
    },
  },
  {
    id: "university",
    name: "The University Hall",
    emoji: "🎓",
    x: 68.3,
    y: 47,
    moduleNumber: 4,
    module: "GenAI Literacy",
    story:
      "Students argue under the clock tower. The professor smiles. “Do you need to be an engineer to use the codex well? Not at all. You need to ask good questions and keep your own judgment.”",
    idea: "AI literacy isn't about being technical. It's about knowing what it can and can't do, and staying in charge of your own decisions.",
    question: {
      prompt: "What matters most for using the codex well?",
      options: [
        { text: "Knowing how to build one.", good: false, feedback: "You don't need to build it. Understanding its limits matters more." },
        { text: "Asking clear questions and checking the answers.", good: true, feedback: "Yes. Good questions and your own judgment make the difference." },
        { text: "Using it for everything.", good: false, feedback: "Using it for everything means skipping the thinking that only you can do." },
      ],
    },
  },
  {
    id: "market",
    name: "The Market Below",
    emoji: "🧺",
    x: 25.8,
    y: 66,
    moduleNumber: 5,
    module: "GenAI and Bias",
    story:
      "Stalls of cloth, bread and tools line the lower mountain. The traders say the codex gets their prices and customs wrong, or leaves them out. “It talks like the people on the hill,” says a baker.",
    idea: "AI can reflect the gaps and slants in the material it learned from, so some people and places end up under-represented.",
    question: {
      prompt: "Why might the codex describe the market so poorly?",
      options: [
        { text: "Most of what it learned from was written by and about people higher up the mountain.", good: true, feedback: "Right. Uneven training material produces uneven answers, without anyone intending it." },
        { text: "Markets are too complicated for it.", good: false, feedback: "It's not about difficulty. It's about what it was given to learn from." },
        { text: "The baker is making it up.", good: false, feedback: "The baker's experience is real. The gap is in what the codex learned from." },
      ],
    },
  },
  {
    id: "scribes-hall",
    name: "The Scribes' Hall",
    emoji: "📜",
    x: 76.7,
    y: 65.3,
    moduleNumber: 6,
    module: "Getting AI to Do What You Want",
    story:
      "A scribe shows you two slips of paper. The first says “Write something.” and brings back a vague paragraph. The second asks for a friendly three-sentence welcome for visiting scholars that mentions the library hours, and brings back something you can actually use.",
    idea: "Vague input leads to vague output. Be specific, then improve the result by trying again with small changes.",
    question: {
      prompt: "Which slip would give the better result?",
      options: [
        { text: "“Write something.”", good: false, feedback: "Too open. The codex has to guess everything: topic, length, tone and audience." },
        { text: "“Write a friendly 3-sentence welcome for visiting scholars that mentions the library hours.”", good: true, feedback: "Yes. It says who it's for, how long it is, the tone and what to include." },
        { text: "“Welcome.”", good: false, feedback: "One word gives it almost nothing to work with." },
      ],
    },
  },
  {
    id: "lake",
    name: "The Great Lake",
    emoji: "💧",
    x: 36.7,
    y: 93,
    moduleNumber: 7,
    module: "GenAI and the Environment",
    story:
      "The lake powers every codex in the kingdom, and the shoreline has crept back. The water is lower than anyone remembers. Every answer the machines print takes power and water to produce.",
    idea: "GenAI has real energy and resource costs behind every answer, so it's worth using with intention.",
    question: {
      prompt: "Which habit uses the codex most thoughtfully?",
      options: [
        { text: "Ask the same thing thirty times to compare the wording.", good: false, feedback: "That multiplies the cost for very little gain. Refine one good question instead." },
        { text: "Think first, ask one clear question, and use it when it truly helps.", good: true, feedback: "Yes. Being intentional saves effort, energy and water." },
        { text: "Ask for fifty pictures just for fun.", good: false, feedback: "Every picture has a cost behind it. Make the ones you need." },
      ],
    },
  },
];

// ── Progress (saved in the browser) ────────────────────────────────────────────
const CITY_KEY = "argonia_city_v1";

export interface CityProgress { found: string[]; answered: string[] }

export function loadCityProgress(): CityProgress {
  try {
    const raw = localStorage.getItem(CITY_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return {
      found: Array.isArray(parsed?.found) ? parsed.found : [],
      answered: Array.isArray(parsed?.answered) ? parsed.answered : [],
    };
  } catch {
    return { found: [], answered: [] };
  }
}

export function saveCityProgress(p: CityProgress): void {
  try { localStorage.setItem(CITY_KEY, JSON.stringify(p)); } catch { /* ignore */ }
}
