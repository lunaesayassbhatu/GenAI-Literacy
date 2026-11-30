import { useEffect, useState, type CSSProperties } from "react";
import { useNavigate } from "react-router-dom";
import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { getUserData } from "../../utils/userData";
import { INTRO_SCENES, type IntroBubble } from "../../data/argoniaIntro";
import { ArgoniaPortrait } from "./ArgoniaPortrait";
import { Shell, GOLD } from "./ArgoniaShared";

// The story intro: a short animated opening made only from the team's existing pictures (slow pans and zooms,
// parchment cards and speech bubbles). All the words live in data/argoniaIntro.ts. There is no sound.

const INK = "#3b2a14";
const PAPER_NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2'/><feColorMatrix values='0 0 0 0 0.45 0 0 0 0 0.33 0 0 0 0 0.15 0 0 0 0.16 0'/></filter><rect width='260' height='260' filter='url(%23n)'/></svg>\")";
const PAPER: CSSProperties = {
  backgroundColor: "#efdfb7",
  backgroundImage: `${PAPER_NOISE}, radial-gradient(circle at 50% 40%, #f6ead0 0%, #e6d3a3 100%)`,
};

function Flourish({ flip = false }: { flip?: boolean }) {
  return (
    <svg width="64" height="34" viewBox="0 0 64 34" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" style={{ transform: flip ? "scaleX(-1)" : undefined, flexShrink: 0 }}>
      <path d="M4 17 H34" />
      <path d="M34 17 C 44 2, 62 6, 58 18 C 55 28, 42 26, 43 18 C 44 12, 52 12, 52 17" />
    </svg>
  );
}

function Bubble({ bubble, player }: { bubble: IntroBubble; player: string }) {
  return (
    <div className="absolute left-[4%] right-[4%] bottom-[6%] flex items-end gap-3" style={{ animation: "introRise 650ms ease 450ms both" }}>
      {bubble.portrait && (
        <div className="flex-shrink-0 hidden sm:block">
          <ArgoniaPortrait src={bubble.portrait} alt={bubble.who} width={74} height={92} />
        </div>
      )}
      <div className="relative rounded-2xl px-5 py-3 shadow-2xl max-w-3xl" style={{ ...PAPER, color: INK, border: "2px solid #b99a55" }}>
        <div className="text-[10px] sm:text-xs font-extrabold tracking-widest uppercase mb-1" style={{ color: "#8b1a2e" }}>{bubble.who}</div>
        <p style={{ fontFamily: "Georgia, serif", fontSize: "clamp(13px, 1.9vw, 20px)", lineHeight: 1.45 }}>
          {(() => {
            const line = bubble.text.replace("{player}", player);
            return line.charAt(0).toUpperCase() + line.slice(1);
          })()}
        </p>
      </div>
    </div>
  );
}

