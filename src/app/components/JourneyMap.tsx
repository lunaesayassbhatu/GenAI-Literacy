import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, Check, ArrowRight } from "lucide-react";
import { Header } from "./Header";
import { PlayerAvatar } from "./PlayerAvatar";
import { PathScene, PATH_NODES, PATH_W, PATH_H } from "./PathScene";
import { PROGRESS_STRIP_HEIGHT } from "./ProgressStrip";
import { useTheme } from "../utils/themeContext";
import { getUserData } from "../utils/userData";
import { MODULES } from "../utils/modulesData";
import { hasEverCompletedModule } from "../utils/moduleProgress";
import { GAME_OPTIONS } from "./Games";
import { ArgoniaMountain, NODES as TALL_NODES } from "./games/ArgoniaGame";
import { loadInvestigationProgress, WORKSHOP, LAB } from "../data/argoniaInvestigations";
import { PROLOGUE } from "../data/argoniaPrologue";
import { ARGUMENT } from "../data/argoniaArgument";
import { STUDY } from "../data/argoniaStudy";

// Journey Map: the modules and their matching games, in order, climbing the mountain of Argonia from the palace down to the great lake.
// Each stop on the mountain is one module with its games and its Argonia story levels. Complete one to unlock the next.
// The page has the same layout as the others: the title at the top, and the content in a centred container. The mountain is a framed picture of its
// own, and the selected stop's card is a separate section beside it (never on the picture). On a screen at least 1100px wide the picture is the wide
// mountain; on a smaller screen it is the tall mountain, with the card beside or underneath it.

const ACCENT = "#8b5cf6";
const GOLD = "#FFC627";
/** Set to true to bring back the "finish the earlier stops first" locks. While it is false, every stop, module, game and story level is open. */
const LOCK_STOPS = false;
/** The height of the site header, and of the page padding plus the title above the picture, so the framed picture can fit what is left of the screen. */
const HEADER_PX = 68;
const TITLE_BLOCK_PX = 172;
/** On a wide screen the stop's card has a section of its own beside the picture (not on it), so it can never cover a stop. */
const CARD_WIDTH = 360;
/** Space kept clear on each side of the mountain's stops (and their labels), in pixels, so none of them touches the edge of the screen. */
const SIDE_MARGIN = 150;

interface Item {
  kind: "module" | "game" | "story";
  id: string;
  name: string;
  icon: string;
  path: string;
  /** Story levels have no fixed XP of their own on this page. */
  xp?: number;
  isComplete: () => boolean;
}

interface Stop {
  module: Item;
  number: number;
  description: string;
  items: Item[];
}

function moduleItem(id: string): { item: Item; number: number; description: string } {
  const m = MODULES.find((mod) => mod.id === id)!;
  return {
    number: m.number,
    description: m.description,
    item: { kind: "module", id: m.id, name: m.name, icon: m.icon, path: `/module/${m.id}`, xp: m.xpReward, isComplete: () => hasEverCompletedModule(m.id) },
  };
}

function gameItem(id: string): Item {
  const g = GAME_OPTIONS.find((game) => game.id === id)!;
  return {
    kind: "game",
    id: g.id,
    name: g.name,
    icon: "🎮",
    path: g.path,
    xp: g.xpReward,
    isComplete: () => getUserData()?.badges.some((b) => b.id === g.badgeId) ?? false,
  };
}

function storyItem(id: string, name: string, path: string): Item {
  return { kind: "story", id, name, icon: "📜", path, isComplete: () => loadInvestigationProgress().includes(id) };
}

// Each stop pairs a module with the game(s) that reinforce its topic, and with the Argonia story levels written for it.
function buildStops(): Stop[] {
  const stop = (moduleId: string, games: string[] = [], stories: Item[] = []): Stop => {
    const { item, number, description } = moduleItem(moduleId);
    return { module: item, number, description, items: [item, ...games.map(gameItem), ...stories] };
  };
  return [
    stop("module-4", ["ethics"], [storyItem(PROLOGUE.id, PROLOGUE.title, "/games/argonia/prologue"), storyItem(ARGUMENT.id, ARGUMENT.title, "/games/argonia/argument")]), // Module 0: GenAI literacy
    stop("module-1", [], [storyItem(STUDY.id, STUDY.title, "/games/argonia/study")]),
    stop("module-2", ["fact-or-myth"], [storyItem(WORKSHOP.id, WORKSHOP.title, "/games/argonia/workshop")]), // trust / misconceptions
    stop("module-3", ["black-box"], [storyItem(LAB.id, LAB.title, "/games/argonia/lab")]), // training data / black box
    stop("module-5", ["bias"]), // bias
    stop("module-6", ["build-a-prompt", "sandbox"]), // prompting
    stop("module-7", ["environment"]), // environment
  ];
}

