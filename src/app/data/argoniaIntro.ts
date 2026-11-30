// ─── ARGONIA · THE STORY INTRO ────────────────────────────────────────────────
// A short animated opening (about 50 seconds) that plays before Level 1. It is built only from pictures the team
// already has: the Argonia painting (panned and zoomed), the King's Study background, the queen's portrait and the
// character art. No AI is called and nothing new is generated while it plays.
//
// The queen's lines are word for word from the team's Argonia document (Level 1). Everything marked DRAFT below
// (the welcome line, the card text and the cast labels) was written for this intro and needs the team's review.

import worldPicture from "../assets/argonia-world.jpg";
import queenPortrait from "../assets/queen-portrait.jpg";
import engineerArt from "../assets/argonia-cast/engineer.webp";
import professorArt from "../assets/argonia-cast/professor.webp";
import kingArt from "../assets/argonia-cast/king.webp";
import { STUDY_BG } from "./argoniaStudyScene";

export interface IntroBubble {
  who: string;
  /** “{player}” becomes the player's name. */
  text: string;
  portrait?: string;
}

export interface CastMember { name: string; note: string; image: string; alt: string }

export type IntroScene =
  | {
      kind: "photo";
      image: string;
      alt: string;
      /** Where the slow zoom is centred, and the zoom at the start and end. */
      origin: string;
      zoom: [number, number];
      /** Which part of the picture shows in the wide frame. */
      position: string;
      ms: number;
      bubble?: IntroBubble;
      /** A short title across the bottom of the picture. */
      caption?: { title: string; sub?: string };
    }
  | { kind: "card"; lines: string[]; ms: number; final?: boolean }
  | { kind: "cast"; ms: number; backdrop: string; members: CastMember[] };

const QUEEN = (text: string): IntroBubble => ({ who: "The Queen", text, portrait: queenPortrait });

export const INTRO_SCENES: IntroScene[] = [
  {
    kind: "photo",
    image: worldPicture,
    alt: "Argonia at sunset: a palace above a river town, a lake and a castle gate",
    origin: "50% 45%",
    zoom: [1, 1.14],
    position: "50% 38%",
    ms: 6500,
    // DRAFT
    caption: { title: "Welcome to Argonia", sub: "A kingdom of towers, markets and old stories." },
  },
  {
    kind: "photo",
    image: worldPicture,
    alt: "The palace, with the queen standing on its balcony",
    origin: "18% 10%",
    zoom: [1.5, 1.68],
    position: "50% 20%",
    ms: 7500,
    bubble: QUEEN("About a year ago, the king began using the original codex. At first, it seemed like the perfect tool, capable of many helpful properties."),
  },
  {
    kind: "photo",
    image: worldPicture,
    alt: "The market square below the castle gate",
    origin: "78% 94%",
    zoom: [1.5, 1.7],
    position: "50% 100%",
    ms: 7500,
    bubble: QUEEN("However, once more codexes were created and given to people in the castle, myself included, everyone seemed to become a bit isolated."),
  },
  {
    kind: "photo",
    image: worldPicture,
    alt: "The castle gate with its guards",
    origin: "86% 62%",
    zoom: [1.6, 1.8],
    position: "50% 60%",
    ms: 7500,
    bubble: QUEEN("He stormed away and locked himself in this study. That was the last I, or anyone, saw of him."),
  },
  // DRAFT: built from the queen's last line, “You are the only other person we can trust to find him.”
  { kind: "card", lines: ["The king has vanished", "Only you can find him"], ms: 4500 },
  {
    kind: "photo",
    image: STUDY_BG,
    alt: "The king's study: a large desk, a maroon chair and tall windows",
    origin: "50% 55%",
    zoom: [1, 1.08],
    position: "50% 50%",
    ms: 7000,
    bubble: QUEEN("{player}, we need your help, he trusts you."),
  },
  // DRAFT: the one-line labels are written for this intro.
  {
    kind: "cast",
    ms: 7000,
    backdrop: worldPicture,
    members: [
      { name: "The Engineer", note: "who built the codex", image: engineerArt, alt: "The engineer, with goggles on her head" },
      { name: "The Professor", note: "who teaches it what it knows", image: professorArt, alt: "The professor, holding an open book" },
      { name: "The King", note: "missing", image: kingArt, alt: "The king in his crown and red robes, looking sad" },
    ],
  },
  { kind: "card", lines: ["Begin your investigation"], ms: 0, final: true },
];
