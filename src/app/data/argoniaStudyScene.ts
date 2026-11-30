// Generated from the designer's King's Study file (8 object layers plus the codex cards).
// Positions are percentages of her 3840x2160 canvas, so the scene keeps her layout at any size.

import bg from "../assets/argonia-study/study-bg.webp";
import globe from "../assets/argonia-study/globe.webp";
import ink from "../assets/argonia-study/ink.webp";
import books from "../assets/argonia-study/books.webp";
import openbook from "../assets/argonia-study/openbook.webp";
import cards from "../assets/argonia-study/cards.webp";
import codex from "../assets/argonia-study/codex.webp";
import letters from "../assets/argonia-study/letters.webp";
import candle from "../assets/argonia-study/candle.webp";
import sealed from "../assets/argonia-study/sealed.webp";

export const STUDY_BG = bg;

export interface SceneObject { id: string; src: string; alt: string; left: number; top: number; width: number }

/** Painted bottom to top, in the designer's order. */
export const STUDY_OBJECTS: SceneObject[] = [
  { id: "globe", src: globe, alt: "A globe on a wooden stand", left: 19.01, top: 37.27, width: 4.84 },
  { id: "ink", src: ink, alt: "An inkwell with a feather quill", left: 39.53, top: 54.40, width: 4.71 },
  { id: "books", src: books, alt: "A stack of three old books", left: 23.96, top: 53.29, width: 10.62 },
  { id: "openbook", src: openbook, alt: "An open book with herb drawings", left: 27.71, top: 60.93, width: 13.70 },
  { id: "cards", src: cards, alt: "Slips of paper with the king's questions and the codex's answers", left: 44.84, top: 63.70, width: 11.74 },
  { id: "codex", src: codex, alt: "The codex, a brass and wood machine with a glowing crystal", left: 56.07, top: 43.89, width: 15.47 },
  { id: "letters", src: letters, alt: "A stack of sealed letters", left: 59.32, top: 57.04, width: 17.92 },
  { id: "candle", src: candle, alt: "A lit candle in a brass holder", left: 73.93, top: 47.04, width: 3.39 },
  { id: "sealed", src: sealed, alt: "A sheet of parchment with a red wax seal", left: 18.41, top: 59.63, width: 6.80 },
];
