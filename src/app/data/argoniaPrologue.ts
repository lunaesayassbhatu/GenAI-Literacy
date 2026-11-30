// ─── ARGONIA · LEVEL 0 · THE ROAD HOME ───────────────────────────────────────
// The opening of the Argonia story, played as one still picture of the kingdom that the player explores by clicking.
// It is built from the team's Argonia document ("The Mystery", "All About Argonia", the characters and the player's story)
// and uses only pictures the team already has: the Argonia painting and the designers' characters.
// Nothing here calls an AI, so every player sees the same story, and it can be edited here without touching any game code.
//
// Everything the team's document states is kept as written or paraphrased closely. The small spoken lines, the placement
// of characters in the town and the rumors' wording were written for this level and still need the team's review.

import watercolourPicture from "../assets/argonia-opening.webp";
import queenStill from "../assets/argonia-cast/queen.webp";
import kingSad from "../assets/argonia-cast/king-sad.webp";
import princess from "../assets/argonia-cast/princess.webp";
import prince from "../assets/argonia-cast/prince.webp";
import architect from "../assets/argonia-cast/architect.webp";
import blacksmith from "../assets/argonia-cast/blacksmith.webp";
import carpenter from "../assets/argonia-cast/carpenter.webp";
import professor from "../assets/argonia-cast/professor-npc.webp";
import engineer from "../assets/argonia-cast/engineer-still.webp";
import type { Clue } from "./argoniaInvestigations";

/** The picture the player explores: the watercolour view of Argonia (16:9), the same one as in Explore the City. */
export const PROLOGUE_PICTURE = watercolourPicture;

export type PlaceId = "rider" | "dovecote" | "board" | "oldman" | "market" | "guards" | "clock" | "lake" | "mill" | "palace";

/** A clickable place on the picture, as percentages of the picture so it keeps its place at any size. */
export interface Place { id: PlaceId; label: string; left: number; top: number; width: number; height: number }

export const PLACES: Place[] = [
  { id: "palace", label: "The palace, high on the hill", left: 59, top: 3, width: 22, height: 19 }, // the castle keep
  { id: "guards", label: "The castle gate", left: 66, top: 23, width: 10, height: 12 }, // the gate at the top of the winding road
  { id: "board", label: "The notice board", left: 7, top: 23, width: 10, height: 36 }, // the banner post by the road
  { id: "dovecote", label: "The stone house with the chimney", left: 25, top: 50, width: 12, height: 25 }, // the big house in the village
  { id: "clock", label: "The village tower", left: 47, top: 47, width: 8, height: 18 }, // the tower among the roofs
  { id: "oldman", label: "The traveller reading by the bridge", left: 35, top: 77, width: 10, height: 20 }, // the reader on the wall
  { id: "rider", label: "You, coming home", left: 10.5, top: 64, width: 9, height: 36 }, // the traveller in the brown hooded cloak
  { id: "market", label: "The market", left: 0, top: 62, width: 10.5, height: 38 }, // the stallholder with her fruit
  { id: "mill", label: "The old mill", left: 75, top: 56, width: 16, height: 26 }, // the mill and its water wheel
  { id: "lake", label: "The river under the bridge", left: 47, top: 83, width: 24, height: 16 }, // the river
];

export interface Person { name: string; image: string; alt: string }

export interface Panel {
  title: string;
  paragraphs: string[];
  /** Characters shown beside the story. */
  people?: Person[];
  /** "rumor" marks things the player hears but cannot check yet. */
  rumor?: boolean;
}

