import { useEffect, useRef, useState, type ReactNode } from "react";
import { addXP, saveHighScore } from "../../utils/userData";
import { loadInvestigationProgress, saveInvestigationDone } from "../../data/argoniaInvestigations";
import { PROLOGUE as P, PLACES, PROLOGUE_PICTURE, type PlaceId } from "../../data/argoniaPrologue";
import { ACCENT, GOLD, Shell, ResultCard } from "./ArgoniaShared";

// Level 0 · The Road Home: the start of the Argonia story, played as one still picture of the kingdom that the player explores
// by clicking (no video, no intro, nothing animated). What they find is written ahead of time: no AI is called.
// The words live in data/argoniaPrologue.ts. The place to click on each part of the picture is also set there.

const XP_FIND = 5;
const PICTURE_RATIO = "16 / 9";

type Open = PlaceId | "notebook" | "hint" | null;

function Paper({ children }: { children: ReactNode }) {
  return (
    <div className="leading-relaxed rounded-xl p-4" style={{ backgroundColor: "rgba(245,235,215,0.08)", border: "1px solid rgba(245,235,215,0.2)", color: "#F5EBD7", fontFamily: "Georgia, serif", fontSize: 16 }}>
      {children}
    </div>
  );
}

function Panel({ children }: { children: ReactNode }) {
  return (
    <div className="max-w-4xl mx-auto rounded-3xl p-6 shadow-2xl mt-5" style={{ backgroundColor: "rgba(255,255,255,0.05)", border: `1px solid ${ACCENT}55` }}>
      {children}
    </div>
  );
}

function Scene({ seen, open, onPick, showAll }: { seen: Partial<Record<PlaceId, boolean>>; open: Open; onPick: (id: PlaceId) => void; showAll: boolean }) {
  return (
    <div className="relative w-full overflow-hidden rounded-2xl shadow-2xl" style={{ aspectRatio: PICTURE_RATIO, border: `2px solid ${GOLD}`, backgroundColor: "#1b0f2e" }}>
      <img
        src={PROLOGUE_PICTURE}
        alt="Argonia: a castle on a hill above a village, with a winding road up to its gate, a market, a stone bridge over a river, a windmill and a water wheel, and a farmer in a wheat field"
        className="absolute inset-0 w-full h-full select-none"
        style={{ objectFit: "cover" }}
        draggable={false}
      />
      {PLACES.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => onPick(p.id)}
          aria-label={p.label}
          title={p.label}
          className="pro-hot"
          data-open={open === p.id}
          data-seen={!!seen[p.id]}
          data-all={showAll}
          style={{ position: "absolute", left: `${p.left}%`, top: `${p.top}%`, width: `${p.width}%`, height: `${p.height}%`, padding: 0, background: "none", border: "none", cursor: "pointer" }}
        >
          <span className="pro-ring" />
          {seen[p.id] && <span className="pro-badge" aria-hidden="true">✓</span>}
        </button>
      ))}
      <style>{`
        .pro-ring { position: absolute; inset: 0; border-radius: 14px; border: 1.5px dashed transparent; transition: background .15s ease, box-shadow .15s ease, border-color .15s ease; }
        .pro-hot[data-all="true"] .pro-ring { border-color: rgba(255,198,39,.7); }
        .pro-hot[data-seen="true"][data-all="true"] .pro-ring { border-color: rgba(74,222,128,.6); }
        .pro-hot:hover .pro-ring, .pro-hot:focus-visible .pro-ring, .pro-hot[data-open="true"] .pro-ring { border-style: solid; border-color: #FFC627; background: rgba(255,198,39,.18); box-shadow: 0 0 16px rgba(255,198,39,.9); }
        .pro-hot:focus-visible { outline: none; }
        .pro-badge { position: absolute; top: 4px; right: 4px; min-width: 22px; height: 22px; padding: 0 4px; border-radius: 999px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; background: #4ade80; color: #0D0508; }
      `}</style>
    </div>
  );
}

