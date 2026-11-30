import { useEffect, useRef, useState, type ReactNode } from "react";
import { addXP, saveHighScore, getUserData } from "../../utils/userData";
import { loadInvestigationProgress, saveInvestigationDone } from "../../data/argoniaInvestigations";
import { STUDY as S } from "../../data/argoniaStudy";
import { STUDY_BG, STUDY_OBJECTS } from "../../data/argoniaStudyScene";
import queenPortrait from "../../assets/argonia-cast/queen.webp";
import { ACCENT, GOLD, XP_GOOD_CHOICE, Shell, Story, ChoiceList, ResultCard } from "./ArgoniaShared";

// Level 1 · The King's Study: an explore-it-yourself game on one still picture (no video, no intro, nothing animated).
// The player clicks things in the study in any order and works out the story from what they find. No AI is called.
// The words live in data/argoniaStudy.ts, the picture layout in data/argoniaStudyScene.ts.
//
// How it follows the flowchart: the queen's note, the letters and the old conversations come first, then the codex
// (a vague question gets a vague answer, so the player revises it), then the record on the shelf to check what the codex
// said, then the codex's last question, and finally the map, which leads to the engineer.

const XP_LETTERS = 10;

const HOT = {
  sealed: "Read the sealed note",
  letters: "Open the stack of letters",
  cards: "Read the king's old conversations",
  codex: "Use the codex",
  books: "Look through the books on the shelf",
  openbook: "Look at the open book",
  ink: "Open your clue notebook",
  candle: "Ask the candle for a hint",
  globe: "Look at the map",
} as const;
type HotId = keyof typeof HOT;

type Bubble = { who: "you" | "codex" | "narrator"; text: string };

// ─── the painted study: every object in it can be clicked ───────────────────────

function Scene({ done, seen, open, onPick }: { done: Partial<Record<HotId, boolean>>; seen: Partial<Record<HotId, boolean>>; open: HotId | null; onPick: (id: HotId) => void }) {
  return (
    <div className="relative w-full overflow-hidden rounded-2xl shadow-2xl" style={{ aspectRatio: "16 / 9", border: `2px solid ${GOLD}`, backgroundColor: "#1b0f2e" }}>
      <img
        src={STUDY_BG}
        alt="The king's study: a large desk, a maroon chair and overflowing bookshelves, with tall windows behind"
        className="absolute inset-0 w-full h-full select-none"
        style={{ objectFit: "cover" }}
        draggable={false}
      />
      {STUDY_OBJECTS.map((o) => {
        const id = o.id as HotId;
        const place = { position: "absolute", left: `${o.left}%`, top: `${o.top}%`, width: `${o.width}%` } as const;
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onPick(id)}
            aria-label={HOT[id]}
            title={HOT[id]}
            className="study-hot"
            data-open={open === id}
            style={{ ...place, padding: 0, background: "none", border: "none", cursor: "pointer" }}
          >
            <img src={o.src} alt="" draggable={false} style={{ width: "100%", display: "block" }} />
            {/* Every object here has a description, so each one carries a triangle until it has been looked at. */}
            <span className={`study-tri${seen[id] || done[id] ? " seen" : ""}`} aria-hidden="true">
              <svg viewBox="0 0 20 18" width="100%" height="100%"><path d="M2 2 H18 L10 16 Z" /></svg>
            </span>
            {done[id] && <span className="study-badge" aria-hidden="true">✓</span>}
          </button>
        );
      })}
      <style>{`
        .study-hot img { transition: filter .15s ease; }
        .study-hot:hover img, .study-hot:focus-visible img, .study-hot[data-open="true"] img { filter: drop-shadow(0 0 10px rgba(255,198,39,.95)); }
        .study-hot:focus-visible { outline: none; }
        .study-tri { position: absolute; left: 50%; top: 0; width: clamp(13px, 2vw, 22px); aspect-ratio: 20 / 18; transform: translate(-50%, -100%); pointer-events: none; filter: drop-shadow(0 1px 2px rgba(0,0,0,.65)); animation: studyBob 1.4s ease-in-out infinite; }
        .study-tri path { fill: #FFC627; stroke: #0D0508; stroke-width: 1.6; stroke-linejoin: round; }
        .study-tri.seen { animation: none; opacity: .8; }
        .study-tri.seen path { fill: #f5ebd7; }
        @keyframes studyBob { 0%, 100% { transform: translate(-50%, -100%); } 50% { transform: translate(-50%, -135%); } }
        @media (prefers-reduced-motion: reduce) { .study-tri { animation: none; } }
        .study-badge { position: absolute; top: -6%; right: -4%; min-width: 22px; height: 22px; padding: 0 4px; border-radius: 999px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; background: #4ade80; color: #0D0508; }
      `}</style>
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