export const PROLOGUE = {
  id: "prologue",
  title: "The Road Home",
  module: "GenAI Literacy",
  moduleNumber: 0,
  teaser: "The king has vanished. Ride up to the palace, look around the town, and work out what is happening, one click at a time.",
  clue: {
    title: "The queen is waiting",
    text: "The king is missing, and so is his codex. The town is full of rumors, and nobody knows which are true. The queen is waiting in the palace, and she will tell you what she knows.",
  } as Clue,
  takeaway:
    "Before you trust something, ask where it came from. A rumor in the market and an answer from a machine can both sound sure and still be wrong. Keep what you have seen for yourself, mark what you haven't confirmed, and check the rest.",

  start: {
    title: "Far away, high on a mountain in the clouds",
    text: "The kingdom of Argonia sits high on a mountain, and its palace touches the clouds. The king has disappeared from that palace, and no one knows what happened. You grew up beside him: you are his oldest friend and advisor, and you have ridden home to find out why. Look around the town below the palace, and click anything that looks interesting.",
    tips: "The notebook keeps what you find, and the hint is there if you get stuck. When you know enough, go up to the palace to meet the queen.",
  },

  panels: {
    rider: {
      title: "The road home",
      paragraphs: [
        "You grew up side by side with the king. Your mothers were very close, so you became best friends and have stayed that way your whole lives. When you are in the kingdom, you work closely with the king to give him important advice, and you help protect the royal family.",
        "Over the past couple of years, your work has taken you far from home. You and the king wrote to each other. Lately his letters came further and further apart, and grew shorter. When you asked him if everything was okay and if you should come back, he told you not to come.",
        "After a while, you decided to ignore his orders. Now here you are, riding up the mountain road.",
      ],
    },
    dovecote: {
      title: "The dovecote",
      paragraphs: [
        "Messenger pigeons coo in their nests. Letters between you and the king used to pass through places like this one.",
        "You think of his last few replies: short, and further apart than ever. Whatever is happening at the palace, it didn't start this week.",
      ],
    },
    board: {
      title: "The notice board",
      paragraphs: [
        "Notices are pinned in rows, some new, some curling at the corners. A fresh one has been nailed over the rest: the palace gate is open only to those with business there.",
        "Not long ago, the palace was open to everyone in the kingdom. Now more and more people are being turned away.",
      ],
    },
    oldman: {
      title: "The old man by the tower",
      rumor: true,
      paragraphs: [
        "An old man in a robe sits at the foot of the clock tower, talking to anyone who will listen.",
        "“They say the king and the queen had a terrible argument,” he tells you, “and that the advisors took sides. I wasn't there, mind. It's only what I've heard.”",
      ],
    },
    market: {
      title: "The market",
      rumor: true,
      paragraphs: [
        "Stallholders lower their voices as you pass.",
        "“The princess used to be down here every week, helping at the stalls and listening to us,” a woman says. “Now nobody's seen her for days.” She shrugs. “Or so people say.”",
      ],
    },
    guards: {
      title: "The castle gate",
      rumor: true,
      paragraphs: [
        "Two guards stand in front of the portcullis. “Orders,” says one. “The palace is closed.” When you give your name, his face changes. “The queen is expecting you. Go on up when you're ready.”",
        "Then he leans closer. “They're saying the king took his codex and ran off in shame. Mind you, I wouldn't repeat that.”",
      ],
    },
    clock: {
      title: "The clock tower",
      paragraphs: [
        "You stop beneath the clock and think back to how the codex began.",
        "The king's main architect had an idea: a machine that could answer any question. The king was so intrigued that he gathered his smartest, most talented subjects to build it. The team was an architect, a blacksmith, a carpenter, a professor and an engineer. After months of hard work, they presented the codex, and the king put it to use at once.",
        "No one outside the team is really sure how it works. They are very secretive about what happens inside it.",
      ],
      people: [
        { name: "The Architect", image: architect, alt: "The architect, holding a scroll and thinking" },
        { name: "The Blacksmith", image: blacksmith, alt: "The blacksmith, with a hammer on his shoulder" },
        { name: "The Carpenter", image: carpenter, alt: "The carpenter, with a plank on his shoulder" },
        { name: "The Professor", image: professor, alt: "The professor, reading a book" },
        { name: "The Engineer", image: engineer, alt: "The engineer, in work clothes, with goggles on her head" },
      ],
    },
    lake: {
      title: "The great lake",
      paragraphs: [
        "Beyond the town, the great lake glitters in the setting sun. A boat drifts across it.",
        "The old stories say the codex gets its power from this lake. No one outside the team that built it knows how.",
      ],
    },
    mill: {
      title: "The old mill",
      paragraphs: [
        "The water wheel turns day and night. People in Argonia believe that if they work hard and are good, they will live happy and fulfilling lives.",
      ],
    },
    palace: {
      title: "The palace",
      paragraphs: [
        "The palace sits at the top of the mountain, touching the clouds. It has been the home of Argonia's rulers for as long as anyone can remember. On the balcony stands the queen, watching the road.",
        "The king and queen rule together, and their children have helped rule since they were young. Now the king has disappeared, and his codex has disappeared with him. His family and advisors can find no trace of where he went.",
      ],
      people: [
        { name: "The King", image: kingSad, alt: "The king in his crown and red robes, looking sad" },
        { name: "The Queen", image: queenStill, alt: "The queen, in a blue gown and a gold crown" },
        { name: "The Princess", image: princess, alt: "The princess, in a red gown" },
        { name: "The Prince", image: prince, alt: "The prince, in a red cape" },
      ],
    },
  } as Record<PlaceId, Panel>,

  /** What the rumors say, for the notebook. */
  rumors: {
    oldman: "The king and queen had a terrible argument, and the advisors took sides.",
    market: "The princess hasn't been seen for days.",
    guards: "The king took his codex and ran off in shame.",
  } as Partial<Record<PlaceId, string>>,

  /** How many rumors the player must have heard, and the places they come from. */
  rumorPlaces: ["oldman", "market", "guards"] as PlaceId[],
  rumorsNeeded: 2,

  /** Shown on the palace panel before the player knows enough. */
  notReady:
    "You don't know enough yet to face the queen. Look around the town first, and pay attention to what people say.",
  ready:
    "You know the town, you know the rumors, and you know what you came to find out. The queen is waiting for you.",

  outro: {
    title: "Up to the palace",
    text:
      "You turn your horse up the mountain road. The portcullis rises, and the guards step aside. Somewhere in that palace, the queen is waiting to tell you what has happened to the king.",
  },

  hints: {
    start: "Click anything that looks interesting. The rider on the road is you. Start there.",
    dovecote: "Letters used to come and go from somewhere with a lot of pigeons.",
    board: "The notice board by the road might say something about the palace.",
    rumors: "People in a town talk. The old man, the market and the guards may each have something to say.",
    palace: "The queen is standing on the palace balcony. She is the one you came to see.",
    done: "You've seen enough. Click the gold \"Go up to the palace\" button, or the palace itself, to go up.",
  },
};