export function ArgoniaIntro({ onDone }: { onDone: () => void }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(true);

  const scene = INTRO_SCENES[index];
  const last = INTRO_SCENES.length - 1;
  const timed = scene.ms > 0;
  const player = getUserData()?.username || "friend";

  const go = (i: number) => {
    setIndex(Math.min(Math.max(i, 0), last));
    setElapsed(0);
  };

  useEffect(() => {
    if (!playing || !timed) return;
    const id = setInterval(() => setElapsed((e) => e + 100), 100);
    return () => clearInterval(id);
  }, [playing, timed, index]);

  useEffect(() => {
    if (timed && elapsed >= scene.ms && index < last) go(index + 1);
  }, [elapsed]); // eslint-disable-line react-hooks/exhaustive-deps

  const running: CSSProperties["animationPlayState"] = playing ? "running" : "paused";

  return (
    <div>
      <style>{`
        @keyframes introZoom { from { transform: scale(var(--z0)); } to { transform: scale(var(--z1)); } }
        @keyframes introFade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes introRise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes introSlide { from { opacity: 0; transform: translateY(46px); } to { opacity: 1; transform: translateY(0); } }
        .intro-frame { aspect-ratio: 16 / 9; }
        @media (max-width: 639px) {
          .intro-frame { aspect-ratio: 4 / 5; }
          .intro-cast { gap: 2% !important; padding-left: 2% !important; padding-right: 2% !important; }
          .intro-cast-img { height: 46% !important; }
        }
        @media (prefers-reduced-motion: reduce) { .intro-anim { animation: none !important; } }
      `}</style>

      <div
        className="intro-frame relative w-full overflow-hidden rounded-2xl shadow-2xl"
        style={{ backgroundColor: "#120a1f", border: `2px solid ${GOLD}` }}
        role="region"
        aria-label="Argonia story intro"
      >
        <div key={index} className="absolute inset-0 intro-anim" style={{ animation: reduce ? "none" : "introFade 700ms ease both", animationPlayState: running }}>
          {scene.kind === "photo" && (
            <>
              <img
                src={scene.image}
                alt={scene.alt}
                draggable={false}
                className="absolute inset-0 w-full h-full select-none intro-anim"
                style={
                  {
                    objectFit: "cover",
                    objectPosition: scene.position,
                    transformOrigin: scene.origin,
                    "--z0": scene.zoom[0],
                    "--z1": reduce ? scene.zoom[0] : scene.zoom[1],
                    animation: reduce ? "none" : `introZoom ${scene.ms}ms linear forwards`,
                    animationPlayState: running,
                    transform: reduce ? `scale(${scene.zoom[0]})` : undefined,
                  } as CSSProperties
                }
              />
              <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(10,5,15,0.72), rgba(10,5,15,0) 48%)" }} />
              {scene.caption && (
                <div className="absolute left-0 right-0 bottom-[8%] flex justify-center px-4 intro-anim" style={{ animation: "introRise 700ms ease 500ms both", animationPlayState: running }}>
                  <div className="text-center rounded-2xl px-8 py-4 shadow-2xl" style={{ ...PAPER, color: INK, border: "2px solid #b99a55" }}>
                    <div style={{ fontFamily: "Georgia, serif", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", fontSize: "clamp(16px, 3vw, 30px)" }}>{scene.caption.title}</div>
                    {scene.caption.sub && <div style={{ fontFamily: "Georgia, serif", fontStyle: "italic", fontSize: "clamp(12px, 1.7vw, 18px)" }}>{scene.caption.sub}</div>}
                  </div>
                </div>
              )}
              {scene.bubble && <Bubble bubble={scene.bubble} player={player} />}
            </>
          )}

          {scene.kind === "card" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-6" style={PAPER}>
              <div className="flex items-center gap-3 sm:gap-6">
                <Flourish />
                <div className="text-center" style={{ color: INK, fontFamily: "Georgia, serif", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", fontSize: "clamp(18px, 4vw, 40px)", lineHeight: 1.25 }}>
                  {scene.lines.map((l) => (
                    <div key={l}>{l}</div>
                  ))}
                </div>
                <Flourish flip />
              </div>
              {scene.final && (
                <button
                  onClick={onDone}
                  className="px-7 py-3 rounded-xl font-bold hover:scale-105 transition-transform"
                  style={{ backgroundColor: "#8b1a2e", color: "#ffffff", fontSize: "clamp(14px, 1.8vw, 18px)" }}
                >
                  Start in the King's Study →
                </button>
              )}
            </div>
          )}

          {scene.kind === "cast" && (
            <>
              <img src={scene.backdrop} alt="" draggable={false} className="absolute inset-0 w-full h-full" style={{ objectFit: "cover", objectPosition: "50% 40%", filter: "blur(5px) brightness(0.5)", transform: "scale(1.08)" }} />
              <div className="intro-cast absolute inset-0 flex items-end justify-center gap-[5%] px-[4%] pb-[4%]">
                {scene.members.map((m, i) => (
                  <div key={m.name} className="flex flex-col items-center justify-end intro-anim" style={{ height: "92%", animation: `introSlide 700ms ease ${i * 350}ms both`, animationPlayState: running }}>
                    <img src={m.image} alt={m.alt} draggable={false} className="intro-cast-img" style={{ height: "78%", width: "auto", filter: "drop-shadow(0 8px 14px rgba(0,0,0,0.55))" }} />
                    <div className="mt-2 text-center rounded-lg px-3 py-1.5" style={{ ...PAPER, color: INK, border: "2px solid #b99a55" }}>
                      <div style={{ fontFamily: "Georgia, serif", fontWeight: 800, fontSize: "clamp(12px, 1.6vw, 17px)" }}>{m.name}</div>
                      <div style={{ fontFamily: "Georgia, serif", fontStyle: "italic", fontSize: "clamp(10px, 1.2vw, 13px)" }}>{m.note}</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="mt-3 flex items-center gap-3">
        <div className="flex flex-1 gap-1.5" aria-label={`Scene ${index + 1} of ${INTRO_SCENES.length}`}>
          {INTRO_SCENES.map((s, i) => (
            <button
              key={i}
              onClick={() => go(i)}
              aria-label={`Go to scene ${i + 1}`}
              className="h-2 flex-1 rounded-full overflow-hidden"
              style={{ backgroundColor: "rgba(255,255,255,0.15)" }}
            >
              <span
                className="block h-full"
                style={{ backgroundColor: GOLD, width: i < index ? "100%" : i === index ? `${s.ms ? Math.min(100, (elapsed / s.ms) * 100) : 100}%` : "0%" }}
              />
            </button>
          ))}
        </div>
        <button onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous scene" className="p-2 rounded-lg disabled:opacity-30" style={{ backgroundColor: "rgba(255,255,255,0.1)", color: "#fff" }}>
          <SkipBack size={18} />
        </button>
        {timed && (
          <button onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause" : "Play"} className="p-2 rounded-lg" style={{ backgroundColor: "rgba(255,255,255,0.1)", color: "#fff" }}>
            {playing ? <Pause size={18} /> : <Play size={18} />}
          </button>
        )}
        <button onClick={() => go(index + 1)} disabled={index === last} aria-label="Next scene" className="p-2 rounded-lg disabled:opacity-30" style={{ backgroundColor: "rgba(255,255,255,0.1)", color: "#fff" }}>
          <SkipForward size={18} />
        </button>
        <button onClick={onDone} className="px-3 py-2 rounded-lg text-sm font-semibold" style={{ backgroundColor: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.8)" }}>
          Skip intro
        </button>
      </div>
    </div>
  );
}

export function ArgoniaIntroGame() {
  const navigate = useNavigate();
  return (
    <Shell title="Argonia" subtitle="The story so far" wave="" showWave={false}>
      <div className="max-w-4xl mx-auto">
        <ArgoniaIntro onDone={() => navigate("/games/argonia/study")} />
      </div>
    </Shell>
  );
}
