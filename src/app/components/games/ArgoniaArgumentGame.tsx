import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { ARGUMENT as A, KING_ART, QUEEN_ART, SCENES, type SceneId, type Speaker } from "../../data/argoniaArgument";
import { STUDY_OBJECTS } from "../../data/argoniaStudyScene";
import { CITY_WELCOME } from "../../data/argoniaCityData";
import { saveInvestigationDone } from "../../data/argoniaInvestigations";
import { getUserData } from "../../utils/userData";
import { ACCENT, GOLD, Shell } from "./ArgoniaShared";

// The Argument: a story scene made of pictures with speech bubbles and captions that pop up on top of them, one click at a time.
// It runs from the king first using the codex, through its notes going out to the city, to the quarrel and the night he vanished.
// No questions and no XP: the player watches, then goes on to Level 1. All the words live in data/argoniaArgument.ts.
// Its first page is the welcome to Argonia (the same picture and words as the city's first screen), then the scene starts.

const SPEAKER: Record<Speaker, { name: string; emoji: string; side: "left" | "right" }> = {
  queen: { name: "The Queen", emoji: "👑", side: "right" },
  king: { name: "The King", emoji: "🤴", side: "left" },
  codex: { name: "The Codex", emoji: "📜", side: "right" },
};

/** How each wide shot of the Argonia painting is framed, and how far it slowly zooms: the palace on its hill (top right) and the town below it (lower left). */
const FRAMING: Partial<Record<SceneId, { origin: string; position: string; from: number; to: number }>> = {
  palace: { origin: "68% 6%", position: "50% 50%", from: 1.4, to: 1.6 },
  city: { origin: "30% 80%", position: "50% 50%", from: 1.4, to: 1.6 },
};

/** Where the glowing notes settle over the market square, as a percentage of the picture. */
const NOTE_SPOTS = [
  { x: 54, y: 36 }, { x: 70, y: 44 }, { x: 76, y: 53 }, { x: 82, y: 34 }, { x: 86, y: 61 },
  { x: 64, y: 62 }, { x: 58, y: 72 }, { x: 45, y: 52 }, { x: 30, y: 42 },
];

/** Where the codex's tail points, when it speaks from the desk. */
const CODEX_TAIL: CSSProperties = { left: "11%" };

/** Where a standing character's head is across the picture (% of its width), measured from their art, so their bubble can sit over it. */
const KING_HEAD_X = { neutral: 22.5, angry: 18.6 } as const;
const QUEEN_HEAD_X = 81.3;
/** The crown tops sit about 39% down the picture; a bubble anchored here leaves room for its tail. */
const STANDING_BUBBLE_BOTTOM = "63%";

/** The codex's bubble sits right above the machine on the desk, not up in the corner. */
const CODEX_BUBBLE: CSSProperties = { bottom: "59%", left: "60%", width: "min(35%, 22rem)" };

/** The king's bubble while he sits at his desk: right above his head. */
// Anchored by its bottom edge, so its tail stays just above his crown however many lines the words wrap to.
const DESK_KING_BUBBLE: CSSProperties = { bottom: "62%", left: "18%", width: "min(36%, 22rem)" };

function Bubble({ who, text, tailLeft, near, headX }: { who: Speaker; text: string; tailLeft?: string; near?: "deskKing"; headX: number }) {
  let place: CSSProperties;
  let tail: CSSProperties;
  if (who === "codex") {
    place = CODEX_BUBBLE;
    tail = CODEX_TAIL;
  } else if (near === "deskKing") {
    place = DESK_KING_BUBBLE;
    tail = { left: tailLeft ?? "89%" };
  } else {
    // A standing speaker: the bubble sits right over their head, as wide as the words need, kept inside the picture.
    const width = text.length > 120 ? 48 : 36;
    const left = Math.min(Math.max(headX - width / 2, 2), 100 - 2 - width);
    place = { bottom: STANDING_BUBBLE_BOTTOM, left: `${left}%`, width: `${width}%` };
    tail = { left: `calc(${((headX - left) / width) * 100}% - 8px)` };
  }
  return (
    <div className="arg-bubble arg-pop" style={{ position: "absolute", ...place, zIndex: 6 }}>
      <div className="arg-paper">
        <span className="arg-name">{SPEAKER[who].emoji} {SPEAKER[who].name}</span>
        {text}
      </div>
      {/* the little tail that points down at the speaker */}
      <span className="arg-tail" style={tail} />
    </div>
  );
}

function Backdrop({ scene }: { scene: SceneId }) {
  const s = SCENES[scene];
  const f = FRAMING[scene];
  const style = f
    ? ({ objectFit: "cover", objectPosition: f.position, transformOrigin: f.origin, "--z0": f.from, "--z1": f.to } as CSSProperties)
    : ({ objectFit: "cover" } as CSSProperties);
  return <img key={scene} src={s.image} alt={s.alt} className={`absolute inset-0 w-full h-full select-none${f ? " arg-zoom" : ""}`} style={style} draggable={false} />;
}