const KIND_LABEL = { module: "Module", game: "Game", story: "Story level" } as const;

/** What the three kinds of stop on the mountain mean. */
function Legend({ compact = false }: { compact?: boolean }) {
  const dot = { width: 20, height: 20, borderRadius: 999, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } as const;
  return (
    <ul className={`flex ${compact ? "flex-wrap gap-x-4 gap-y-1" : "flex-col gap-1.5"} text-xs`} style={{ color: "#F0E0E4" }} aria-label="What the stops mean">
      <li className="flex items-center gap-2"><span style={{ ...dot, background: GOLD, color: "#1b1245" }}><Check size={13} strokeWidth={3} /></span> Finished</li>
      <li className="flex items-center gap-2"><span style={{ ...dot, background: ACCENT, color: "#fff", fontSize: 11, fontWeight: 800 }}>1</span> Open: go ahead</li>
      {LOCK_STOPS && <li className="flex items-center gap-2"><span style={{ ...dot, position: "relative", marginRight: 6, background: "rgba(80,70,100,0.9)", border: "1px solid rgba(255,255,255,0.35)", color: "#fff", fontSize: 11, fontWeight: 800 }}>2<span style={{ position: "absolute", top: -5, right: -6, width: 12, height: 12, borderRadius: 999, background: "#1b1245", border: "1px solid rgba(255,255,255,0.6)", display: "flex", alignItems: "center", justifyContent: "center" }}><Lock size={7} /></span></span> Locked: finish the earlier stops first</li>}
    </ul>
  );
}

