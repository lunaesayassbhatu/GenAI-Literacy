import { useState, useRef, useEffect, type ReactNode } from "react";
import { onOpenAskWave, useAskWaveHostPresent } from "./askWaveBridge";
import { motion } from "motion/react";
import { MessageCircle, Send } from "lucide-react";
import { GuideMascot } from "./GuideMascot";
import { useTheme } from "../utils/themeContext";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "./ui/sheet";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const WELCOME_MESSAGE: ChatMessage = {
  role: "assistant",
  content: "**Wave** is our chatbot. It answers questions about GenAI and helps learners as they go through the resource.\n\nHey there, I'm **Wave**! 🌊 So happy you stopped by!\n\nAsk me anything about generative AI:\n- ✨ how it works\n- 📝 writing great prompts\n- ⚖️ AI ethics & academic integrity\n\nWhat are you curious about?",
};

// Tiny, safe markdown renderer (**bold**, *italic*, "- " bullets). It builds React
// elements instead of injecting HTML, so model output can never inject markup.
function renderInline(text: string, key: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={`${key}-${i}`} style={{ fontWeight: 700 }}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={`${key}-${i}`}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

function RichText({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let bullets: string[] = [];
  const flush = (k: number) => {
    if (bullets.length === 0) return;
    blocks.push(
      <ul key={`ul-${k}`} className="space-y-1 my-1.5 pl-1">
        {bullets.map((b, i) => (
          <li key={i} className="flex gap-2">
            <span aria-hidden>•</span>
            <span>{renderInline(b, `li-${k}-${i}`)}</span>
          </li>
        ))}
      </ul>
    );
    bullets = [];
  };
  lines.forEach((line, i) => {
    const m = line.match(/^\s*[-*•]\s+(.*)$/);
    if (m) {
      bullets.push(m[1]);
      return;
    }
    flush(i);
    if (line.trim() === "") return;
    blocks.push(<p key={`p-${i}`} className="my-1.5">{renderInline(line, `p-${i}`)}</p>);
  });
  flush(lines.length);
  return <>{blocks}</>;
}

// v2: the default spot moved from bottom-left to bottom-right, so older saved drag positions are ignored.
const POSITION_KEY = "asu_genai_ask_wave_pos_v2";
const DRAG_THRESHOLD = 5; // px of movement before a press counts as a drag, not a click

export function AskWaveChat() {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const hostPresent = useAskWaveHostPresent();

  // The module mascot (or anything else) can open the chat through this event.
  useEffect(() => onOpenAskWave(() => setOpen(true)), []);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Draggable position — null means "use the default bottom-right CSS position" (just above the progress footer).
  const [pos, setPos] = useState<{ x: number; y: number } | null>(() => {
    try {
      const raw = localStorage.getItem(POSITION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dragState = useRef<{ startX: number; startY: number; originX: number; originY: number; dragged: boolean } | null>(null);
  const justDraggedRef = useRef(false);

  function handlePointerDown(e: React.PointerEvent<HTMLButtonElement>) {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragState.current = { startX: e.clientX, startY: e.clientY, originX: rect.left, originY: rect.top, dragged: false };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    const drag = dragState.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.dragged && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    drag.dragged = true;

    const rect = buttonRef.current?.getBoundingClientRect();
    const width = rect?.width ?? 150;
    const height = rect?.height ?? 48;
    const nextX = Math.min(Math.max(drag.originX + dx, 8), window.innerWidth - width - 8);
    const nextY = Math.min(Math.max(drag.originY + dy, 8), window.innerHeight - height - 8);
    setPos({ x: nextX, y: nextY });
  }

  function handlePointerUp() {
    const drag = dragState.current;
    if (drag?.dragged) {
      justDraggedRef.current = true;
      setPos((current) => {
        if (current) {
          try { localStorage.setItem(POSITION_KEY, JSON.stringify(current)); } catch { /* ignore */ }
        }
        return current;
      });
    }
    dragState.current = null;
  }

  function handleButtonClick() {
    if (justDraggedRef.current) {
      justDraggedRef.current = false;
      return;
    }
    setOpen(true);
  }

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage() {
    const text = input.trim();
    if (!text || loading) return;

    const nextMessages = [...messages, { role: "user" as const, content: text }];
    setMessages(nextMessages);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Something went wrong. Please try again.");
      }
      setMessages([...nextMessages, { role: "assistant", content: data.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <>
      {!hostPresent && (
      <motion.button
        ref={buttonRef}
        type="button"
        onClick={handleButtonClick}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        whileHover={{ scale: 1.05 }}
        className={pos ? "group fixed z-50 flex items-center rounded-full p-2 shadow-lg" : "group fixed bottom-14 right-4 z-50 flex items-center rounded-full p-2 shadow-lg"}
        style={{
          backgroundColor: colors.cardBackground,
          border: `2px solid ${colors.accentGold}`,
          touchAction: "none",
          cursor: "grab",
          ...(pos ? { left: pos.x, top: pos.y, bottom: "auto" } : {}),
        }}
        aria-label="Ask Wave — click to open, drag to move"
        title="Click to open — drag to move"
      >
        <GuideMascot size={40} animate={false} />
        {/* Just Wave's face until you point at it (or tab to it), so it covers as little of the page as possible. */}
        <span
          className="text-sm font-semibold flex items-center gap-1 overflow-hidden whitespace-nowrap max-w-0 opacity-0 transition-all duration-200 group-hover:max-w-[9rem] group-hover:opacity-100 group-hover:px-2 group-focus-visible:max-w-[9rem] group-focus-visible:opacity-100 group-focus-visible:px-2"
          style={{ color: colors.textPrimary }}
        >
          <MessageCircle size={16} />
          Ask Wave
        </span>
      </motion.button>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          className="flex flex-col p-0"
          style={{ backgroundColor: colors.background, borderColor: colors.cardBorder }}
        >
          <SheetHeader style={{ borderBottom: `1px solid ${colors.cardBorder}` }}>
            <div className="flex items-center gap-3">
              <GuideMascot size={36} animate={false} />
              <div>
                <SheetTitle style={{ color: colors.textPrimary }}>Ask Wave</SheetTitle>
                <SheetDescription style={{ color: colors.textSecondary }}>
                  Your GenAI literacy guide
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {messages.map((m, i) => (
              <div
                key={i}
                className="max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed"
                style={
                  m.role === "user"
                    ? {
                        marginLeft: "auto",
                        backgroundColor: colors.accentMaroon,
                        color: "#FFFFFF",
                      }
                    : {
                        backgroundColor: colors.cardBackground,
                        border: `1px solid ${colors.cardBorder}`,
                        color: colors.textPrimary,
                      }
                }
              >
                {m.role === "assistant" ? <RichText text={m.content} /> : m.content}
              </div>
            ))}
            {loading && (
              <div
                className="max-w-[85%] rounded-2xl px-3 py-2 text-sm"
                style={{
                  backgroundColor: colors.cardBackground,
                  border: `1px solid ${colors.cardBorder}`,
                  color: colors.textSecondary,
                }}
              >
                Wave is splashing up an answer... 🌊
              </div>
            )}
            {error && (
              <div className="text-xs px-3" style={{ color: colors.accentPink }}>
                {error}
              </div>
            )}
          </div>

          <div className="p-3 flex items-center gap-2" style={{ borderTop: `1px solid ${colors.cardBorder}` }}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about GenAI..."
              disabled={loading}
              className="flex-1 rounded-full px-4 py-2 text-sm outline-none"
              style={{
                backgroundColor: colors.cardBackground,
                border: `1px solid ${colors.cardBorder}`,
                color: colors.textPrimary,
              }}
            />
            <button
              type="button"
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              className="rounded-full p-2 disabled:opacity-50"
              style={{ backgroundColor: colors.accentTeal, color: "#FFFFFF" }}
              aria-label="Send"
            >
              <Send size={18} />
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