export function ArgoniaArgumentGame() {
  const [welcomed, setWelcomed] = useState(false);
  const [idx, setIdx] = useState(0);
  const [finished, setFinished] = useState(false);

  const last = A.beats.length - 1;
  const beat = A.beats[idx];
  const scene: SceneId = beat.scene ?? "study";
  const inStudy = scene === "study";

  const next = () => {
    if (finished) return;
    if (idx < last) return setIdx((i) => i + 1);
    saveInvestigationDone(A.id);
    setFinished(true);
  };
  const back = () => {
    if (finished) return setFinished(false);
    setIdx((i) => Math.max(0, i - 1));
  };
  const replay = () => {
    setIdx(0);
    setFinished(false);
  };

  // The arrow keys move through the scene; Enter and Space already press the focused button.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!welcomed) return; // nothing moves on behind the welcome page
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // The first page: a view of the kingdom and a short welcome, before the scene begins.
  if (!welcomed) {
    const w = CITY_WELCOME;
    return (
      <Shell title={A.title} subtitle={`Module ${A.moduleNumber} · ${A.module}`} wave="" showWave={false}>
        <div className="pb-24 max-w-4xl mx-auto" style={{ animation: "argWelcome 0.5s ease both" }}>
          <div className="relative w-full overflow-hidden rounded-2xl shadow-2xl" style={{ aspectRatio: "16 / 9", border: `2px solid ${GOLD}`, backgroundColor: "#1b0f2e" }}>
            <img src={w.image} alt={w.alt} className="absolute inset-0 w-full h-full select-none" style={{ objectFit: "cover" }} draggable={false} />
          </div>
          <div className="mt-5 rounded-3xl p-6 shadow-2xl text-center" style={{ backgroundColor: "rgba(255,255,255,0.05)", border: "1px solid rgba(139,92,246,0.35)" }}>
            <h2 className="text-2xl font-bold mb-3" style={{ color: GOLD }}>{w.title}</h2>
            <p className="max-w-2xl mx-auto mb-5" style={{ color: "rgba(255,255,255,0.88)", fontFamily: "Georgia, serif", fontSize: 17, lineHeight: 1.6 }}>{w.text}</p>
            <button onClick={() => setWelcomed(true)} className="px-8 py-3 rounded-xl font-bold hover:scale-105 transition-transform" style={{ backgroundColor: GOLD, color: "#0D0508" }}>
              Begin the story
            </button>
          </div>
        </div>
        <style>{`@keyframes argWelcome { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }`}</style>
      </Shell>
    );
  }

  const kingGone = beat.king === "gone";
  const leaving = beat.king === "leaving";
  const atDesk = beat.king === "desk";
  const queenGone = beat.queen === "gone";
  // “{player}” becomes the player's name.
  const player = getUserData()?.username || "Friend";
  const fill = (t: string) => t.replace("{player}", player);
  const spoken = fill(beat.say?.text ?? beat.caption ?? "");

  return (
    // The corner guide stays off this scene: its bubble would sit on top of the picture.
    <Shell title={A.title} subtitle={`Module ${A.moduleNumber} · ${A.module}`} wave="Watch what happened in the study." showWave={false}>
      <div className="pb-24 max-w-4xl mx-auto">
        <div
          className="relative w-full overflow-hidden rounded-2xl shadow-2xl"
          style={{ aspectRatio: "16 / 9", border: `2px solid ${GOLD}`, backgroundColor: "#1b0f2e", cursor: finished ? "default" : "pointer" }}
          onClick={next}
        >
          {/* the picture, the king and the queen: this layer shakes when the king loses his temper */}
          <div className={beat.anger ? "arg-shake" : undefined} style={{ position: "absolute", inset: 0 }}>
            <Backdrop scene={scene} />

            {/* the king behind his desk (cut off at the waist), then the things on the desk in front of him */}
            {inStudy && !kingGone && (
              <img
                src={KING_ART[beat.king as Exclude<typeof beat.king, "gone">]}
                alt="The king"
                draggable={false}
                className="select-none"
                style={{
                  // Seated: a smaller figure (he is further back, behind the desk), no wider than the chair so its tall back and
                  // finials show around his head, centred on the chair, and cut off at the desk's far edge (the desk and the things on it
                  // are drawn in front of him). That way he sits in the chair instead of standing in front of it.
                  // His head sits right of the middle of his picture, so left: 39.6% puts it on the chair's centre (50% across).
                  position: "absolute", left: atDesk ? "39.6%" : "7%", bottom: atDesk ? "20%" : "1.5%", height: atDesk ? "40%" : "60%", width: "auto",
                  zIndex: atDesk ? 1 : 3,
                  clipPath: atDesk ? "inset(0 0 48% 0)" : undefined,
                  transform: leaving ? "translateX(-170%)" : "none",
                  opacity: leaving ? 0 : 1,
                  transition: "transform 1.4s ease-in, opacity 1.4s ease-in",
                }}
              />
            )}
            {inStudy && STUDY_OBJECTS.map((o) => (
              <img
                key={o.id}
                src={o.src}
                alt=""
                draggable={false}
                style={{ position: "absolute", left: `${o.left}%`, top: `${o.top}%`, width: `${o.width}%`, zIndex: 2, pointerEvents: "none" }}
              />
            ))}
            {inStudy && !queenGone && (
              <img
                src={QUEEN_ART[beat.queen as Exclude<typeof beat.queen, "gone">]}
                alt="The queen"
                draggable={false}
                className="select-none"
                // Her portrait looks to the right of the picture, and the king stands on the left, so she is mirrored to face him.
                // She keeps facing that way after he has gone, towards the door he left by.
                style={{ position: "absolute", right: "8%", bottom: "1.5%", height: "60%", width: "auto", zIndex: 3, transform: "scaleX(-1)" }}
              />
            )}

            {inStudy && beat.anger && (
              <svg className="arg-anger" viewBox="0 0 40 40" aria-hidden="true" style={{ position: "absolute", left: "26%", top: "33%", width: "6%", zIndex: 4 }}>
                <path d="M20 3 Q22 13 37 11 Q27 20 37 29 Q22 27 20 37 Q18 27 3 29 Q13 20 3 11 Q18 13 20 3Z" fill="none" stroke="#e11d48" strokeWidth="3.6" strokeLinejoin="round" />
              </svg>
            )}

            {/* the codex's notes, glowing as they fly out over the city */}
            {scene === "city" && beat.notes && NOTE_SPOTS.map((n, i) => (
              <span key={i} className="arg-fly" style={{ left: `${n.x}%`, top: `${n.y}%`, animationDelay: `${i * 0.3}s` }}>
                <span className="arg-note" style={{ animationDelay: `${i * 0.17}s` }} />
              </span>
            ))}
          </div>

          {/* mood: a dark room at night, a red flush when he is angry */}
          <div aria-hidden="true" style={{ position: "absolute", inset: 0, backgroundColor: "#0b0620", opacity: beat.dim ?? 0, transition: "opacity 1s ease", pointerEvents: "none", zIndex: 5 }} />
          <div aria-hidden="true" style={{ position: "absolute", inset: 0, backgroundColor: "#b91c1c", opacity: beat.anger ? 0.22 : 0, transition: "opacity .4s ease", pointerEvents: "none", zIndex: 5 }} />

          {beat.say && <Bubble key={`say-${idx}`} who={beat.say.who} text={fill(beat.say.text)} tailLeft={beat.say.tailLeft} near={beat.say.near} headX={beat.say.who === "queen" ? QUEEN_HEAD_X : beat.king === "angry" ? KING_HEAD_X.angry : KING_HEAD_X.neutral} />}
          {beat.caption && (
            // The outer box does the centring, because the pop-in animation owns the inner box's transform.
            <div className="arg-bubble arg-capwrap" style={{ position: "absolute", bottom: "4%", left: 0, right: 0, justifyContent: "center", pointerEvents: "none", zIndex: 6 }}>
              <div key={`cap-${idx}`} className="arg-pop" style={{ width: "min(84%, 40rem)" }}>
                <div className="arg-paper arg-caption">{fill(beat.caption)}</div>
              </div>
            </div>
          )}

          <style>{`
            .arg-paper { position: relative; background: #F5EBD7; color: #2a1d10; border: 2px solid #8a6a3a; border-radius: 12px; padding: .6em .9em; font-family: Georgia, serif; font-size: clamp(11px, 1.55vw, 17px); line-height: 1.4; box-shadow: 0 4px 14px rgba(0,0,0,.4); }
            .arg-name { display: block; font-family: system-ui, sans-serif; font-size: .7em; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #8a4b12; margin-bottom: .2em; }
            .arg-caption { text-align: center; text-transform: uppercase; letter-spacing: .04em; font-size: clamp(10px, 1.35vw, 15px); }
            .arg-tail { position: absolute; bottom: -9px; width: 16px; height: 16px; background: #F5EBD7; border-right: 2px solid #8a6a3a; border-bottom: 2px solid #8a6a3a; transform: rotate(45deg); }
            .arg-pop { animation: argPop .32s cubic-bezier(.2,.9,.3,1.2) both; }
            .arg-shake { animation: argShake .45s ease both; }
            .arg-anger { animation: argAnger .5s ease-in-out infinite alternate; transform-origin: center; }
            .arg-zoom { animation: argZoom 9s ease-out both; }
            .arg-fly { position: absolute; width: 3.6%; aspect-ratio: 4 / 3; animation: argFly 1.3s cubic-bezier(.2,.8,.3,1) both; z-index: 3; }
            .arg-note { display: block; width: 100%; height: 100%; background: #fdf6e3; border: 1px solid #c9b88a; border-radius: 2px; box-shadow: 0 0 10px 4px rgba(94,234,212,.8), 0 0 24px 8px rgba(94,234,212,.35); animation: argBob 2.2s ease-in-out infinite; }
            .arg-note::after { content: ""; position: absolute; right: 14%; bottom: 14%; width: 22%; aspect-ratio: 1; border-radius: 50%; background: #b91c1c; }
            @keyframes argPop { from { opacity: 0; transform: scale(.82) translateY(10px); } to { opacity: 1; transform: none; } }
            @keyframes argShake { 0%,100% { transform: translateX(0); } 15% { transform: translateX(-9px); } 35% { transform: translateX(8px); } 55% { transform: translateX(-6px); } 75% { transform: translateX(4px); } }
            @keyframes argAnger { from { transform: scale(.85) rotate(-6deg); } to { transform: scale(1.15) rotate(6deg); } }
            @keyframes argZoom { from { transform: scale(var(--z0)); } to { transform: scale(var(--z1)); } }
            @keyframes argFly { from { opacity: 0; transform: translate(-260%, -420%) scale(.4) rotate(-40deg); } to { opacity: 1; transform: none; } }
            @keyframes argBob { 0%,100% { transform: translateY(0) rotate(-5deg); } 50% { transform: translateY(-14%) rotate(4deg); } }
            .arg-capwrap { display: flex; }
            .arg-under { display: none; }
            @media (max-width: 640px) { .arg-bubble { display: none; } .arg-under { display: block; } }
            @media (prefers-reduced-motion: reduce) { .arg-pop, .arg-shake, .arg-anger, .arg-zoom, .arg-fly, .arg-note { animation: none; } }
          `}</style>
        </div>

        {/* On a phone the bubbles would cover the picture, so the words go underneath instead. */}
        {!finished && (
          <div className="arg-under mt-3 arg-paper" role="note">
            {beat.say && <span className="arg-name">{SPEAKER[beat.say.who].emoji} {SPEAKER[beat.say.who].name}</span>}
            {spoken}
          </div>
        )}
        <p className="sr-only" aria-live="polite">{spoken}</p>

        {!finished ? (
          <div className="mt-4 flex items-center justify-between gap-3">
            <button
              onClick={back}
              disabled={idx === 0}
              className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold disabled:opacity-30"
              style={{ backgroundColor: "rgba(255,255,255,0.1)", color: "#ffffff" }}
            >
              <ArrowLeft size={16} /> Back
            </button>
            {/* dots on a wide screen, a plain count on a phone where the dots would push the buttons off the edge */}
            <div className="hidden sm:flex items-center gap-1" aria-label={`Part ${idx + 1} of ${A.beats.length}`}>
              {A.beats.map((_, i) => (
                <span key={i} className="h-1.5 w-3 rounded-full" style={{ backgroundColor: i <= idx ? ACCENT : "rgba(255,255,255,0.15)" }} />
              ))}
            </div>
            <span className="sm:hidden text-xs font-semibold" style={{ color: "rgba(255,255,255,0.6)" }}>{idx + 1} of {A.beats.length}</span>
            <button onClick={next} className="flex items-center gap-2 px-5 py-2 rounded-xl font-bold" style={{ backgroundColor: ACCENT, color: "#ffffff" }}>
              {idx === last ? "Finish" : "Continue"} <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <div className="mt-5 rounded-3xl p-6 text-center shadow-2xl" style={{ backgroundColor: "rgba(255,255,255,0.05)", border: `1px solid ${ACCENT}66` }}>
            <h2 className="text-2xl font-bold mb-2" style={{ color: GOLD }}>{A.end.title}</h2>
            <p className="max-w-xl mx-auto mb-5 leading-relaxed" style={{ color: "rgba(255,255,255,0.85)", fontFamily: "Georgia, serif" }}>{A.end.text}</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/games/argonia/study" className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold hover:opacity-90" style={{ backgroundColor: ACCENT, color: "#ffffff" }}>
                Next: The King's Study <ArrowRight size={18} />
              </Link>
              <Link to="/games" className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-semibold hover:opacity-90" style={{ backgroundColor: "rgba(255,255,255,0.1)", color: "#ffffff" }}>
                <ArrowLeft size={18} /> Back to games
              </Link>
              <button onClick={replay} className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-semibold hover:opacity-90" style={{ backgroundColor: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.8)" }}>
                <RotateCcw size={18} /> Watch again
              </button>
            </div>
          </div>
        )}
      </div>
    </Shell>
  );
}
