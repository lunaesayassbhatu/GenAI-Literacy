import { useEffect, useState } from "react";
import { GuideMascot } from "./GuideMascot";
import { motion, AnimatePresence } from "motion/react";
import { useTheme } from "../utils/themeContext";

interface FloatingWaveProps {
  message: string;
  expression?: "default" | "celebrate" | "hint";
  show?: boolean;
}

// How long Wave's speech bubble stays up before it tucks away and leaves only the small guide.
const BUBBLE_SECONDS = 6;

/**
 * Wave, the guide, in the bottom-left corner of the games (the Continue and Next buttons are on the right). It never takes a
 * click: the whole thing lets clicks pass straight through, so it can't block a button that sits underneath it. The speech bubble also tucks itself away after a
 * few seconds so it doesn't cover the page for long.
 */
export function FloatingWave({ message, expression = "default", show = true }: FloatingWaveProps) {
  const { colors } = useTheme();
  const [bubbleOpen, setBubbleOpen] = useState(true);

  // A new message brings the bubble back; it then tucks away on its own.
  useEffect(() => {
    setBubbleOpen(true);
    const timer = setTimeout(() => setBubbleOpen(false), BUBBLE_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="fixed bottom-3 left-3 z-50 pointer-events-none"
        >
          {/* Speech Bubble */}
          <AnimatePresence>
            {bubbleOpen && (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="mb-2 relative"
              >
                <div
                  className="rounded-xl p-4 shadow-lg border max-w-xs"
                  style={{
                    backgroundColor: colors.cardBackground,
                    borderColor: colors.cardBorder
                  }}
                >
                  <div className="text-xs mb-2 uppercase tracking-wider" style={{ color: colors.accentGoldText }}>
                    WAVE • your guide
                  </div>
                  <p className="text-sm" style={{ color: colors.textPrimary }}>
                    {message}
                  </p>
                </div>
                {/* Triangle pointer */}
                <div
                  className="absolute left-10 -bottom-2 transform -translate-x-1/2"
                  style={{
                    width: 0,
                    height: 0,
                    borderLeft: "8px solid transparent",
                    borderRight: "8px solid transparent",
                    borderTop: "8px solid rgba(255,198,39,0.13)"
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Wave, drawn as the animal the learner picked */}
          <div className="flex justify-start pl-4">
            <GuideMascot size={72} expression={expression} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