export function ArgoniaPrologueGame() {
  const [open, setOpen] = useState<Open>(null);
  const [showAll, setShowAll] = useState(false);
  const [seen, setSeen] = useState<Partial<Record<PlaceId, boolean>>>({});
  const [xp, setXp] = useState(0);
  const [awarded, setAwarded] = useState<number | null>(null);

  const rumorsHeard = P.rumorPlaces.filter((id) => seen[id]);
  // The player may go up to the palace once they have found out where they stand, read the notice and heard enough rumors.
  const canGoUp = !!seen.rider && !!seen.board && rumorsHeard.length >= P.rumorsNeeded;
  const ready = canGoUp && !!seen.palace;
  const missing = [
    !seen.rider ? "click yourself, the rider on the road" : null,
    !seen.board ? "read the notice board" : null,
    rumorsHeard.length < P.rumorsNeeded
      ? `hear ${P.rumorsNeeded - rumorsHeard.length} more rumor${P.rumorsNeeded - rumorsHeard.length > 1 ? "s" : ""} (the old man, the market or the castle gate)`
      : null,
  ].filter(Boolean) as string[];

  const clues = [
    { done: !!seen.rider, text: "You came home against the king's orders, because his letters had grown short and rare." },
    { done: !!seen.dovecote, text: "The king's letters had been getting further apart, and shorter." },
    { done: !!seen.board, text: "The palace, once open to everyone, now turns more and more people away." },
    { done: rumorsHeard.length >= P.rumorsNeeded, text: "The town is full of rumors, and nobody can say which of them are true." },
    { done: !!seen.clock, text: "The codex was built by a team of five: an architect, a blacksmith, a carpenter, a professor and an engineer. No one else knows how it works." },
    { done: !!seen.lake, text: "The codex is said to get its power from the great lake." },
    { done: !!seen.palace, text: "The king is missing, and so is his codex. The queen is waiting for you." },
  ];
  const found = clues.filter((c) => c.done).length;

  const hint = !seen.rider
    ? P.hints.start
    : !seen.board
      ? P.hints.board
      : rumorsHeard.length < P.rumorsNeeded
        ? P.hints.rumors
        : !seen.palace
          ? P.hints.palace
          : P.hints.done;

  const pick = (id: PlaceId) => {
    setOpen(id);
    if (!seen[id]) {
      setSeen((s) => ({ ...s, [id]: true }));
      setXp((v) => v + XP_FIND);
    }
  };

  // The last button sits below the picture, so bring it into view when the player gets there.
  const exitRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (open === "palace" && ready) {
      const t = setTimeout(() => exitRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
      return () => clearTimeout(t);
    }
  }, [open, ready]);

  const finish = () => {
    const firstTime = !loadInvestigationProgress().includes(P.id);
    const gain = firstTime ? xp : 0;
    if (gain > 0) addXP(gain);
    saveHighScore(`argonia-${P.id}`, xp);
    saveInvestigationDone(P.id);
    setAwarded(gain);
  };

  const replay = () => {
    setOpen(null);
    setSeen({});
    setXp(0);
    setAwarded(null);
  };

  if (awarded !== null) {
    return (
      <Shell title={P.title} subtitle="Explore the kingdom" wave="The queen is waiting." showWave={false}>
        <div className="pb-24">
          <ResultCard
            gameTitle={P.title}
            score={xp}
            awarded={awarded}
            clue={P.clue}
            takeaway={P.takeaway}
            onReplay={replay}
            nextTo="/games/argonia/argument"
            nextLabel="Next: The Argument"
          />
        </div>
      </Shell>
    );
  }

  const panel = open && open !== "notebook" && open !== "hint" ? P.panels[open] : null;

  return (
    // The corner guide stays off this game: its bubble would sit on top of the painting.
    <Shell title={P.title} subtitle={`Module ${P.moduleNumber} · ${P.module}`} wave="Look around the town, and listen to what people say." showWave={false}>
      <div className="pb-24">
        <div className="max-w-4xl mx-auto mb-3 flex flex-wrap items-center justify-between gap-2 pr-20">
          <span className="text-sm font-bold" style={{ color: GOLD }}>🔎 Clues found: {found} of {clues.length}</span>
          <div className="flex flex-wrap gap-2">
            {canGoUp && (
              <button onClick={() => pick("palace")} className="px-4 py-1.5 rounded-full text-sm font-bold" style={{ backgroundColor: GOLD, color: "#0D0508" }}>
                🏰 Go up to the palace
              </button>
            )}
            <button onClick={() => setOpen("notebook")} className="px-3 py-1.5 rounded-full text-sm font-semibold border-2" style={{ color: "#ffffff", borderColor: open === "notebook" ? GOLD : "rgba(255,255,255,0.25)", backgroundColor: "rgba(255,255,255,0.06)" }}>
              📓 Notebook
            </button>
            <button onClick={() => setShowAll((v) => !v)} className="px-3 py-1.5 rounded-full text-sm font-semibold border-2" style={{ color: "#ffffff", borderColor: showAll ? GOLD : "rgba(255,255,255,0.25)", backgroundColor: "rgba(255,255,255,0.06)" }} aria-pressed={showAll}>
              {showAll ? "🙈 Hide hotspots" : "👁 Show hotspots"}
            </button>
            <button onClick={() => setOpen("hint")} className="px-3 py-1.5 rounded-full text-sm font-semibold border-2" style={{ color: "#ffffff", borderColor: open === "hint" ? GOLD : "rgba(255,255,255,0.25)", backgroundColor: "rgba(255,255,255,0.06)" }}>
              💡 Hint
            </button>
          </div>
        </div>

        <div className="max-w-4xl mx-auto">
          <Scene seen={seen} open={open} onPick={pick} showAll={showAll} />
        </div>

        {open === null && (
          <Panel>
            <h3 className="text-lg font-bold mb-1" style={{ color: GOLD }}>{P.start.title}</h3>
            <p className="text-sm leading-relaxed mb-2" style={{ color: "rgba(255,255,255,0.88)", fontFamily: "Georgia, serif" }}>{P.start.text}</p>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.55)" }}>{P.start.tips}</p>
          </Panel>
        )}

        {panel && (
          <Panel>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <h3 className="text-lg font-bold" style={{ color: GOLD }}>{panel.title}</h3>
              {panel.rumor && (
                <span className="text-[10px] font-bold tracking-widest uppercase px-2 py-0.5 rounded-full" style={{ backgroundColor: "rgba(255,107,107,0.18)", color: "#ff9b9b", border: "1px solid rgba(255,107,107,0.5)" }}>
                  Rumor · can't be confirmed yet
                </span>
              )}
            </div>
            <Paper>
              <div className="space-y-3">
                {panel.paragraphs.map((t, i) => (
                  <p key={i}>{t}</p>
                ))}
              </div>
            </Paper>

            {panel.people && (
              <div className="flex flex-wrap justify-center gap-4 mt-4">
                {panel.people.map((m) => (
                  <figure key={m.name} className="text-center" style={{ width: panel.people!.length > 4 ? 120 : 140 }}>
                    <img src={m.image} alt={m.alt} draggable={false} style={{ height: 190, width: "auto", margin: "0 auto" }} />
                    <figcaption className="mt-1 text-sm font-bold" style={{ color: "#ffffff" }}>{m.name}</figcaption>
                  </figure>
                ))}
              </div>
            )}

            {open === "palace" && (
              <div className="mt-5">
                {!ready ? (
                  <p className="rounded-xl p-4 text-sm" style={{ backgroundColor: "rgba(255,198,39,0.1)", border: `1px dashed ${GOLD}`, color: "rgba(255,255,255,0.9)" }}>{P.notReady} Still to do: {missing.join("; ")}.</p>
                ) : (
                  <>
                    <Paper>{P.ready}</Paper>
                    <Paper>
                      <div className="mt-3">{P.outro.text}</div>
                    </Paper>
                    <div className="flex justify-end mt-4">
                      <button ref={exitRef} onClick={finish} className="px-6 py-3 rounded-xl font-bold" style={{ backgroundColor: GOLD, color: "#0D0508" }}>
                        Go up to the palace
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </Panel>
        )}

        {open === "notebook" && (
          <Panel>
            <h3 className="text-lg font-bold mb-3" style={{ color: GOLD }}>Your notebook</h3>
            <ul className="space-y-2">
              {clues.map((c, i) => (
                <li
                  key={i}
                  className="rounded-xl p-3 text-sm"
                  style={{
                    backgroundColor: c.done ? "rgba(245,235,215,0.1)" : "rgba(255,255,255,0.03)",
                    border: `1px ${c.done ? "solid" : "dashed"} ${c.done ? "rgba(245,235,215,0.25)" : "rgba(255,255,255,0.15)"}`,
                    color: c.done ? "#F5EBD7" : "rgba(255,255,255,0.4)",
                    fontFamily: "Georgia, serif",
                  }}
                >
                  {c.done ? `${i + 1}. ${c.text}` : `${i + 1}. Not found yet`}
                </li>
              ))}
            </ul>
            {rumorsHeard.length > 0 && (
              <div className="mt-4 rounded-xl p-4" style={{ backgroundColor: "rgba(255,107,107,0.08)", border: "1px solid rgba(255,107,107,0.35)" }}>
                <div className="text-[10px] font-bold tracking-widest uppercase mb-2" style={{ color: "#ff9b9b" }}>Rumors you've heard (not confirmed)</div>
                <ul className="space-y-1 text-sm" style={{ color: "rgba(255,255,255,0.88)", fontFamily: "Georgia, serif" }}>
                  {rumorsHeard.map((id) => (
                    <li key={id}>• {P.rumors[id]}</li>
                  ))}
                </ul>
              </div>
            )}
          </Panel>
        )}

        {open === "hint" && (
          <Panel>
            <h3 className="text-lg font-bold mb-2" style={{ color: GOLD }}>A hint</h3>
            <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.9)", fontFamily: "Georgia, serif" }}>💡 {hint}</p>
          </Panel>
        )}
      </div>
    </Shell>
  );
}
