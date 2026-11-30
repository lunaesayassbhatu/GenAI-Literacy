// ─── ARGONIA · THE ARGUMENT ───────────────────────────────────────────────────
// A short story scene that comes right after "The Road Home" and before Level 1. It tells how the king came to rely on the
// codex: he starts using it, its notes go out to the city and people grow isolated, the queen confronts him, he gets
// angry and storms off, and then he vanishes. Pictures with speech bubbles and captions that pop up on top, one click at a time.
// Nothing here calls an AI, and the words can be edited here without touching any game code.
//
// Where the words come from: the queen's account in the team's Argonia document (Level 1) and the captions and bubbles in the
// story video. Lines marked DRAFT were written for this scene and need the team's review.

import argoniaPicture from "../assets/argonia-opening.webp";
import { STUDY_BG } from "./argoniaStudyScene";
import queenCalm from "../assets/argonia-cast/queen.webp";
import queenSad from "../assets/argonia-cast/queen-sad.webp";
import kingNeutral from "../assets/argonia-cast/king-neutral.webp";
import kingAngry from "../assets/argonia-cast/king.webp";
import kingSad from "../assets/argonia-cast/king-sad.webp";

/** Which picture a beat is told over. */
export type SceneId = "palace" | "study" | "city";
export type KingPose = "neutral" | "desk" | "angry" | "sad" | "leaving" | "gone";
export type QueenPose = "calm" | "sad" | "gone";
export type Speaker = "queen" | "king" | "codex";

export interface Beat {
  scene?: SceneId;
  /** A narration box across the bottom of the picture. */
  caption?: string;
  /** A speech bubble over the speaker. */
  say?: {
    who: Speaker;
    text: string;
    /** Where the bubble's tail points, as a CSS left offset, when the speaker isn't in their usual place. */
    tailLeft?: string;
    /** Put the bubble right above the king as he sits at his desk, instead of in the top corner. */
    near?: "deskKing";
  };
  /** In the study only. "desk" is the king standing behind his desk, using the codex. */
  king: KingPose;
  queen: QueenPose;
  /** How dark the room is, from 0 to 1. */
  dim?: number;
  /** A red anger mark by the king, a red tint and a short shake. */
  anger?: boolean;
  /** Glowing notes from the codex fly out over the city. */
  notes?: boolean;
}

export const KING_ART: Record<Exclude<KingPose, "gone">, string> = {
  neutral: kingNeutral,
  desk: kingNeutral,
  angry: kingAngry,
  sad: kingSad,
  leaving: kingAngry,
};
export const QUEEN_ART: Record<Exclude<QueenPose, "gone">, string> = { calm: queenCalm, sad: queenSad };

export const SCENES: Record<SceneId, { image: string; alt: string }> = {
  palace: { image: argoniaPicture, alt: "The palace on its hill above the town, with a winding road down to the houses" },
  city: { image: argoniaPicture, alt: "The town below the palace: houses, a market stall, a stone bridge and townspeople" },
  study: { image: STUDY_BG, alt: "The king's study: a large desk, a maroon chair and tall windows" },
};

export const ARGUMENT = {
  id: "argument",
  title: "The Argument",
  module: "GenAI Literacy",
  moduleNumber: 0,
  teaser: "Watch how the king came to rely on the codex, and what happened the week before he vanished.",

  beats: [
    // ── the king starts using the codex ──
    { scene: "palace", caption: "A palace watches over a town of mills, boats and farms.", king: "gone", queen: "gone" },
    { scene: "study", caption: "About a year ago, the king began using the original codex.", king: "desk", queen: "gone" },
    { scene: "study", say: { who: "king", text: "Should we lower the grain tax this year?", tailLeft: "89%", near: "deskKing" }, king: "desk", queen: "gone" },
    { scene: "study", say: { who: "codex", text: "Yes. Lower taxes will make everyone happy and fill the treasury at the same time." }, king: "desk", queen: "gone" },
    { scene: "study", caption: "At first, it seemed like the perfect tool.", king: "desk", queen: "gone" },
    // ── the notes go out to the city ──
    { scene: "city", caption: "More codexes were made, and people began receiving its messages.", king: "gone", queen: "gone", notes: true },
    { scene: "city", caption: "And everyone seemed to become a bit isolated.", king: "gone", queen: "gone", notes: true },
    // ── the queen confronts him ──
    // DRAFT
    { scene: "study", caption: "Last week, the queen went to the king to talk to him about the codex.", king: "neutral", queen: "calm" },
    { scene: "study", say: { who: "queen", text: "The codex is not perfect. Perhaps you are relying on it too much, and spending too much time on it." }, king: "neutral", queen: "calm" },
    { scene: "study", say: { who: "king", text: "But the codex is useful! It helps me with every decision." }, king: "neutral", queen: "calm" },
    { scene: "study", say: { who: "queen", text: "Your latest decrees do not fit our needs." }, king: "neutral", queen: "calm" },
    // From the story document: the king is level-headed, and it is very rare that he loses control of his emotions.
    { scene: "study", caption: "The king was known for being level-headed. It was very rare for him to lose his temper.", king: "neutral", queen: "calm" },
    // DRAFT: the document only says he "became increasingly angry".
    { scene: "study", say: { who: "king", text: "Enough! I will hear no more of this." }, king: "angry", queen: "calm", anger: true },
    { scene: "study", caption: "He stormed away and locked himself in his study.", king: "leaving", queen: "calm" },
    // ── he vanishes ──
    { scene: "study", say: { who: "queen", text: "That was the last I, or anyone, saw of him." }, king: "gone", queen: "sad", dim: 0.25 },
    { scene: "study", say: { who: "queen", text: "That night, when I went to call him for dinner and to hopefully reconcile, his study was empty." }, king: "gone", queen: "sad", dim: 0.5 },
    { scene: "study", caption: "Every able-bodied person was tasked with looking for him. But he was nowhere to be found.", king: "gone", queen: "gone", dim: 0.65 },
    // ── the queen asks for help, and gives the player a codex of their own with a warning (story document: "The Mystery") ──
    { scene: "study", say: { who: "queen", text: "{player}, we need your help, he trusts you. My family and I cannot leave the palace without putting the state of the kingdom at risk. We are needed here. You are the only other person we can trust to find him." }, king: "gone", queen: "calm" },
    // DRAFT: the story document says she gives the player a codex of their own and cautions them against relying on it completely.
    { scene: "study", caption: "The queen gives you a codex of your own to take with you.", king: "gone", queen: "calm" },
    { scene: "study", say: { who: "queen", text: "Use it, but do not rely on it completely. It does not always give a clear or accurate answer." }, king: "gone", queen: "calm" },
  ] as Beat[],

  end: {
    title: "The king has vanished",
    text: "That is how the king came to lock himself away, and then disappear. The queen needs someone she can trust to find him. Now it is your turn to search his study.",
  },
};