/** True once the screen is wide enough for the framed mountain with the card beside it. */
function useWide() {
  const query = "(min-width: 1100px)";
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setWide(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return wide;
}

export function JourneyMap() {
  const { colors } = useTheme();
  const navigate = useNavigate();
  const wide = useWide();
  const stops = buildStops();

  // Modules and games decide what is locked (the story levels follow their stop); the path runs through them in order.
  const flat = stops.flatMap((s) => s.items.filter((it) => it.kind !== "story"));
  const flatDone = flat.map((it) => it.isComplete());
  const firstIncomplete = flatDone.findIndex((d) => !d);
  const lockedFlat = new Set(LOCK_STOPS ? flat.filter((_, i) => i > 0 && !flatDone[i - 1] && !flatDone[i]).map((it) => `${it.kind}-${it.id}`) : []);
  const isLocked = (it: Item) => lockedFlat.has(`${it.kind}-${it.id}`);

  const stopDone = stops.map((s) => s.items.filter((it) => it.kind !== "story").every((it) => it.isComplete()));
  const stopLocked = stops.map((s) => isLocked(s.module));
  // "You are here" is the stop holding the first thing still to do, or the last stop if everything is finished.
  const hereItem = firstIncomplete === -1 ? flat[flat.length - 1] : flat[firstIncomplete];
  const current = Math.max(0, stops.findIndex((s) => s.items.some((it) => it.kind === hereItem.kind && it.id === hereItem.id)));
  const hasProgress = flatDone.some(Boolean);

  const [selected, setSelected] = useState(current);
  const stop = stops[selected];

  /** The stops and the "you are here" marker, placed over a picture that is `w` x `h` units, using the given trail coordinates. */
  function markers(nodes: Array<{ x: number; y: number }>, w: number, h: number, big: boolean, labelLeft: (x: number) => boolean): ReactNode {
    return (
      <>
        {/* beside the stop, on the side away from its label, so it never covers the palace above it */}
        <div
          className="absolute z-10 flex flex-col items-center pointer-events-none"
          style={{
            left: `${(nodes[current].x / w) * 100}%`,
            top: `${(nodes[current].y / h) * 100}%`,
            transform: labelLeft(nodes[current].x) ? `translate(${(big ? 52 : 44) / 2 + 10}px, -50%)` : `translate(calc(-100% - ${(big ? 52 : 44) / 2 + 10}px), -50%)`,
          }}
        >
          <PlayerAvatar size={big ? 46 : 38} />
          <span className="font-bold px-2 py-0.5 rounded-full whitespace-nowrap mt-0.5" style={{ backgroundColor: GOLD, color: "#0D0508", fontSize: big ? 12 : 10 }}>
            {hasProgress ? "You are here" : "Start here"}
          </span>
        </div>

        {stops.map((s, i) => {
          const isDone = stopDone[i];
          const isLockedStop = stopLocked[i] && !isDone;
          const isCurrent = i === current;
          const isSelected = i === selected;
          const bg = isDone ? GOLD : isLockedStop ? "rgba(80,70,100,0.9)" : ACCENT;
          const left = labelLeft(nodes[i].x);
          const size = big ? 52 : 44;
          return (
            <button
              key={s.module.id}
              type="button"
              onClick={() => setSelected(i)}
              aria-label={`Module ${s.number}: ${s.module.name}${isDone ? " (finished)" : isLockedStop ? " (locked)" : ""}`}
              aria-current={isSelected ? "true" : undefined}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full font-extrabold transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              style={{
                left: `${(nodes[i].x / w) * 100}%`,
                top: `${(nodes[i].y / h) * 100}%`,
                width: size,
                height: size,
                fontSize: big ? 20 : 16,
                background: bg,
                color: isDone ? "#1b1245" : "#ffffff",
                border: `2px solid ${isSelected ? "#ffffff" : "rgba(255,255,255,0.35)"}`,
                boxShadow: isCurrent ? `0 0 0 6px ${ACCENT}55, 0 0 18px ${ACCENT}` : isSelected ? "0 0 0 3px rgba(255,255,255,0.5)" : "0 3px 8px rgba(0,0,0,0.45)",
                animation: isCurrent && !isDone ? "argPulse 2s ease-in-out infinite" : undefined,
              }}
            >
              {isDone ? <Check size={big ? 26 : 22} strokeWidth={3} /> : s.number}
              {isLockedStop && (
                <span
                  className="absolute flex items-center justify-center rounded-full"
                  style={{ top: -6, right: -6, width: big ? 22 : 19, height: big ? 22 : 19, background: "#1b1245", border: "1.5px solid rgba(255,255,255,0.6)", color: "#fff" }}
                  aria-hidden="true"
                >
                  <Lock size={big ? 12 : 10} />
                </span>
              )}
              <span
                className="absolute font-bold whitespace-nowrap px-2 py-0.5 rounded"
                style={{
                  [left ? "right" : "left"]: size + 8,
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "rgba(13,5,25,0.72)",
                  color: "#F0E0E4",
                  pointerEvents: "none",
                  fontSize: big ? 13 : 10,
                }}
              >
                {s.module.name}
              </span>
            </button>
          );
        })}
      </>
    );
  }

  /** What is at the selected stop: its module, games and story levels. */
  const card = (
    <section
      className="rounded-2xl p-5"
      style={{ backgroundColor: colors.cardBackground, border: `1px solid ${colors.cardBorder}` }}
      aria-label={`Module ${stop.number}: ${stop.module.name}`}
    >
      <div className="text-xs font-bold tracking-widest uppercase mb-1" style={{ color: colors.accentTeal }}>
        Module {stop.number}
      </div>
      <h2 className="text-xl font-bold mb-1" style={{ color: colors.textPrimary }}>{stop.module.name}</h2>
      <p className="text-sm mb-4" style={{ color: colors.textSecondary }}>{stop.description}</p>

      <div className="space-y-2">
        {stop.items.map((it) => {
          const done = it.isComplete();
          const locked = it.kind === "story" ? stopLocked[selected] && !stopDone[selected] : isLocked(it);
          return (
            <button
              key={`${it.kind}-${it.id}`}
              onClick={() => !locked && navigate(it.path)}
              disabled={locked}
              className="w-full flex items-center gap-3 p-3 rounded-xl text-left transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:hover:scale-100"
              style={{
                backgroundColor: done ? "rgba(255,198,39,0.1)" : "rgba(127,127,127,0.06)",
                border: `1px solid ${done ? GOLD : colors.cardBorder}`,
                opacity: locked ? 0.55 : 1,
              }}
            >
              <span className="text-2xl flex-shrink-0" aria-hidden="true">{it.icon}</span>
              <span className="flex-1 min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wider" style={{ color: it.kind === "game" ? colors.accentPink : colors.accentTeal }}>
                  {KIND_LABEL[it.kind]}
                </span>
                <span className="block text-sm font-semibold leading-tight" style={{ color: colors.textPrimary }}>{it.name}</span>
                {it.xp !== undefined && <span className="block text-[11px]" style={{ color: colors.textSecondary }}>+{it.xp} XP</span>}
              </span>
              {locked ? (
                <Lock size={18} style={{ color: colors.textSecondary }} />
              ) : done ? (
                <span className="flex items-center gap-1 text-xs font-bold" style={{ color: colors.accentTeal }}><Check size={16} strokeWidth={3} /> Done</span>
              ) : (
                <ArrowRight size={18} style={{ color: colors.textSecondary }} />
              )}
            </button>
          );
        })}
      </div>
      {stopLocked[selected] && !stopDone[selected] && (
        <p className="text-xs mt-3" style={{ color: colors.textSecondary }}>Finish the earlier stops on the mountain to open this one.</p>
      )}
    </section>
  );

  // The wide picture sits in a framed box in the middle of the page, like the content of the other pages. The frame is as tall as the screen
  // allows between the title and the progress strip (never under 560px, never over 700px); the picture inside it is 16:9 and the stops share its coordinates.
  const sceneHeight = `max(560px, min(700px, calc(100vh - ${HEADER_PX}px - ${TITLE_BLOCK_PX}px - ${PROGRESS_STRIP_HEIGHT})))`;

  // The page title is outside the picture, in the same place and style as the titles of the Learning Lab and Games pages.
  const title = (
    <div className="mb-6">
      <h1 className="text-4xl font-bold mb-2" style={{ color: colors.textPrimary }}>
        Journey Map
      </h1>
      <p style={{ color: colors.textSecondary }}>Your learner path</p>
    </div>
  );

  return (
    <div className="min-h-screen" style={{ backgroundColor: colors.background }}>
      <Header />

      {wide ? (
        <main className="max-w-6xl mx-auto px-4 py-8">
          {title}
          <div className="flex items-start gap-6">
            {/* Section 1, the picture: a framed box of its own. The mountain is centred in it, as large as fits (leaving a margin so no stop or label
                touches the edge) and the full height of the box, and it sits at the bottom. The sky, hills and lake carry on past its edges.
                47.66% = where the middle of the stops (x 610 of 1280) sits across the picture. */}
            <div className="relative flex-1 min-w-0 overflow-hidden rounded-2xl" style={{ height: sceneHeight, backgroundColor: "#1b1245", border: `1px solid ${colors.cardBorder}` }}>
              <div
                className="absolute bottom-0"
                style={{
                  left: "50%",
                  width: `min(calc(${sceneHeight} * 16 / 9), calc((100% - ${SIDE_MARGIN}px) * 2))`,
                  aspectRatio: "16 / 9",
                  transform: "translateX(-47.66%)",
                }}
              >
                <PathScene />
                {markers(PATH_NODES, PATH_W, PATH_H, true, (x) => x >= 740)}
              </div>
            </div>

            {/* Section 2, the content, beside the picture and not on it: the stop's card (it scrolls if it is long), then the key. */}
            <div className="flex-none flex flex-col gap-4" style={{ width: CARD_WIDTH, height: sceneHeight }}>
              <div className="min-h-0 overflow-y-auto">{card}</div>
              <div className="mt-auto flex-none rounded-xl px-4 py-3" style={{ background: "rgba(13,5,25,0.72)", border: "1px solid rgba(255,255,255,0.18)" }}>
                <Legend />
              </div>
            </div>
          </div>
        </main>
      ) : (
        <main className="max-w-6xl mx-auto px-4 py-8">
          {title}
          <div className="grid md:grid-cols-[minmax(0,440px)_minmax(0,1fr)] gap-6 items-start justify-center">
            <div>
              <ArgoniaMountain>{markers(TALL_NODES, 360, 640, false, (x) => x > 180)}</ArgoniaMountain>
              <div className="mt-3 rounded-xl px-4 py-3" style={{ background: "rgba(13,5,25,0.72)", border: "1px solid rgba(255,255,255,0.18)" }}>
                <Legend compact />
              </div>
            </div>
            {card}
          </div>
        </main>
      )}

      <style>{`@keyframes argPulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.1); } }`}</style>
    </div>
  );
}
