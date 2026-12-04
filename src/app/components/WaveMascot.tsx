import { motion, AnimatePresence } from "motion/react";
import { useEffect, useState } from "react";
import { X, MessageCircle } from "lucide-react";
import { openAskWave, registerAskWaveHost } from "./askWaveBridge";
import { GuideMascot } from "./GuideMascot";
import { useTheme } from "../utils/themeContext";

type MoodType = "default" | "thinking" | "celebrate" | "hint" | "spin";

interface WaveMascotProps {
  message: string;
  mood?: MoodType;
  onAnimationComplete?: () => void;
  actionLabel?: string;
  onActionClick?: () => void;
  compactHintMode?: boolean;
  /** Incremented by the caller each time XP is awarded, so the message
   *  bubble can force itself open even in compact hint mode. */
  xpAwardTick?: number;
  /** Identifies the current step/question. Passed so the bubble resets to
   *  its default open/collapsed state on every step change — otherwise a
   *  bubble the user manually opened stays open into the next step if that
   *  step also has hints (compactHintMode never flips, so it never re-syncs),
   *  overlapping that step's content. */
  stepKey?: string | number;
}

export function WaveMascot({
  message,
  mood = "default",
  onAnimationComplete,
  actionLabel,
  onActionClick,
  compactHintMode = false,
  xpAwardTick,
  stepKey
}: WaveMascotProps) {
  const { colors } = useTheme();
  const [currentMood, setCurrentMood] = useState<MoodType>(mood);
  const [showSparkles, setShowSparkles] = useState(false);
  const [isBubbleOpen, setIsBubbleOpen] = useState(!compactHintMode);

  useEffect(() => {
    setCurrentMood(mood);

    if (mood === "celebrate") {
      setShowSparkles(true);
      setTimeout(() => setShowSparkles(false), 1000);
    }
  }, [mood]);

  useEffect(() => {
    setIsBubbleOpen(!compactHintMode);
  }, [compactHintMode, stepKey]);

  // A new message from Wave opens the bubble; it then tucks itself away so it never sits over the
  // answers for long. Click Wave (or the chat button) to bring it back.
  useEffect(() => {
    if (!compactHintMode) setIsBubbleOpen(true);
  }, [message]);

  useEffect(() => {
    if (!isBubbleOpen || compactHintMode) return;
    const timer = setTimeout(() => setIsBubbleOpen(false), 5000);
    return () => clearTimeout(timer);
  }, [isBubbleOpen, message, compactHintMode]);

  // Even on steps with hints (which collapse the bubble to a "Need a hint?"
  // pill), pop the message open whenever XP is awarded so the amount is
  // actually visible, then let it collapse back down.
  useEffect(() => {
    if (!xpAwardTick) return;
    setIsBubbleOpen(true);
    if (compactHintMode) {
      const timer = setTimeout(() => setIsBubbleOpen(false), 4000);
      return () => clearTimeout(timer);
    }
  }, [xpAwardTick]);

  // Animation variants based on mood
  const getMoodAnimation = () => {
    switch (currentMood) {
      case "thinking":
        return {
          rotate: [-5, 5, -5, 0],
          transition: { duration: 0.8, times: [0, 0.3, 0.6, 1] }
        };
      case "celebrate":
        return {
          y: [0, -20, 0, -10, 0],
          scale: [1, 1.1, 1, 1.05, 1],
          rotate: [0, -10, 10, -5, 0],
          transition: { duration: 1, times: [0, 0.2, 0.4, 0.7, 1] }
        };
      case "hint":
        return {
          x: [0, -5, 5, -5, 5, 0],
          transition: { duration: 0.6 }
        };
      case "spin":
        return {
          rotate: [0, 360],
          scale: [1, 1.2, 1],
          transition: { duration: 1, times: [0, 0.5, 1] }
        };
      default:
        return {};
    }
  };

  // Border glow color based on mood
  const getBorderColor = () => {
    switch (currentMood) {
      case "celebrate":
      case "spin":
        return "#FFC627";
      case "hint":
        return "#4AB7C4";
      default:
        return "#FFC627";
    }
  };

  // While this mascot is on screen it is the Ask Wave entry, so the separate floating pill hides.
  useEffect(() => registerAskWaveHost(), []);

  return (
    // The wrapper lets clicks pass through, so the empty space around Wave never blocks the Next button or the page.
    // Only the bubble, Wave and the chat button catch clicks.
    <div className="fixed bottom-28 right-3 sm:bottom-12 sm:right-6 z-50 flex flex-col items-end gap-3 pointer-events-none">
      {/* Speech Bubble */}
      <AnimatePresence mode="wait">
        {isBubbleOpen ? (
          <motion.div
            key={message}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="max-w-[calc(100vw-1.5rem)] sm:max-w-xs px-4 py-3 rounded-2xl shadow-lg relative pointer-events-auto"
            style={{
              backgroundColor: colors.cardBackground,
              border: `2px solid ${getBorderColor()}`,
              boxShadow: currentMood === "celebrate" || currentMood === "hint"
                ? `0 0 20px ${getBorderColor()}40`
                : 'none',
              cursor: compactHintMode ? "pointer" : "default"
            }}
            onClick={() => {
              if (compactHintMode) setIsBubbleOpen(false);
            }}
          >
            <button
              type="button"
              aria-label="Dismiss message"
              onClick={(e) => {
                e.stopPropagation();
                setIsBubbleOpen(false);
              }}
              className="absolute top-2 right-2 p-1 rounded-full transition-opacity hover:opacity-70"
              style={{ color: colors.textSecondary }}
            >
              <X size={14} />
            </button>
            <div className="text-xs font-bold mb-1 tracking-wider pr-4" style={{ color: colors.accentGoldText }}>
              Wave - Your Guide
            </div>
            <div className="text-sm leading-relaxed whitespace-pre-line pr-4" style={{ color: colors.textPrimary }}>
              {message}
            </div>
            {!compactHintMode && actionLabel && onActionClick && (
              <button
                type="button"
                onClick={onActionClick}
                className="mt-3 px-3 py-1.5 rounded-full text-xs font-semibold transition-all hover:scale-105"
                style={{
                  color: '#FFFFFF',
                  backgroundColor: colors.accentTeal
                }}
              >
                {actionLabel}
              </button>
            )}
            {compactHintMode && actionLabel && onActionClick && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onActionClick();
                }}
                className="mt-3 px-3 py-1.5 rounded-full text-xs font-semibold transition-all hover:scale-105"
                style={{
                  color: '#FFFFFF',
                  backgroundColor: colors.accentTeal
                }}
              >
                {actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openAskWave();
              }}
              className="mt-3 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all hover:scale-105"
              style={{ color: colors.accentGoldText, border: `1px solid ${colors.accentGold}`, backgroundColor: "transparent" }}
            >
              <MessageCircle size={14} />
              Ask Wave a question
            </button>
            {compactHintMode && (
              <div className="mt-2 text-[11px] font-semibold" style={{ color: colors.accentGoldText }}>
                Click to close
              </div>
            )}
            {/* Speech bubble pointer */}
            <div
              className="absolute -bottom-2 right-[76px] w-4 h-4 transform rotate-45"
              style={{
                backgroundColor: colors.cardBackground,
                borderRight: `2px solid ${getBorderColor()}`,
                borderBottom: `2px solid ${getBorderColor()}`
              }}
            />
          </motion.div>
        ) : (
          compactHintMode && actionLabel && onActionClick && (
            <motion.button
              key={`hint-pill-${actionLabel}`}
              type="button"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              onClick={() => {
                onActionClick();
                setIsBubbleOpen(true);
              }}
              className="px-3 py-2 rounded-full text-xs font-semibold shadow-lg transition-all hover:scale-105 pointer-events-auto"
              style={{
                color: '#FFFFFF',
                backgroundColor: colors.accentTeal,
                border: '1px solid rgba(255,255,255,0.25)'
              }}
            >
              {actionLabel}
            </motion.button>
          )
        )}
      </AnimatePresence>

      {/* Wave, with the chat button beside it (not on top of it) */}
      <div className="flex items-center gap-3 pointer-events-auto">
      <div className="relative">
        {/* Sparkles for celebration */}
        <AnimatePresence>
          {showSparkles && (
            <>
              {[...Array(6)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 1, scale: 0, x: 0, y: 0 }}
                  animate={{
                    opacity: 0,
                    scale: 1,
                    x: Math.cos((i * Math.PI) / 3) * 30,
                    y: Math.sin((i * Math.PI) / 3) * 30
                  }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.8 }}
                  className="absolute top-1/2 left-1/2 text-2xl pointer-events-none"
                  style={{ transformOrigin: 'center' }}
                >
                  ✨
                </motion.div>
              ))}
            </>
          )}
        </AnimatePresence>

        <motion.div
          animate={getMoodAnimation()}
          onAnimationComplete={() => {
            if (currentMood !== "default" && onAnimationComplete) {
              onAnimationComplete();
            }
          }}
          onClick={() => {
            if (!isBubbleOpen) setIsBubbleOpen(true);
          }}
          style={{ cursor: isBubbleOpen ? "default" : "pointer" }}
          title={isBubbleOpen ? undefined : "Show Wave's message"}
        >
          <GuideMascot
            size={64}
            animate={currentMood === "default"}
            expression={
              currentMood === "celebrate" ? "celebrate"
              : currentMood === "hint" ? "hint"
              : "default"
            }
          />
        </motion.div>
      </div>
      {/* Chat button: opens Ask Wave straight from here */}
      <button
        type="button"
        aria-label="Ask Wave a question"
        title="Ask Wave a question"
        onClick={openAskWave}
        className="w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-110"
        style={{ backgroundColor: colors.accentGold, color: "#3A0A1A", border: "2px solid #fff" }}
      >
        <MessageCircle size={18} />
      </button>
      </div>
    </div>
  );
}