function Chat({ bubbles }: { bubbles: Bubble[] }) {
  return (
    <div className="space-y-2 my-3">
      {bubbles.map((b, i) =>
        b.who === "narrator" ? (
          <p key={i} className="text-center text-sm italic px-4" style={{ color: "rgba(255,255,255,0.7)", fontFamily: "Georgia, serif" }}>{b.text}</p>
        ) : (
          <div key={i} className={`flex ${b.who === "you" ? "justify-end" : "justify-start"}`}>
            <div
              className="max-w-[85%] rounded-2xl px-4 py-2 text-sm"
              style={{
                color: "#ffffff",
                backgroundColor: b.who === "you" ? "rgba(255,198,39,0.16)" : "rgba(139,92,246,0.22)",
                border: `1px solid ${b.who === "you" ? "rgba(255,198,39,0.4)" : "rgba(139,92,246,0.5)"}`,
              }}
            >
              <span className="block text-[10px] font-bold tracking-widest uppercase mb-0.5" style={{ color: b.who === "you" ? GOLD : "#c4b5fd" }}>
                {b.who === "you" ? "You" : "The codex"}
              </span>
              {b.text}
            </div>
          </div>
        )
      )}
    </div>
  );
}

function Paper({ children }: { children: ReactNode }) {
  return (
    <div className="leading-relaxed rounded-xl p-4" style={{ backgroundColor: "rgba(245,235,215,0.08)", border: "1px solid rgba(245,235,215,0.2)", color: "#F5EBD7", fontFamily: "Georgia, serif", fontSize: 16 }}>
      {children}
    </div>
  );
}

