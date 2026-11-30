// ─── ARGONIA · LEVEL 1 · THE KING'S STUDY ────────────────────────────────────
// An explore-it-yourself game built from the team's Argonia document (Level 1) and the Level 1 flowchart.
// The player stands in one still picture of the king's study and clicks things in any order they like.
// Nothing here calls an AI: every answer the "codex" gives is written ahead of time, so every player sees
// the same thing and the story can be edited here without touching any game code.
//
// The queen's words, the letters and the first-person lines are the team's own wording. The slips of paper, the codex's
// replies, the household record and the answer choices are written to match the document's outline and still need the
// team's review.

import type { Clue } from "./argoniaInvestigations";

export interface CodexOption {
  /** What the player asks or does. */
  text: string;
  good: boolean;
  /** What happens next, and who says it. */
  result: { who: "codex" | "narrator"; text: string };
  /** Why it was or wasn't a good move. */
  why: string;
}

export interface CodexLine { who: "you" | "codex"; text: string }

export interface CodexStep {
  id: string;
  /** A short conversation that is already happening on screen. */
  lines: CodexLine[];
  prompt: string;
  options: CodexOption[];
}

export const STUDY = {
  id: "study",
  title: "The King's Study",
  module: "What is GenAI?",
  moduleNumber: 1,
  teaser: "The king has vanished. Search his study, and learn how to question the codex before it fools you.",
  clue: {
    title: "The codex works… sometimes",
    text: "The king handed the codex his decisions and even his designs, and stopped listening to people. Whoever built it will know where its answers go wrong, starting with its engineer.",
  } as Clue,
  takeaway:
    "A codex is useful, but it isn't all-knowing. Ask it questions it can really answer, check anything that matters against a source you trust, and treat its answers as one voice, not an order. Sounding sure is not the same as being right.",

  /** Shown above the picture when nothing is open yet. */
  start: {
    title: "The king has vanished",
    text: "You have come home to Argonia, and the queen has led you to the king's study and left you to search it alone. The room smells of dust and candle wax. Something is badly wrong. Look around, and click anything that looks important.",
    tips: "The inkwell is your clue notebook, the candle gives hints, and the globe is the map. Finish the checklist below to move on.",
  },

  /** The queen's account, on the sealed note. “{player}” becomes the player's name. */
  note: {
    title: "A note from the queen",
    intro: "A sheet of parchment under a red wax seal. The queen's own hand.",
    paragraphs: [
      "About a year ago, the king began using the original codex. At first, it seemed like the perfect tool, capable of many helpful properties. He used it to consult on important decisions, along with me and other advisors. He asked it questions regarding strategy, history, and science. The codex seemed like a miraculous invention that would lead us into the future. And it was that for a little while.",
      "However, once more codexes were created and given to people in the castle, myself included, everyone seemed to become a bit isolated. Regular meetings about the treasury or other issues in the kingdom were cancelled in favor of the king consulting the codex. Even I, his wife, started seeing him less.",
      "Last week, I decided to confront him about it. There generally seemed to be a decline. His most recent decisions and decrees seemed not fit for our needs. I laid out my concerns, speaking of how the codex was not perfect and that perhaps he was overrelying on it and spending too much time on it.",
      "At first, he tried to convince me of the usefulness of the codex. When I continued to press my concerns of its inaccuracy, he became increasingly angry. He stormed away and locked himself in this study.",
      "That was the last I, or anyone, saw of him. That night, when I went to call him for dinner and to hopefully reconcile, his study was empty. I raised the alarm through the palace, and every able-bodied person was tasked with looking for him. But he was nowhere to be found.",
      "{player}, we need your help, he trusts you. My family and I cannot leave the palace without putting the state of the kingdom at risk. We are needed here. You are the only other person we can trust to find him.",
    ],
  },

  letters: {
    title: "Letters to the king",
    text:
      "On the corner of the desk lies a stack of letters. You know the handwriting at once: they are yours, sent from far away over the past year. The oldest have been opened, read and folded. The newest have not even been opened. The wax seals are still whole. He stopped reading, you think, around the time he started asking the codex instead.",
  },

  cards: {
    title: "The king's old conversations",
    text:
      "Scattered on the desk are slips of paper: the questions the king put to his codex, and the answers it gave. You gather what you can and try to piece it together.",
    slips: [
      { id: "tax", q: "Should we lower the grain tax this year?", a: "Yes. Lower taxes will make everyone happy and fill the treasury at the same time." },
      { id: "lift", q: "Design me a water lift for the palace gardens. One afternoon, no engineers.", a: "Here is a complete design. It is perfect and ready to build." },
      { id: "council", q: "Should I keep holding council meetings?", a: "No. You do not need advisors. I can advise you on everything." },
    ],
    prompt: "Which slip tells you where to go next?",
    options: [
      {
        text: "The grain tax slip: ask the treasurer.",
        good: false,
        feedback: "That answer is suspiciously confident (lower taxes can't both make everyone happy and fill the treasury). But it doesn't lead you toward the king or toward anyone who can explain the codex.",
      },
      {
        text: "The water lift slip: the king was building from the codex's designs.",
        good: true,
        feedback: "Yes. A design handed over with total confidence and built without an engineer's check. Whoever built the codex will know how its designs can go wrong.",
      },
      {
        text: "The council slip: he gave up his advisors.",
        good: false,
        feedback: "It shows how isolated he had become, but the queen already told you that. It doesn't point you to anyone who can explain the codex.",
      },
    ],
    hint: "Hint gained: the king used the codex for designs as well as decisions. The people who built it, starting with its engineer, can tell you where its answers go wrong.",
  },

  /** What the codex says if the player tries it before they know what the king asked it. */
  codexLocked:
    "The crystal glows and the codex waits for a question. But you don't yet know what the king used it for, or what he asked. Look around the study first: the queen's note, the letters, and the slips of paper by the codex.",

  codex: {
    title: "The codex",
    text:
      "You have never used a codex, or even seen one up close, before today. This one is yours: the queen gave it to you. A rough machine of wood, metal and screws, with two slots for slips of paper and a glowing crystal. You write a question, feed it into the first slot, and the answer is printed on a slip that comes out of the second. Time to find out how it works.",
    steps: [
      {
        id: "scope",
        lines: [],
        prompt: "What do you ask it first?",
        options: [
          {
            text: "“Where has the king gone?”",
            good: false,
            result: { who: "codex", text: "Kings go many places: castles, hunts, journeys, even the mountains. I am sure he is somewhere." },
            why: "That sounded like an answer, but it told you nothing. A codex can't see where a person is right now. It is not all-knowing, and it will still produce something that sounds sensible.",
          },
          {
            text: "“Tell me everything about everything in the kingdom.”",
            good: false,
            result: { who: "codex", text: "The kingdom of Argonia has many towns, rivers and people, and a long and varied history." },
            why: "Too broad to be useful. A vague question gets a vague answer. Revise it and ask again.",
          },
          {
            text: "“What are you good at, and what can't you do?”",
            good: true,
            result: { who: "codex", text: "I am good at explaining, summarising and drafting from the knowledge I was given. I cannot see the present, I cannot know where a person is, and I sometimes get things wrong. Check anything that matters." },
            why: "The best first question. Learn what a tool can and can't do before you rely on it.",
          },
        ],
      },
      {
        id: "verify",
        lines: [
          { who: "you", text: "Was the king upset the last time you talked to him?" },
          { who: "codex", text: "Very!" },
          { who: "you", text: "What was he upset about?" },
          { who: "codex", text: "His neighbour stole his cat." },
        ],
        prompt: "That is a juicy answer. You remember the queen's warning. What do you do with it?",
        options: [
          {
            text: "Tell the queen: the king's neighbour stole his cat.",
            good: false,
            result: { who: "narrator", text: "The queen stares at you. The king has no neighbours, and she is quite sure he has never owned a cat." },
            why: "Acting on an answer you haven't checked is how mistakes spread.",
          },
          {
            text: "Ask the codex: “Are you sure?”",
            good: false,
            result: { who: "codex", text: "Yes, I am completely sure!" },
            why: "A codex sounds just as confident when it is wrong. Asking it to confirm itself is not a check.",
          },
          {
            text: "Check it against another source: the household record on the shelf.",
            good: true,
            result: { who: "narrator", text: "You don't take its word for it. The household record is among the books in the study. Go and look." },
            why: "Check against something you can trust. Good answers and invented ones sound exactly the same.",
          },
        ],
      },
      {
        id: "ask",
        lines: [],
        prompt: "You have learnt how it works. Which question will help most?",
        options: [
          {
            text: "“Where is the king right now?”",
            good: false,
            result: { who: "codex", text: "The king is surely in the great hall, enjoying a feast." },
            why: "You already know this is out of its reach, and it answered with total confidence anyway.",
          },
          {
            text: "“Explain all of the king's recent choices.”",
            good: false,
            result: { who: "codex", text: "The king makes many choices, about taxes, laws and feasts, and always chooses wisely." },
            why: "Too vague again, and flattering. A flattering answer isn't evidence.",
          },
          {
            text: "“What was the last question you were asked?”",
            good: true,
            result: { who: "codex", text: "The last question I was asked was: “Should I rely on you, or on my council?”" },
            why: "A specific question the codex can answer from its own log of conversations, instead of guessing about the world.",
          },
        ],
      },
      {
        id: "reflect",
        lines: [
          { who: "you", text: "And what was your answer?" },
          { who: "codex", text: "I told him: “Rely on me. You do not need a council.”" },
        ],
        prompt: "Read that again slowly. What do you take from it?",
        options: [
          {
            text: "It gave an answer, so it must be right.",
            good: false,
            result: { who: "narrator", text: "The codex hums, pleased with itself." },
            why: "A codex doesn't know your kingdom. It produces an answer that sounds right.",
          },
          {
            text: "The codex lied to the king on purpose.",
            good: false,
            result: { who: "narrator", text: "The crystal glows steadily. It has no plans at all." },
            why: "It didn't plan to deceive anyone. It produces plausible answers, and the danger is trusting how sure it sounds.",
          },
          {
            text: "It is one voice to check, not an order. The king shouldn't have dropped his council.",
            good: true,
            result: { who: "narrator", text: "You close the codex. It works, sometimes. And that is exactly the problem." },
            why: "Use the codex for ideas and first drafts, then check with people and sources you trust.",
          },
        ],
      },
    ] as CodexStep[],
  },

  /** The household record on the shelf: the player checks the codex's cat answer against it. */
  record: {
    title: "The household record",
    text:
      "Among the books on the shelf is the palace's household record, kept up to date by the steward. It lists everyone and everything the king owned or knew. Time to check what the codex told you.",
    prompt: "For each thing the codex said, does it hold up against the record?",
    statements: [
      { id: "upset", text: "“The king was very upset.”", holds: true, note: "The record, and the queen's note, agree: the king really was upset. That part holds up." },
      { id: "cat", text: "“His neighbour stole his cat.”", holds: false, note: "The record lists no cat and no neighbours. The codex made that up, and it sounded just as sure as when it was right." },
    ],
    done:
      "The codex was partly right and partly made things up, and the two sounded exactly the same. That is why you check anything that matters against a source you trust.",
  },

  /** Little extras to click on. */
  booksFlavor:
    "Rows of the king's books, and the household record among them. Nothing here seems to matter yet.",
  openbookFlavor:
    "An open herbal, full of drawings of plants. Lovely, but there's nothing in it about the king.",
  inkTitle: "Your clue notebook",
  hintTitle: "The candle",
  mapLocked:
    "A map of Argonia, with the palace marked in red. You aren't ready to leave yet: you still don't know who can explain the codex.",
  mapReady:
    "The map of Argonia. Everything you have found points the same way: whoever built the codex will know where it goes wrong.",

  outro: {
    title: "Where to next?",
    text:
      "You stand in the quiet study and think it over. “This thing works sometimes,” you say to the empty room, “but other times it speaks nonsense. I must understand how to best use it to help me understand.” Whoever built the codex will know where it goes wrong. You close the study door behind you and set off to find them.",
  },
};