export function ArgoniaStudyGame() {
  const [open, setOpen] = useState<HotId | null>(null);
  const [seen, setSeen] = useState<Partial<Record<HotId, boolean>>>({});
  const [xp, setXp] = useState(0);
  const [awarded, setAwarded] = useState<number | null>(null);

  const [noteSeen, setNoteSeen] = useState(false);
  const [lettersSeen, setLettersSeen] = useState(false);
  const [slipPick, setSlipPick] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [wrong, setWrong] = useState(0);
  const [log, setLog] = useState<Bubble[]>([]);
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const [recordWrong, setRecordWrong] = useState<Record<string, number>>({});

  const steps = S.codex.steps;
  const verifyIndex = steps.findIndex((s) => s.id === "verify");
  const codexDone = step >= steps.length;
  const checkDone = S.record.statements.every((s) => marks[s.id]);
  const codexUnlocked = noteSeen && lettersSeen && slipPick !== null;
  const verifyChosen = step === verifyIndex && picked !== null && steps[step].options[picked].good;
  const waitingForCheck = verifyChosen && !checkDone;
  const ready = codexUnlocked && codexDone;
  const player = getUserData()?.username || "friend";

  const done: Partial<Record<HotId, boolean>> = {
    sealed: noteSeen,
    letters: lettersSeen,
    cards: slipPick !== null,
    codex: codexDone,
    books: checkDone,
    // The extras have nothing more to do once they have been looked at.
    openbook: seen.openbook,
    ink: seen.ink,
    candle: seen.candle,
    globe: seen.globe,
  };

  // The clue notebook fills in as the player finds things.
  const clues = [
    { done: noteSeen, text: "The king locked himself in his study after arguing with the queen about the codex, and vanished." },
    { done: lettersSeen, text: "He stopped opening your letters around the time he started asking the codex instead." },
    { done: slipPick !== null, text: "The king used the codex for designs as well as decisions. Whoever built it can tell where its answers go wrong, starting with its engineer." },
    { done: step > 0, text: "A codex can't see the present, and it can still sound sure. Ask what it can really answer." },
    { done: checkDone, text: "The codex was partly right and partly made things up, and both sounded the same. Check what matters." },
    { done: step > 2, text: "The king's last question to the codex: “Should I rely on you, or on my council?”" },
    { done: codexDone, text: "It told him: “Rely on me.” One voice to check, not an order." },
  ];
  const found = clues.filter((c) => c.done).length;

  // What the candle says depends on what is still missing.
  const hint = !noteSeen
    ? "A sheet of parchment under a red wax seal lies on the desk. Who left it?"
    : !lettersSeen
      ? "A stack of letters sits on the corner of the desk."
      : slipPick === null
        ? "Slips of paper are scattered near the codex. They look like the king's old conversations."
        : waitingForCheck
          ? "Don't take the codex's word for it. Is there a record somewhere among the books on the shelf?"
          : !codexDone
            ? "The codex is waiting for a question. Think about what it can really answer."
            : "You have learnt all you can here. The map might show where to go next.";

  // The last button sits below the picture, so bring it into view when the player gets there.
  const exitRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (open === "globe" && ready) {
      const t = setTimeout(() => exitRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
      return () => clearTimeout(t);
    }
  }, [open, ready]);

  const finish = () => {
    const firstTime = !loadInvestigationProgress().includes(S.id);
    const gain = firstTime ? xp : 0;
    if (gain > 0) addXP(gain);
    saveHighScore(`argonia-${S.id}`, xp);
    saveInvestigationDone(S.id);
    setAwarded(gain);
  };

  const openItem = (id: HotId) => {
    setOpen(id);
    setSeen((s) => ({ ...s, [id]: true }));
    if (id === "sealed") setNoteSeen(true);
    if (id === "letters" && !lettersSeen) {
      setLettersSeen(true);
      setXp((v) => v + XP_LETTERS);
    }
  };

  const pickSlip = (i: number) => {
    if (slipPick !== null) return;
    setSlipPick(i);
    if (S.cards.options[i].good) setXp((v) => v + XP_GOOD_CHOICE);
  };

  const pickCodex = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    if (steps[step].options[i].good) setXp((v) => v + (wrong === 0 ? XP_GOOD_CHOICE : XP_GOOD_CHOICE / 2));
    else setWrong((w) => w + 1);
  };

  const nextCodexStep = () => {
    // The codex can't settle its own answer: the player has to go and check the record first.
    if (steps[step].id === "verify" && !checkDone) return setOpen("books");
    const s = steps[step];
    const o = s.options[picked as number];
    setLog((l) => [...l, ...s.lines, { who: "you", text: o.text } as Bubble, o.result]);
    setStep((n) => n + 1);
    setPicked(null);
    setWrong(0);
  };

  const classify = (id: string, holds: boolean, truth: boolean) => {
    if (marks[id]) return;
    if (holds === truth) {
      setMarks((m) => ({ ...m, [id]: true }));
      if (!recordWrong[id]) setXp((v) => v + XP_GOOD_CHOICE / 2);
    } else {
      setRecordWrong((r) => ({ ...r, [id]: (r[id] ?? 0) + 1 }));
    }
  };

  const replay = () => {
    setOpen(null);
    setSeen({});
    setXp(0);
    setAwarded(null);
    setNoteSeen(false);
    setLettersSeen(false);
    setSlipPick(null);
    setStep(0);
    setPicked(null);
    setWrong(0);
    setLog([]);
    setMarks({});
    setRecordWrong({});
  };

  if (awarded !== null) {
    return (
      <Shell title={S.title} subtitle="Explore the study" wave="Well done. Now you know how to question the codex." showWave={false}>
        <ResultCard
          gameTitle={S.title}
          score={xp}
          awarded={awarded}
          clue={S.clue}
          takeaway={S.takeaway}
          onReplay={replay}
          nextTo="/games/argonia/workshop"
          nextLabel="Next: The Engineer's Workshop"
        />
      </Shell>
    );
  }

  const cur = codexDone ? null : steps[step];
  const chosen = cur && picked !== null ? cur.options[picked] : null;
  const codexPicture = STUDY_OBJECTS.find((o) => o.id === "codex")?.src;

  return (
    // The corner guide stays off this game: its bubble would sit on top of the painted study.
    <Shell title={S.title} subtitle={`Module ${S.moduleNumber} · ${S.module}`} wave="Take your time. Look at everything, and check what the codex tells you." showWave={false}>
      <div className="pb-24">
      <div className="max-w-4xl mx-auto mb-3 flex flex-wrap items-center justify-between gap-2 pr-20">
        <span className="text-sm font-bold" style={{ color: GOLD }}>🔎 Clues found: {found} of {clues.length}</span>
        {ready ? (
          <button onClick={() => setOpen("globe")} className="px-4 py-1.5 rounded-full text-sm font-bold" style={{ backgroundColor: GOLD, color: "#0D0508" }}>
            🗺️ Set off to find the engineer
          </button>
        ) : (
          <span className="text-xs" style={{ color: "rgba(255,255,255,0.6)" }}>{S.start.tips}</span>
        )}
      </div>

      {/* What is left to do before the player can leave the study */}
      <div className="max-w-4xl mx-auto mb-3 flex flex-wrap items-center gap-2 pr-20">
        <span className="text-xs font-bold uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.55)" }}>To move on</span>
        {[
          { done: noteSeen, label: "Queen's note" },
          { done: lettersSeen, label: "Letters" },
          { done: slipPick !== null, label: "Old conversations (1 question)" },
          { done: codexDone, label: `Codex (${Math.min(step, steps.length)} of ${steps.length} questions)` },
          { done: checkDone, label: `Household record (${S.record.statements.filter((s) => marks[s.id]).length} of ${S.record.statements.length} checked)` },
        ].map((t) => (
          <span
            key={t.label}
            className="text-xs font-semibold px-3 py-1 rounded-full"
            style={{
              color: t.done ? "#4ade80" : "#ffffff",
              border: `1px solid ${t.done ? "rgba(74,222,128,0.6)" : "rgba(255,255,255,0.25)"}`,
              backgroundColor: t.done ? "rgba(74,222,128,0.1)" : "rgba(255,255,255,0.05)",
            }}
          >
            {t.done ? "✓ " : ""}{t.label}
          </span>
        ))}
      </div>

      <div className="max-w-4xl mx-auto">
        <Scene done={done} seen={seen} open={open} onPick={openItem} />
      </div>

      {open === null && (
        <Panel>
          <h3 className="text-lg font-bold mb-1" style={{ color: GOLD }}>{S.start.title}</h3>
          <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.85)", fontFamily: "Georgia, serif" }}>{S.start.text}</p>
          <p className="text-sm mt-2" style={{ color: GOLD }}>▼ A gold triangle marks something you can look at. It goes still once you have.</p>
        </Panel>
      )}

      {open === "sealed" && (
        <Panel>
          <h3 className="text-lg font-bold mb-2" style={{ color: GOLD }}>{S.note.title}</h3>
          <div className="flex flex-col sm:flex-row gap-4">
            {/* The designer's queen, painted in the same style as the study. */}
            <img src={queenPortrait} alt="The queen of Argonia" className="self-start sm:self-start mx-auto sm:mx-0" style={{ width: 150, height: "auto", objectFit: "contain" }} draggable={false} />
            <div className="flex-1 min-w-0 space-y-3">
              <p className="text-xs italic" style={{ color: "rgba(255,255,255,0.6)" }}>{S.note.intro}</p>
              <Paper>
                <div className="space-y-3">
                  {S.note.paragraphs.map((p, i) => (
                    <p key={i}>“{p.replace("{player}", player)}”</p>
                  ))}
                </div>
              </Paper>
            </div>
          </div>
        </Panel>
      )}

      {open === "letters" && (
        <Panel>
          <h3 className="text-lg font-bold mb-2" style={{ color: GOLD }}>{S.letters.title}</h3>
          <Paper>{S.letters.text}</Paper>
          <p className="text-xs mt-2" style={{ color: GOLD }}>+{XP_LETTERS} XP for reading them</p>
        </Panel>
      )}

      {open === "cards" && (
        <Panel>
          <h3 className="text-lg font-bold mb-2" style={{ color: GOLD }}>{S.cards.title}</h3>
          <p className="text-sm mb-3" style={{ color: "rgba(255,255,255,0.8)" }}>{S.cards.text}</p>
          <div className="grid sm:grid-cols-3 gap-3 mb-5">
            {S.cards.slips.map((s) => (
              <div key={s.id} className="rounded-xl p-3 text-sm" style={{ backgroundColor: "rgba(245,235,215,0.1)", border: "1px solid rgba(245,235,215,0.25)", color: "#F5EBD7", fontFamily: "Georgia, serif" }}>
                <div className="text-[10px] font-bold tracking-widest uppercase mb-1" style={{ color: GOLD }}>The king asked</div>
                <p className="mb-2">{s.q}</p>
                <div className="text-[10px] font-bold tracking-widest uppercase mb-1" style={{ color: "#c4b5fd" }}>The codex answered</div>
                <p>{s.a}</p>
              </div>
            ))}
          </div>
          <h4 className="font-bold mb-3" style={{ color: "#ffffff" }}>{S.cards.prompt}</h4>
          <ChoiceList options={S.cards.options} picked={slipPick} onPick={pickSlip} />
          {slipPick !== null && (
            <p className="mt-4 rounded-xl p-4 text-sm" style={{ backgroundColor: "rgba(255,198,39,0.1)", border: `1px dashed ${GOLD}`, color: "rgba(255,255,255,0.9)" }}>
              {S.cards.hint}
            </p>
          )}
        </Panel>
      )}

      {open === "codex" && (
        <Panel>
          <div className="flex items-center gap-4 mb-2">
            {codexPicture && <img src={codexPicture} alt="" style={{ width: 90 }} draggable={false} />}
            <div className="min-w-0">
              <Story title={S.codex.title} text={codexUnlocked ? S.codex.text : S.codexLocked} />
            </div>
          </div>

          {codexUnlocked && (
            <>
              {log.length > 0 && <Chat bubbles={log} />}

              {cur && (
                <>
                  {cur.lines.length > 0 && <Chat bubbles={cur.lines} />}
                  <h4 className="font-bold mt-4 mb-3" style={{ color: "#ffffff" }}>{cur.prompt}</h4>
                  <div className="space-y-3">
                    {cur.options.map((o, i) => {
                      const isPicked = picked === i;
                      return (
                        <button
                          key={i}
                          onClick={() => pickCodex(i)}
                          disabled={picked !== null}
                          className="w-full text-left p-4 rounded-xl border-2 disabled:cursor-default"
                          style={{
                            color: "#ffffff",
                            backgroundColor: isPicked ? (o.good ? "rgba(74,222,128,0.12)" : "rgba(255,107,107,0.12)") : "rgba(255,255,255,0.04)",
                            borderColor: isPicked ? (o.good ? "#4ade80" : "#ff6b6b") : "rgba(255,255,255,0.15)",
                            opacity: picked !== null && !isPicked ? 0.5 : 1,
                          }}
                        >
                          {o.text}
                        </button>
                      );
                    })}
                  </div>

                  {chosen && (
                    <>
                      <Chat bubbles={[chosen.result]} />
                      <div
                        className="rounded-xl p-4"
                        style={{ backgroundColor: chosen.good ? "rgba(74,222,128,0.1)" : "rgba(255,107,107,0.1)", border: `1px solid ${chosen.good ? "#4ade80" : "#ff6b6b"}` }}
                      >
                        <p className="font-bold mb-1" style={{ color: chosen.good ? "#4ade80" : "#ff6b6b" }}>
                          {chosen.good ? `Good call! +${wrong === 0 ? XP_GOOD_CHOICE : XP_GOOD_CHOICE / 2} XP` : "Not the best move"}
                        </p>
                        <p className="text-sm" style={{ color: "rgba(255,255,255,0.8)" }}>{chosen.why}</p>
                      </div>
                      <div className="flex justify-end mt-3">
                        {chosen.good ? (
                          <button onClick={nextCodexStep} className="px-5 py-2 rounded-xl font-bold" style={{ backgroundColor: GOLD, color: "#0D0508" }}>
                            {waitingForCheck ? "Go and check the record" : step === steps.length - 1 ? "Finish with the codex" : "Next question"}
                          </button>
                        ) : (
                          <button onClick={() => setPicked(null)} className="px-5 py-2 rounded-xl font-bold" style={{ backgroundColor: "rgba(255,255,255,0.12)", color: "#ffffff" }}>
                            Revise and try again
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </>
              )}

              {codexDone && (
                <p className="mt-4 text-sm font-semibold" style={{ color: "#4ade80" }}>
                  You've learnt to use the codex the right way: ask what it can answer, check what matters, and treat it as one voice. Maybe the map shows where to go next.
                </p>
              )}
            </>
          )}
        </Panel>
      )}

      {open === "books" && (
        <Panel>
          <h3 className="text-lg font-bold mb-2" style={{ color: GOLD }}>{verifyChosen || checkDone ? S.record.title : "The books on the shelf"}</h3>
          {!(verifyChosen || checkDone) && <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.85)", fontFamily: "Georgia, serif" }}>{S.booksFlavor}</p>}

          {(verifyChosen || checkDone) && (
            <>
              <p className="text-sm mb-3" style={{ color: "rgba(255,255,255,0.8)" }}>{S.record.text}</p>
              <h4 className="font-bold mb-3" style={{ color: "#ffffff" }}>{S.record.prompt}</h4>
              <div className="space-y-3">
                {S.record.statements.map((s) => {
                  const ok = marks[s.id];
                  return (
                    <div key={s.id} className="rounded-xl p-4" style={{ backgroundColor: "rgba(255,255,255,0.04)", border: `1px solid ${ok ? "#4ade80" : "rgba(255,255,255,0.15)"}` }}>
                      <p className="mb-3" style={{ color: "#ffffff" }}><span className="text-[10px] font-bold tracking-widest uppercase mr-2" style={{ color: "#c4b5fd" }}>The codex said</span>{s.text}</p>
                      {!ok ? (
                        <div className="flex flex-wrap gap-2 items-center">
                          <button onClick={() => classify(s.id, true, s.holds)} className="px-4 py-2 rounded-xl font-bold border-2" style={{ color: "#ffffff", borderColor: "rgba(255,255,255,0.3)", backgroundColor: "rgba(255,255,255,0.06)" }}>
                            ✓ It holds up
                          </button>
                          <button onClick={() => classify(s.id, false, s.holds)} className="px-4 py-2 rounded-xl font-bold border-2" style={{ color: "#ffffff", borderColor: "rgba(255,255,255,0.3)", backgroundColor: "rgba(255,255,255,0.06)" }}>
                            ✗ Made up
                          </button>
                          {recordWrong[s.id] ? <span className="text-sm" style={{ color: "#ff6b6b" }}>That isn't what the record says. Read it again.</span> : null}
                        </div>
                      ) : (
                        <p className="text-sm" style={{ color: "#4ade80" }}>{s.holds ? "✓ Holds up. " : "✗ Made up. "}<span style={{ color: "rgba(255,255,255,0.85)" }}>{s.note}</span></p>
                      )}
                    </div>
                  );
                })}
              </div>
              {checkDone && (
                <>
                  <p className="mt-4 rounded-xl p-4 text-sm" style={{ backgroundColor: "rgba(255,198,39,0.1)", border: `1px dashed ${GOLD}`, color: "rgba(255,255,255,0.9)" }}>
                    {S.record.done}
                  </p>
                  {!codexDone && (
                    <div className="flex justify-end mt-3">
                      <button onClick={() => setOpen("codex")} className="px-5 py-2 rounded-xl font-bold" style={{ backgroundColor: GOLD, color: "#0D0508" }}>
                        Back to the codex
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </Panel>
      )}

      {open === "openbook" && (
        <Panel>
          <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.85)", fontFamily: "Georgia, serif" }}>{S.openbookFlavor}</p>
        </Panel>
      )}

      {open === "ink" && (
        <Panel>
          <h3 className="text-lg font-bold mb-3" style={{ color: GOLD }}>{S.inkTitle}</h3>
          <ul className="space-y-2">
            {clues.map((c, i) => (
              <li key={i} className="rounded-xl p-3 text-sm" style={{ backgroundColor: c.done ? "rgba(245,235,215,0.1)" : "rgba(255,255,255,0.03)", border: `1px ${c.done ? "solid" : "dashed"} ${c.done ? "rgba(245,235,215,0.25)" : "rgba(255,255,255,0.15)"}`, color: c.done ? "#F5EBD7" : "rgba(255,255,255,0.4)", fontFamily: "Georgia, serif" }}>
                {c.done ? `${i + 1}. ${c.text}` : `${i + 1}. Not found yet`}
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {open === "candle" && (
        <Panel>
          <h3 className="text-lg font-bold mb-2" style={{ color: GOLD }}>{S.hintTitle}</h3>
          <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.9)", fontFamily: "Georgia, serif" }}>🕯️ {hint}</p>
        </Panel>
      )}

      {open === "globe" && (
        <Panel>
          <h3 className="text-lg font-bold mb-2" style={{ color: GOLD }}>The map of Argonia</h3>
          {!ready ? (
            <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.85)", fontFamily: "Georgia, serif" }}>{S.mapLocked}</p>
          ) : (
            <>
              <p className="text-sm leading-relaxed mb-3" style={{ color: "rgba(255,255,255,0.85)", fontFamily: "Georgia, serif" }}>{S.mapReady}</p>
              <Paper>{S.outro.text}</Paper>
              <div className="flex justify-end mt-4">
                <button ref={exitRef} onClick={finish} className="px-6 py-3 rounded-xl font-bold" style={{ backgroundColor: GOLD, color: "#0D0508" }}>
                  Set off to find the engineer
                </button>
              </div>
            </>
          )}
        </Panel>
      )}
      </div>
    </Shell>
  );
}
