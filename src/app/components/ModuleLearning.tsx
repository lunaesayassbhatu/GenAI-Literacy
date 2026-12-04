import { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, Zap, ArrowRight, CheckCircle2, X as XIcon } from "lucide-react";
import { WaveMascot } from "./WaveMascot";
import { CharacterMascot } from "./CharacterMascot";
import { PlayerAvatar } from "./PlayerAvatar";
import { useTheme } from "../utils/themeContext";
import { getUserData, updateUserData, awardBadge } from "../utils/userData";
import { getEquippedItemIds } from "../utils/itemsSystem";
import { MODULES } from "../utils/modulesData";
import { type Step, getStepsForModule, MODULE1_SECTION1_VARIANT_COUNT } from "../utils/moduleStepsData";
import {
  loadModuleProgress,
  saveModuleProgress,
  advanceVariantCounter,
  getModuleXP,
  setModuleXP,
  getCommittedModuleXP,
  setCommittedModuleXP,
  markModuleEverCompleted
} from "../utils/moduleProgress";
import { GuideMascot } from "./GuideMascot";
import type { CharacterId } from "../utils/userData";
import { getCharacterInfo } from "../data/charactersData";
import { GuideWaveIntro, hasSeenGuideWaveIntro } from "./GuideWaveIntro";
import { WebMapStep } from "./WebMapStep";
import { ProcessStep, FrameworkTableStep } from "./ConceptVisuals";
import { VideoStep } from "./VideoStep";
import { SourceMagnifier } from "./SourceMagnifier";

type WaveMood = "default" | "thinking" | "celebrate" | "hint" | "spin";

function normalizeHintText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim();
}

/** Message text as HTML: *word* is italic and [label](url) is a link that opens in a new tab. */
function richText(text: string, withLinks = true): string {
  const linked = text.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
    withLinks ? '<a href="$2" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;font-weight:700">$1</a>' : "$1"
  );
  return linked.replace(/\*(.*?)\*/g, '<em>$1</em>');
}

/** Detects which recurring persona (if any) a message is telling a real-world story about. */
function detectStoryCharacter(text: string): CharacterId | null {
  if (/\bAisha\b/.test(text)) return "aisha";
  if (/\bDev\b/.test(text)) return "dev";
  if (/\bJordan\b/.test(text)) return "jordan";
  return null;
}

/** Bolds and colors the character's name wherever it appears in a story. */
function highlightCharacterName(html: string, character: CharacterId | null): string {
  if (!character) return html;
  const info = getCharacterInfo(character);
  return html.replace(
    new RegExp(`\b${info.name}\b`, "g"),
    `<strong style="color:${info.color}">${info.name}</strong>`
  );
}

/** Labelled card introducing the character behind a scenario / real-world example. */
function StoryHeader({ character, label, size = 34 }: { character: CharacterId; label: string; size?: number }) {
  const info = getCharacterInfo(character);
  return (
    <div className="flex items-center gap-3 mb-3">
      <CharacterMascot character={character} variant="portrait" size={size} animate={false} />
      <div className="min-w-0">
        <span
          className="inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-widest"
          style={{ backgroundColor: info.color, color: "#0D0508" }}
        >
          {label}
        </span>
        <div className="text-sm font-bold leading-tight mt-1" style={{ color: info.color }}>
          {info.name} <span className="font-normal opacity-90">· {info.tagline}</span>
        </div>
      </div>
    </div>
  );
}

/** Question heading; when it's about a recurring character it becomes a highlighted scenario card. */
function QuestionHeading({ question, colors }: { question: string; colors: any }) {
  const character = detectStoryCharacter(question);
  if (!character) {
    return <h3 className="text-xl font-bold" style={{ color: colors.textPrimary }}>{question}</h3>;
  }
  const info = getCharacterInfo(character);
  return (
    <div className="rounded-2xl p-4 border-2" style={{ borderColor: info.color, backgroundColor: `${info.color}1A` }}>
      <StoryHeader character={character} label="🎭 SCENARIO" size={40} />
      <h3 className="text-xl font-bold" style={{ color: colors.textPrimary }}>{question}</h3>
    </div>
  );
}

function buildKnowledgeCheckHints(data: any): string[] {
  const options = Array.isArray(data?.options) ? data.options : [];
  const wrongOptionTexts = options
    .filter((option: any) => !option?.correct)
    .map((option: any) => normalizeHintText(option?.text));

  const eliminationSignals: string[] = [];
  if (wrongOptionTexts.some((text: string) => /internet|search|google|web/i.test(text))) {
    eliminationSignals.push("internet searching");
  }
  if (wrongOptionTexts.some((text: string) => /database|wrote.*advance|prewritten|stored/i.test(text))) {
    eliminationSignals.push("database lookup");
  }
  if (wrongOptionTexts.some((text: string) => /remembered|memory|previous conversation/i.test(text))) {
    eliminationSignals.push("reusing old chats");
  }

  const eliminationHint = eliminationSignals.length
    ? `Skip choices about ${eliminationSignals.join(", ")}.`
    : "Skip choices that say AI is just pulling an existing answer.";

  return [
    "Ask yourself: did AI create this answer, or just find it somewhere?",
    eliminationHint,
    "Pick the option about generating a new answer from learned patterns."
  ];
}

function buildScenarioHints(data: any): string[] {
  const choices = Array.isArray(data?.choices) ? data.choices : [];
  const idealChoiceText = normalizeHintText(
    choices.find((choice: any) => choice?.outcome === "ideal")?.text
  );

  const conceptHints: string[] = [];
  if (/verify|check|citation|source|fact/i.test(idealChoiceText)) {
    conceptHints.push("checking facts and sources");
  }
  if (/revise|edit|own words|understand|responsib/i.test(idealChoiceText)) {
    conceptHints.push("you making the final decision");
  }
  if (/brainstorm|draft|outline|starting point/i.test(idealChoiceText)) {
    conceptHints.push("using AI as support, not the final answer");
  }

  const conceptHint = conceptHints.length
    ? `Look for the choice about ${conceptHints.join(" and ")}.`
    : "Pick the choice where the student stays responsible.";

  return [
    "The best answer uses AI for help, but keeps responsibility with the student.",
    conceptHint,
    "Avoid any choice that blindly trusts AI or skips checking."
  ];
}

function buildDragDropHints(data: any): string[] {
  const tasks = Array.isArray(data?.tasks) ? data.tasks : [];
  const goodExamples = tasks
    .filter((task: any) => task?.category === "good")
    .map((task: any) => normalizeHintText(task?.text))
    .filter(Boolean)
    .slice(0, 2);
  const verifyExamples = tasks
    .filter((task: any) => task?.category === "verify")
    .map((task: any) => normalizeHintText(task?.text))
    .filter(Boolean)
    .slice(0, 2);

  return [
    "Use this rule: if it must be factually right or safe, put it in Always Verify.",
    goodExamples.length
      ? `Works Well includes tasks like ${goodExamples.join(" and ")}.`
      : "Works Well usually means brainstorming, drafting, and explaining.",
    verifyExamples.length
      ? `Always Verify includes tasks like ${verifyExamples.join(" and ")}.`
      : "Always Verify usually means citations, stats, and medical or legal topics."
  ];
}

function buildStepHints(step: Step): string[] {
  const customHints = Array.isArray((step.data as any)?.hints)
    ? (step.data as any).hints.map(normalizeHintText).filter(Boolean)
    : [];

  if (customHints.length > 0) return customHints;

  switch (step.type) {
    case "knowledge-check":
      return buildKnowledgeCheckHints(step.data);
    case "scenario":
      return buildScenarioHints(step.data);
    case "drag-drop":
      return buildDragDropHints(step.data);
    default:
      return [];
  }
}

// React Router keeps the same ModuleLearning instance alive when only the
// :moduleId param changes (e.g. "Continue to next module"), so every
// useState initializer below — step index, variant, XP — would otherwise
// carry over from the previous module instead of resetting. Keying on
// moduleId forces a full remount on every module switch.
export function ModuleLearning() {
  const { moduleId } = useParams();
  return <ModuleLearningInner key={moduleId} />;
}

function ModuleLearningInner() {
  const { moduleId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { colors } = useTheme();
  const userData = getUserData();
  const isReviewMode = searchParams.get("mode") === "review";

  const module = MODULES.find(m => m.id === moduleId);
  const nextModule = MODULES[MODULES.findIndex(m => m.id === moduleId) + 1] ?? null;

  // Determine which question variant to use for this run.
  // - Review mode: always use the saved variant — never advance the counter.
  // - Resuming mid-module: reuse the saved variant so the question doesn't change.
  // - Fresh start (first ever, or after completion): advance the counter to get the next variant.
  const [variantIndex] = useState<number>(() => {
    const saved = loadModuleProgress(moduleId ?? "");
    if (isReviewMode) {
      return saved?.questionVariant ?? 0;
    }
    const isCompleted = saved !== null && saved.stepIndex >= saved.totalSteps - 1;
    const isResuming = saved !== null && saved.stepIndex > 0 && !isCompleted;
    if (isResuming && saved.questionVariant !== undefined) {
      return saved.questionVariant;
    }
    return advanceVariantCounter(moduleId ?? "", MODULE1_SECTION1_VARIANT_COUNT);
  });

  // Stories and scenarios keep the cast they were written with (Aisha, Dev, Jordan and others), whichever
  // animal the learner picked for Wave. The animal only changes how Wave looks, never who the stories are about.
  const steps: Step[] = useMemo(
    () => getStepsForModule(moduleId ?? "", variantIndex),
    [moduleId, variantIndex]
  );

  // Resume from the last saved position, or start at 0
  const [currentStepIndex, setCurrentStepIndex] = useState(() => {
    const saved = loadModuleProgress(moduleId ?? "");
    // Don't resume on the completion step — restart the final step so they see it
    if (saved && saved.stepIndex < steps.length - 1) return saved.stepIndex;
    return 0;
  });
  const [xpEarned, setXpEarned] = useState(() =>
    isReviewMode ? 0 : getModuleXP(moduleId ?? "")
  );
  const xpEarnedRef = useRef(xpEarned);
  const [canProceed, setCanProceed] = useState(false);
  // Furthest page reached: pages before it are already done, so going back to them doesn't award XP twice.
  const furthestStepRef = useRef(currentStepIndex);
  const [waveMood, setWaveMood] = useState<WaveMood>("default");
  const [waveMessage, setWaveMessage] = useState("Questions about module content or quizzes? I'm your guy");
  const [hintClickCount, setHintClickCount] = useState(0);
  // First module a learner ever opens: blur the rest of the screen so Guide Wave stands out.
  const [showGuideIntro, setShowGuideIntro] = useState(() => !isReviewMode && !hasSeenGuideWaveIntro());
  const [showXpPopup, setShowXpPopup] = useState(false);
  const [xpPopupAmount, setXpPopupAmount] = useState(0);
  const [xpAwardTick, setXpAwardTick] = useState(0);
  const waveMessageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);


  const totalSteps = steps.length;
  const currentStep = steps[currentStepIndex];
  const progressPercentage = ((currentStepIndex + 1) / totalSteps) * 100;
  const stepHints = useMemo(() => buildStepHints(currentStep), [currentStep]);
  const hintActionLabel =
    stepHints.length === 0
      ? undefined
      : hintClickCount === 0
        ? "Need a hint?"
        : hintClickCount < stepHints.length
          ? "Another hint"
          : "Show hint again";

  // Keep ref in sync so the unmount cleanup always sees the latest value
  useEffect(() => { xpEarnedRef.current = xpEarned; }, [xpEarned]);

  // Commit any un-committed XP to userData when leaving the module early
  useEffect(() => {
    return () => {
      if (isReviewMode || !moduleId) return;
      const latestUserData = getUserData();
      if (!latestUserData) return;
      const committedXp = getCommittedModuleXP(moduleId);
      const xpDelta = xpEarnedRef.current - committedXp;
      if (xpDelta > 0) {
        updateUserData({ xp: Math.max(0, (latestUserData.xp || 0) + xpDelta) });
        setCommittedModuleXP(moduleId, xpEarnedRef.current);
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // Update Wave message based on step
    updateWaveForStep(currentStep);
    // Reset proceed state
    setCanProceed(
      currentStepIndex < furthestStepRef.current ||
      currentStep.type === "intro" || currentStep.type === "reading" || currentStep.type === "transition" || currentStep.type === "pros-cons" || currentStep.type === "web-map" || currentStep.type === "framework-table" || currentStep.type === "video"
    );
    setHintClickCount(0);
  }, [currentStepIndex]);

  useEffect(() => {
    return () => {
      if (waveMessageTimerRef.current) {
        clearTimeout(waveMessageTimerRef.current);
        waveMessageTimerRef.current = null;
      }
    };
  }, []);

  const updateWaveForStep = (step: Step) => {
    if (waveMessageTimerRef.current) {
      clearTimeout(waveMessageTimerRef.current);
      waveMessageTimerRef.current = null;
    }

    setWaveMood("thinking");
    
    waveMessageTimerRef.current = setTimeout(() => {
      waveMessageTimerRef.current = null;
      setWaveMood("default");
      
      switch (step.type) {
        case "intro":
          setWaveMessage("Questions about module content or quizzes? I'm your guy");
          break;
        case "reading":
          setWaveMessage("Take your time reading. Understanding this will help you use AI responsibly!");
          break;
        case "transition":
          setWaveMessage("Great progress! Let's move on to the next section.");
          break;
        case "scenario":
          setWaveMessage("Think carefully about what the right choice would be!");
          break;
        case "knowledge-check":
          setWaveMessage("Test your knowledge! Remember what you just learned.");
          break;
        case "drag-drop":
          setWaveMessage("Sort these carefully. Think about which tasks AI handles well!");
          break;
        case "ranking-check":
          setWaveMessage("Rank each one — there's no shortcut, think through what each task actually needs!");
          break;
        case "pros-cons":
          setWaveMessage("Here's a quick look at where GenAI shines, and where it doesn't.");
          break;
        case "web-map":
          setWaveMessage(step.data?.waveMessage ?? "Every one of these circles connects back to GenAI. Take a moment to look at how many there are!");
          break;
        case "process":
          setWaveMessage(step.data?.waveMessage ?? "Here are the main stages. Click each one to read about it!");
          break;
        case "framework-table":
          setWaveMessage("Take a look at the three main areas of GenAI literacy.");
          break;
        case "video":
          setWaveMessage("Here's a quick video. Press play, and take your time. It's only a couple of minutes!");
          break;
        case "completion":
          setWaveMessage("Amazing work! You've learned so much!");
          setWaveMood("spin");
          break;
      }
    }, 800);
  };

  const handleHintRequest = () => {
    if (stepHints.length === 0) return;

    if (waveMessageTimerRef.current) {
      clearTimeout(waveMessageTimerRef.current);
      waveMessageTimerRef.current = null;
    }

    setWaveMood("hint");
    if (hintClickCount >= stepHints.length) {
      const allHintsText = stepHints
        .map((hint, idx) => `${idx + 1}. ${hint}`)
        .join("\n");
      setWaveMessage(`All hints:\n${allHintsText}`);
      setHintClickCount(stepHints.length);
      return;
    }

    const hintIndex = Math.min(hintClickCount, stepHints.length - 1);
    setWaveMessage(stepHints[hintIndex]);
    setHintClickCount((prev) => Math.min(prev + 1, stepHints.length));
  };

  const handleNext = () => {
    if (currentStepIndex < steps.length - 1) {
      const next = currentStepIndex + 1;
      furthestStepRef.current = Math.max(furthestStepRef.current, next);
      saveModuleProgress(moduleId ?? "", furthestStepRef.current, steps.length, variantIndex);
      setCurrentStepIndex(next);
      setCanProceed(false);
    }
  };

  // Go back one page (e.g. from a question to the material before it). Saved progress is not reduced.
  const handleBack = () => {
    if (currentStepIndex > 0) setCurrentStepIndex(currentStepIndex - 1);
  };

  const finishModule = () => {
    const safeModuleId = moduleId ?? "";
    saveModuleProgress(safeModuleId, steps.length - 1, steps.length, variantIndex);
    markModuleEverCompleted(safeModuleId);
    awardBadge("first-module", "Module Complete", "Complete your first module", "📚");
  };

  const handleComplete = () => {
    finishModule();
    // Unmount effect will commit XP; navigate triggers unmount
    navigate("/learning-lab");
  };

  const handleCompleteAndGoToNext = () => {
    finishModule();
    if (nextModule) navigate(`/module/${nextModule.id}`);
  };

  const awardXP = (amount: number) => {
    if (isReviewMode || !moduleId) return;
    if (currentStepIndex < furthestStepRef.current) return; // revisiting a finished page: no second XP
    setXpEarned((prev) => {
      const next = prev + amount;
      setModuleXP(moduleId, next);
      return next;
    });
    setXpPopupAmount(amount);
    setShowXpPopup(true);
    setTimeout(() => setShowXpPopup(false), 2000);

    // State the exact amount in Wave's own message, not just the floating badge.
    if (waveMessageTimerRef.current) {
      clearTimeout(waveMessageTimerRef.current);
      waveMessageTimerRef.current = null;
    }
    setWaveMessage(`Nice! That's +${amount} XP.`);
    setXpAwardTick((prev) => prev + 1);
  };

  if (!module) {
    return <div>Module not found</div>;
  }

  // Build the list of steps the user has already seen (review mode only).
  // A step at index `idx` is considered seen when progress has advanced past it
  // (stepIndex > idx means they clicked Next off that step).
  // Includes concepts (wave-talk, reading) and questions (knowledge-check, scenario, drag-drop).
  // Excludes intro, transition, and completion since those don't carry reviewable content.
  const savedForReview = isReviewMode ? loadModuleProgress(moduleId ?? "") : null;
  const reviewContent: Array<{ step: Step; idx: number }> = savedForReview
    ? steps
        .map((step, idx) => ({ step, idx }))
        .filter(({ step, idx }) =>
          (step.type === "wave-talk" ||
           step.type === "reading" ||
           step.type === "web-map" ||
           step.type === "process" ||
           step.type === "framework-table" ||
           step.type === "video" ||
           step.type === "knowledge-check" ||
           step.type === "scenario" ||
           step.type === "drag-drop") &&
          savedForReview.stepIndex > idx
        )
    : [];

  // Wave-talk steps fill exactly one screen so the page never scrolls.
  const fitToScreen = !isReviewMode && currentStep.type === "wave-talk";

  return (
    <div
      className={fitToScreen ? "h-[calc(100vh-2.5rem)] overflow-hidden flex flex-col" : "min-h-screen"}
      style={{ backgroundColor: colors.background }}
    >
      {/* Module Nav Bar */}
      <nav
        className="sticky top-0 z-40 px-3 sm:px-6 py-3 sm:py-4 border-b"
        style={{
          backgroundColor: colors.background,
          borderColor: 'rgba(255,198,39,0.13)'
        }}
      >
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3 sm:gap-6">
          {/* Back Button */}
          <button
            onClick={() => navigate("/learning-lab")}
            aria-label="Back to Learning Lab"
            className="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg border transition-all hover:border-opacity-100 flex-shrink-0"
            style={{
              color: colors.textSecondary,
              borderColor: 'rgba(122,90,98,0.5)'
            }}
          >
            <ArrowLeft size={18} />
            <span className="text-sm font-medium hidden sm:inline">Dashboard</span>
          </button>

          {/* Module Info & Progress */}
          <div className="flex-1 min-w-0 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <span className="text-sm font-medium truncate" style={{ color: colors.textPrimary }}>
                  {module.name}
                </span>
                <span className="hidden sm:inline" style={{ color: colors.textSecondary }}>·</span>
                <span className="text-sm hidden sm:inline" style={{ color: isReviewMode ? colors.accentTeal : colors.textSecondary }}>
                  {isReviewMode
                    ? "Review"
                    : currentStep.type !== "intro" && currentStep.type !== "completion"
                      ? "Learning"
                      : currentStep.type === "intro" ? "Introduction" : "Complete"}
                </span>
              </div>
              <span className="text-sm font-mono flex-shrink-0" style={{ color: colors.textSecondary }}>
                {isReviewMode
                  ? `${reviewContent.length} item${reviewContent.length !== 1 ? "s" : ""}`
                  : `${currentStepIndex + 1} / ${totalSteps}`}
              </span>
            </div>
            {/* Progress Bar */}
            <div
              className="h-1 rounded-full overflow-hidden"
              style={{ backgroundColor: 'rgba(139,26,46,0.3)' }}
            >
              <motion.div
                className="h-full"
                style={{
                  background: 'linear-gradient(90deg, #8B1A2E 0%, #FFC627 100%)'
                }}
                initial={{ width: 0 }}
                animate={{ width: `${progressPercentage}%` }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              />
            </div>
          </div>

          {/* XP Display */}
          <div
            className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 rounded-lg flex-shrink-0"
            style={{
              backgroundColor: 'rgba(255,198,39,0.1)',
              border: '1px solid rgba(255,198,39,0.3)'
            }}
          >
            <Zap size={16} style={{ color: colors.accentGold }} fill={colors.accentGold} />
            <span className="font-bold text-sm" style={{ color: colors.accentGold }}>
              {(userData?.xp || 0) + xpEarned} XP
            </span>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main
        className={`max-w-4xl w-full mx-auto px-4 sm:px-6 ${fitToScreen ? "flex-1 min-h-0 py-4" : "py-12"}`}
        style={{
          paddingBottom:
            !isReviewMode &&
            currentStep.type !== "intro" &&
            currentStep.type !== "completion" &&
            currentStep.type !== "wave-talk"
              ? "8.5rem"
              : undefined
        }}
      >
        {isReviewMode ? (
          <ReviewModeContent
            questions={reviewContent}
            colors={colors}
            onDone={() => navigate("/learning-lab")}
          />
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStepIndex}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              // full-height wrapper so the Wave-talk frame can centre itself in the screen
              className={fitToScreen ? "h-full" : undefined}
            >
              {currentStep.type === "intro" && (
                <IntroStep
                  data={currentStep.data}
                  colors={colors}
                  onNext={handleNext}
                />
              )}

              {currentStep.type === "reading" && (
                <ReadingStep
                  data={currentStep.data}
                  colors={colors}
                  onNext={handleNext}
                />
              )}

              {currentStep.type === "transition" && (
                <TransitionStep
                  data={currentStep.data}
                  colors={colors}
                  onNext={handleNext}
                />
              )}

              {currentStep.type === "scenario" && (
                <ScenarioStep
                  data={currentStep.data}
                  colors={colors}
                  onProceed={() => setCanProceed(true)}
                  onAwardXP={awardXP}
                  onWaveReaction={(mood: WaveMood) => setWaveMood(mood)}
                />
              )}

              {currentStep.type === "knowledge-check" && (
                currentStep.data.multiSelect ? (
                  <MultiSelectKnowledgeCheck
                    data={currentStep.data}
                    colors={colors}
                    onProceed={() => setCanProceed(true)}
                    onAwardXP={awardXP}
                    onWaveReaction={(mood: WaveMood) => setWaveMood(mood)}
                  />
                ) : (
                  <KnowledgeCheckStep
                    data={currentStep.data}
                    colors={colors}
                    onProceed={() => setCanProceed(true)}
                    onAwardXP={awardXP}
                    onWaveReaction={(mood: WaveMood) => setWaveMood(mood)}
                  />
                )
              )}

              {currentStep.type === "ranking-check" && (
                <RankingCheckStep
                  data={currentStep.data}
                  colors={colors}
                  onProceed={() => setCanProceed(true)}
                  onAwardXP={awardXP}
                  onWaveReaction={(mood: WaveMood) => setWaveMood(mood)}
                />
              )}

              {currentStep.type === "pros-cons" && (
                <ProsConsStep
                  data={currentStep.data}
                  colors={colors}
                />
              )}

              {currentStep.type === "web-map" && (
                <WebMapStep
                  data={currentStep.data}
                  colors={colors}
                />
              )}

              {currentStep.type === "process" && (
                <ProcessStep
                  data={currentStep.data}
                  colors={colors}
                  onAllViewed={() => setCanProceed(true)}
                  unlocked={canProceed}
                />
              )}

              {currentStep.type === "framework-table" && (
                <FrameworkTableStep data={currentStep.data} colors={colors} />
              )}

              {currentStep.type === "video" && (
                <VideoStep
                  data={currentStep.data}
                  colors={colors}
                />
              )}

              {currentStep.type === "drag-drop" && (
                <DragDropStep
                  data={currentStep.data}
                  colors={colors}
                  onProceed={() => setCanProceed(true)}
                  onAwardXP={awardXP}
                  onWaveReaction={(mood: WaveMood) => setWaveMood(mood)}
                />
              )}

              {currentStep.type === "wave-talk" && (
                <WaveTalkStep
                  data={currentStep.data}
                  colors={colors}
                  onNext={handleNext}
                  onBackStep={currentStepIndex > 0 ? handleBack : undefined}
                />
              )}

              {currentStep.type === "completion" && (
                <CompletionStep
                  data={currentStep.data}
                  colors={colors}
                  totalXP={xpEarned}
                  onComplete={handleComplete}
                  nextModule={nextModule}
                  onNextModule={handleCompleteAndGoToNext}
                />
              )}

            </motion.div>
          </AnimatePresence>
        )}
      </main>

      {/* Next Button — fixed in place so it never shifts as step content grows/shrinks */}
      {!isReviewMode &&
        currentStep.type !== "intro" &&
        currentStep.type !== "completion" &&
        currentStep.type !== "wave-talk" && (
        <div
          // Below ~1220px wide the page buttons stop short of the right edge, so Wave and the chat button never sit on top of Next.
          className="fixed bottom-10 left-0 right-0 z-30 border-t pr-0 sm:pr-40 min-[1220px]:pr-0"
          style={{ backgroundColor: colors.background, borderColor: colors.cardBorder }}
        >
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex justify-between items-center">
            {currentStepIndex > 0 ? (
              <button
                onClick={handleBack}
                className="flex items-center gap-2 px-5 py-3 rounded-xl font-bold transition-all hover:scale-105 border"
                style={{ color: colors.accentGold, borderColor: 'rgba(255,198,39,0.4)' }}
              >
                <ArrowLeft size={20} />
                <span>Back</span>
              </button>
            ) : <span />}
            <button
              onClick={handleNext}
              disabled={!canProceed}
              className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:scale-105"
              style={{
                backgroundColor: canProceed ? colors.accentGold : '#7A5A62',
                color: canProceed ? '#0D0508' : '#F0E0E4'
              }}
            >
              <span>Next</span>
              <ArrowRight size={20} />
            </button>
          </div>
        </div>
      )}

      {!isReviewMode && showGuideIntro && <GuideWaveIntro onDismiss={() => setShowGuideIntro(false)} />}

      {/* Corner mascot — hidden in review mode and during wave-talk */}
      {!isReviewMode && currentStep.type !== "wave-talk" && (
        <WaveMascot
          message={waveMessage}
          mood={waveMood}
          actionLabel={hintActionLabel}
          onActionClick={stepHints.length > 0 ? handleHintRequest : undefined}
          compactHintMode={stepHints.length > 0}
          xpAwardTick={xpAwardTick}
          stepKey={currentStepIndex}
        />
      )}

      {/* XP Popup — hidden in review mode */}
      <AnimatePresence>
        {!isReviewMode && showXpPopup && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="fixed bottom-32 left-8 px-6 py-3 rounded-full font-bold text-lg shadow-lg z-50"
            style={{
              backgroundColor: colors.accentGold,
              color: '#0D0508'
            }}
          >
            +{xpPopupAmount} XP
          </motion.div>
        )}
      </AnimatePresence>

      {/* Player's chosen character — accompanies the learner through every step */}
      <Link
        to="/choose-character"
        className="fixed top-24 right-6 z-40 hidden sm:block hover:opacity-80 transition-opacity"
        title="Change your character"
      >
        <PlayerAvatar size={64} />
      </Link>
    </div>
  );
}

// Individual Step Components
function IntroStep({ data, colors, onNext }: any) {
  return (
    <div className="space-y-8">
      <div className="text-center space-y-4">
        <div className="text-7xl">{data.emoji}</div>
        <div
          className="inline-block px-4 py-1 rounded-full text-sm font-bold"
          style={{
            backgroundColor: 'rgba(232,84,122,0.2)',
            color: colors.accentPink
          }}
        >
          + {data.badge}
        </div>
        <h1 className="text-4xl font-bold" style={{ color: colors.textPrimary }}>
          {data.title.split(data.highlightWord)[0]}
          <span className="italic" style={{ color: colors.accentPink }}>
            {data.highlightWord}
          </span>
        </h1>
        <p className="text-lg" style={{ color: colors.textSecondary }}>
          {data.subtitle}
        </p>
      </div>

      <div
        className="rounded-2xl p-8 border"
        style={{
          backgroundColor: colors.cardBackground,
          borderColor: 'rgba(255,198,39,0.13)'
        }}
      >
        <h3 className="font-bold mb-4 text-lg" style={{ color: colors.textPrimary }}>
          What You'll Learn:
        </h3>
        <div className="space-y-3">
          {data.learningPoints.map((point: string, idx: number) => (
            <div key={idx} className="flex items-start gap-3">
              <span className="text-lg">{point.split(' ')[0]}</span>
              <span style={{ color: colors.textPrimary }}>
                {point.split(' ').slice(1).join(' ')}
              </span>
            </div>
          ))}
        </div>

        <div className="flex gap-3 mt-6 flex-wrap">
          <div
            className="px-4 py-2 rounded-lg text-sm"
            style={{
              backgroundColor: 'rgba(255,198,39,0.1)',
              color: colors.textSecondary
            }}
          >
            ⏱️ {data.info.time}
          </div>
          <div
            className="px-4 py-2 rounded-lg text-sm"
            style={{
              backgroundColor: 'rgba(255,198,39,0.1)',
              color: colors.textSecondary
            }}
          >
            📖 {data.info.sections} sections
          </div>
          <div
            className="px-4 py-2 rounded-lg text-sm"
            style={{
              backgroundColor: 'rgba(255,198,39,0.1)',
              color: colors.textSecondary
            }}
          >
            ⚡ Up to {data.info.maxXp}
          </div>
          <div
            className="px-4 py-2 rounded-lg text-sm"
            style={{
              backgroundColor: 'rgba(255,198,39,0.1)',
              color: colors.textSecondary
            }}
          >
            🏅 {data.info.badges} badges
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={onNext}
          className="flex items-center gap-2 px-8 py-4 rounded-xl font-bold transition-all hover:scale-105"
          style={{
            backgroundColor: colors.accentGold,
            color: '#0D0508'
          }}
        >
          <span>Start Learning</span>
          <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
}

function ReadingStep({ data, colors, onNext }: any) {
  return (
    <div className="space-y-6">
      <div>
        <div
          className="inline-block px-3 py-1 rounded-full text-xs font-bold mb-3"
          style={{
            backgroundColor: 'rgba(232,84,122,0.2)',
            color: colors.accentPink
          }}
        >
          Section {data.section}
        </div>
        <h2 className="text-3xl font-bold mb-2" style={{ color: colors.textPrimary }}>
          {data.title.split(data.highlightWord)[0]}
          <span className="italic" style={{ color: colors.accentPink }}>
            {data.highlightWord}
          </span>
          {data.title.split(data.highlightWord)[1]}
        </h2>
        <p style={{ color: colors.textSecondary }}>{data.subtitle}</p>
      </div>

      <div
        className="rounded-2xl p-8 border space-y-6"
        style={{
          backgroundColor: colors.cardBackground,
          borderColor: 'rgba(255,198,39,0.13)'
        }}
      >
        <div
          className="text-xs font-bold tracking-widest mb-4"
          style={{ color: colors.accentGold }}
        >
          {data.label}
        </div>

        {data.content.map((paragraph: string, idx: number) => (
          <p
            key={idx}
            className="leading-relaxed"
            style={{ color: colors.textPrimary, lineHeight: 1.75 }}
            dangerouslySetInnerHTML={{
              __html: paragraph
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            }}
          />
        ))}

        {data.comparison && (
          <div className="grid md:grid-cols-2 gap-4 mt-6">
            <div
              className="p-4 rounded-xl border"
              style={{
                backgroundColor: 'rgba(232,84,122,0.05)',
                borderColor: 'rgba(232,84,122,0.3)'
              }}
            >
              <div className="font-bold mb-2" style={{ color: colors.accentPink }}>
                {data.comparison.left.label}
              </div>
              <p className="text-sm" style={{ color: colors.textSecondary }}>
                {data.comparison.left.text}
              </p>
            </div>
            <div
              className="p-4 rounded-xl border"
              style={{
                backgroundColor: 'rgba(75,183,196,0.05)',
                borderColor: 'rgba(75,183,196,0.3)'
              }}
            >
              <div className="font-bold mb-2" style={{ color: colors.accentTeal }}>
                {data.comparison.right.label}
              </div>
              <p className="text-sm" style={{ color: colors.textSecondary }}>
                {data.comparison.right.text}
              </p>
            </div>
          </div>
        )}

        {data.hint && (
          <div
            className="p-4 rounded-xl border mt-6"
            style={{
              backgroundColor: 'rgba(75,183,196,0.05)',
              borderColor: 'rgba(75,183,196,0.3)'
            }}
          >
            <p className="text-sm" style={{ color: colors.accentTeal }}>
              {data.hint}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function TransitionStep({ data, colors, onNext }: any) {
  return (
    <div
      className="rounded-2xl p-12 text-center space-y-6"
      style={{
        background: 'linear-gradient(135deg, rgba(139,26,46,0.3) 0%, rgba(139,26,46,0.1) 100%)',
        backgroundColor: colors.cardBackground,
        border: `2px solid rgba(255,198,39,0.13)`
      }}
    >
      <div
        className="text-xs font-bold tracking-widest"
        style={{ color: colors.accentPink }}
      >
        SECTION {data.section}
      </div>
      <h2 className="text-4xl font-bold" style={{ color: colors.textPrimary }}>
        {data.title.split(data.highlightWord)[0]}
        <span className="italic" style={{ color: colors.accentPink }}>
          {data.highlightWord}
        </span>
        {data.title.split(data.highlightWord)[1]}
      </h2>
      <p className="text-lg" style={{ color: colors.textSecondary }}>
        {data.subtitle}
      </p>
      <button
        onClick={onNext}
        className="px-8 py-4 rounded-xl font-bold transition-all hover:scale-105 mt-4"
        style={{
          backgroundColor: colors.accentGold,
          color: '#0D0508'
        }}
      >
        Continue →
      </button>
    </div>
  );
}

function ScenarioStep({ data, colors, onProceed, onAwardXP, onWaveReaction }: any) {
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [answerRevealed, setAnswerRevealed] = useState(false);

  const handleChoice = (choiceId: string) => {
    if (selectedChoice) return;
    
    setSelectedChoice(choiceId);
    setShowFeedback(true);
    onProceed();

    const choice = data.choices.find((c: any) => c.id === choiceId);
    
    if (choice.outcome === "ideal") {
      onWaveReaction("celebrate");
      if (choice.xpReward) {
        onAwardXP(choice.xpReward);
      }
    } else if (choice.outcome === "poor") {
      onWaveReaction("hint");
    } else {
      if (choice.xpReward) {
        onAwardXP(choice.xpReward);
      }
    }
  };

  const handleRevealAnswer = () => {
    if (selectedChoice) return;

    const idealChoice = data.choices.find((c: any) => c.outcome === "ideal");
    if (!idealChoice) return;

    setSelectedChoice(idealChoice.id);
    setShowFeedback(true);
    setAnswerRevealed(true);
    onProceed();
    onWaveReaction("hint");
  };

  const getChoiceStyle = (choiceId: string, outcome: string) => {
    if (!selectedChoice) return {};
    
    if (choiceId === selectedChoice) {
      if (outcome === "ideal") {
        return {
          backgroundColor: 'rgba(75,183,196,0.2)',
          borderColor: colors.accentTeal
        };
      } else if (outcome === "poor") {
        return {
          backgroundColor: 'rgba(232,84,122,0.2)',
          borderColor: colors.accentPink
        };
      } else {
        return {
          backgroundColor: 'rgba(255,198,39,0.2)',
          borderColor: colors.accentGold
        };
      }
    }
    
    // Highlight correct answer if wrong choice was made
    if (outcome === "ideal" && selectedChoice) {
      const selectedOutcome = data.choices.find((c: any) => c.id === selectedChoice)?.outcome;
      if (selectedOutcome !== "ideal") {
        return {
          backgroundColor: 'rgba(75,183,196,0.15)',
          borderColor: 'rgba(75,183,196,0.5)'
        };
      }
    }
    
    return {};
  };

  const getCircleStyle = (choiceId: string, outcome: string) => {
    if (choiceId === selectedChoice) {
      if (outcome === "ideal") return { backgroundColor: colors.accentTeal };
      if (outcome === "poor") return { backgroundColor: colors.accentPink };
      return { backgroundColor: colors.accentGold };
    }
    return {};
  };

  return (
    <div
      className="rounded-2xl p-8 border space-y-6"
      style={{
        background: 'linear-gradient(135deg, rgba(139,26,46,0.2) 0%, rgba(139,26,46,0.05) 100%)',
        backgroundColor: colors.cardBackground,
        borderColor: 'rgba(255,198,39,0.13)'
      }}
    >
      <div
        className="text-sm font-bold"
        style={{ color: colors.accentPink }}
      >
        💬 Choose Your Path — {data.title}
      </div>

      <div>
        <span className="font-bold text-lg" style={{ color: colors.accentGold }}>
          {data.character}
        </span>
        <p className="mt-3 leading-relaxed" style={{ color: colors.textPrimary }}>
          {data.scenario}
        </p>
      </div>

      <div
        className="text-xs font-bold tracking-widest"
        style={{ color: colors.textSecondary }}
      >
        WHAT SHOULD {data.character.toUpperCase()} DO?
      </div>

      <div className="space-y-3">
        {data.choices.map((choice: any) => (
          <button
            key={choice.id}
            onClick={() => handleChoice(choice.id)}
            disabled={selectedChoice !== null}
            className="w-full flex items-start gap-4 p-4 rounded-xl border-2 transition-all text-left disabled:cursor-not-allowed hover:border-opacity-100"
            style={{
              backgroundColor: colors.cardBackground,
              borderColor: selectedChoice ? 'rgba(255,198,39,0.13)' : 'rgba(122,90,98,0.3)',
              ...getChoiceStyle(choice.id, choice.outcome)
            }}
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center font-bold flex-shrink-0 border-2"
              style={{
                borderColor: colors.textSecondary,
                color: colors.textSecondary,
                ...getCircleStyle(choice.id, choice.outcome)
              }}
            >
              {choice.id}
            </div>
            <span style={{ color: colors.textPrimary }}>{choice.text}</span>
          </button>
        ))}
      </div>

      {!selectedChoice && (
        <div className="flex justify-end">
          <button
            onClick={handleRevealAnswer}
            className="px-4 py-2 rounded-lg font-semibold border transition-all hover:scale-105"
            style={{
              color: colors.textPrimary,
              borderColor: colors.cardBorder,
              backgroundColor: "transparent"
            }}
          >
            Reveal Answer
          </button>
        </div>
      )}

      {showFeedback && selectedChoice && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl p-6 border-2"
          style={{
            backgroundColor: (() => {
              const outcome = data.choices.find((c: any) => c.id === selectedChoice)?.outcome;
              if (outcome === "ideal") return 'rgba(75,183,196,0.1)';
              if (outcome === "poor") return 'rgba(232,84,122,0.1)';
              return 'rgba(255,198,39,0.1)';
            })(),
            borderColor: (() => {
              const outcome = data.choices.find((c: any) => c.id === selectedChoice)?.outcome;
              if (outcome === "ideal") return colors.accentTeal;
              if (outcome === "poor") return colors.accentPink;
              return colors.accentGold;
            })()
          }}
        >
          <div className="font-bold mb-2" style={{ color: colors.textPrimary }}>
            {(() => {
              if (answerRevealed) return "💡 Answer revealed";
              const outcome = data.choices.find((c: any) => c.id === selectedChoice)?.outcome;
              if (outcome === "ideal") return "🎉 Exactly right!";
              if (outcome === "poor") return "⚠️ Not quite";
              return "🟡 That could work, but...";
            })()}
          </div>
          <p style={{ color: colors.textSecondary }}>
            {data.choices.find((c: any) => c.id === selectedChoice)?.feedback}
          </p>
          {answerRevealed && (
            <p className="mt-2 text-sm" style={{ color: colors.textSecondary }}>
              Revealed answers do not award XP.
            </p>
          )}
        </motion.div>
      )}
    </div>
  );
}

export function KnowledgeCheckStep({ data, colors, onProceed, onAwardXP, onWaveReaction }: any) {
  const [pendingIndex, setPendingIndex] = useState<number | null>(null);
  const [submittedIndex, setSubmittedIndex] = useState<number | null>(null);
  const [triedWrong, setTriedWrong] = useState<Set<number>>(new Set());
  const [showFeedback, setShowFeedback] = useState(false);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [locked, setLocked] = useState(false);

  const handleSelectOption = (index: number) => {
    if (locked || triedWrong.has(index)) return;
    setPendingIndex(index);
  };

  const handleSubmit = () => {
    if (pendingIndex === null || locked) return;

    setSubmittedIndex(pendingIndex);
    setShowFeedback(true);
    onProceed();

    const isCorrect = data.options[pendingIndex].correct;

    if (isCorrect) {
      setLocked(true);
      onWaveReaction("celebrate");
      onAwardXP(data.xpReward);
    } else {
      setTriedWrong((prev) => new Set(prev).add(pendingIndex));
      onWaveReaction("hint");
    }
  };

  const handleTryAgain = () => {
    setPendingIndex(null);
    setSubmittedIndex(null);
    setShowFeedback(false);
  };

  const handleRevealAnswer = () => {
    if (locked) return;

    const correctIndex = data.options.findIndex((option: any) => option.correct);
    if (correctIndex < 0) return;

    setPendingIndex(correctIndex);
    setSubmittedIndex(correctIndex);
    setShowFeedback(true);
    setAnswerRevealed(true);
    setLocked(true);
    onProceed();
    onWaveReaction("hint");
  };

  const wasWrongSubmit = submittedIndex !== null && !locked;

  return (
    <div
      className="rounded-2xl p-8 border space-y-6"
      style={{
        backgroundColor: colors.cardBackground,
        borderColor: 'rgba(255,198,39,0.13)'
      }}
    >
      <div
        className="text-sm font-bold"
        style={{ color: colors.accentGold }}
      >
        ☑️ Knowledge Check {data.number}
      </div>

      <QuestionHeading question={data.question} colors={colors} />

      <div className="space-y-3">
        {data.options.map((option: any, index: number) => {
          const isPending = pendingIndex === index && submittedIndex === null;
          const isWrongSubmitted = submittedIndex === index && !option.correct;
          const isCorrect = option.correct;
          const showAsCorrect = locked && isCorrect;
          const isTried = triedWrong.has(index) && submittedIndex !== index;

          return (
            <button
              key={index}
              onClick={() => handleSelectOption(index)}
              disabled={locked || triedWrong.has(index)}
              className="w-full flex items-start gap-4 p-4 rounded-xl border-2 transition-all text-left disabled:cursor-not-allowed hover:border-opacity-100"
              style={{
                backgroundColor: colors.cardBackground,
                opacity: isTried ? 0.5 : 1,
                borderColor: (() => {
                  if (isWrongSubmitted) return colors.accentPink;
                  if (showAsCorrect) return '#10B981';
                  if (isPending) return colors.accentTeal;
                  return 'rgba(122,90,98,0.3)';
                })(),
                ...(() => {
                  if (isWrongSubmitted) return { backgroundColor: 'rgba(232,84,122,0.1)' };
                  if (showAsCorrect) return { backgroundColor: 'rgba(16,185,129,0.1)' };
                  if (isPending) return { backgroundColor: 'rgba(75,183,196,0.08)' };
                  return {};
                })()
              }}
            >
              <div
                className="w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0"
                style={{
                  borderColor: (() => {
                    if (isWrongSubmitted) return colors.accentPink;
                    if (showAsCorrect) return '#10B981';
                    if (isPending) return colors.accentTeal;
                    return colors.textSecondary;
                  })(),
                  backgroundColor: (() => {
                    if (isWrongSubmitted) return colors.accentPink;
                    if (showAsCorrect) return '#10B981';
                    if (isPending) return colors.accentTeal;
                    return 'transparent';
                  })()
                }}
              >
                {(isPending || isWrongSubmitted || showAsCorrect) && (
                  <div className="w-2 h-2 rounded-full bg-white" />
                )}
              </div>
              <span style={{ color: colors.textPrimary }}>{option.text}</span>
            </button>
          );
        })}
      </div>

      <div className="flex justify-end gap-3">
        {!locked && !wasWrongSubmit && (
          <button
            onClick={handleRevealAnswer}
            className="px-4 py-2 rounded-lg font-semibold border transition-all hover:scale-105"
            style={{
              color: colors.textPrimary,
              borderColor: colors.cardBorder,
              backgroundColor: "transparent"
            }}
          >
            Reveal Answer
          </button>
        )}
        {wasWrongSubmit ? (
          <button
            onClick={handleTryAgain}
            className="px-5 py-2 rounded-lg font-bold transition-all hover:scale-105"
            style={{ backgroundColor: colors.accentPink, color: '#FFFFFF' }}
          >
            Try Again
          </button>
        ) : !locked && (
          <button
            onClick={handleSubmit}
            disabled={pendingIndex === null}
            className="px-5 py-2 rounded-lg font-bold transition-all hover:scale-105 disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ backgroundColor: colors.accentGold, color: '#0D0508' }}
          >
            Submit
          </button>
        )}
      </div>

      {showFeedback && submittedIndex !== null && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl p-6 border-2"
          style={{
            backgroundColor: answerRevealed
              ? 'rgba(75,183,196,0.1)'
              : data.options[submittedIndex].correct
                ? 'rgba(16,185,129,0.1)'
                : 'rgba(232,84,122,0.1)',
            borderColor: answerRevealed
              ? colors.accentTeal
              : data.options[submittedIndex].correct
                ? '#10B981'
                : colors.accentPink
          }}
        >
          <p style={{ color: colors.textPrimary }}>
            {answerRevealed
              ? `💡 Answer revealed: ${data.correctFeedback}`
              : data.options[submittedIndex].correct
                ? data.correctFeedback
                : (data.options[submittedIndex].feedback ?? data.wrongFeedback)}
          </p>
          {answerRevealed && (
            <p className="mt-2 text-sm" style={{ color: colors.textSecondary }}>
              Revealed answers do not award XP.
            </p>
          )}
        </motion.div>
      )}
    </div>
  );
}

export function MultiSelectKnowledgeCheck({ data, colors, onProceed, onAwardXP, onWaveReaction }: any) {
  const correctIndices = useMemo(
    () => data.options.map((o: any, i: number) => (o.correct ? i : null)).filter((i: any) => i !== null) as number[],
    [data]
  );

  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [submittedSelected, setSubmittedSelected] = useState<Set<number> | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [locked, setLocked] = useState(false);

  const isCorrectSet = (s: Set<number>) =>
    s.size === correctIndices.length && correctIndices.every((i) => s.has(i));

  const handleToggle = (index: number) => {
    if (locked) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const handleSubmit = () => {
    if (selected.size === 0 || locked) return;
    const submitted = new Set(selected);
    setSubmittedSelected(submitted);
    setShowFeedback(true);
    onProceed();

    if (isCorrectSet(submitted)) {
      setLocked(true);
      onWaveReaction("celebrate");
      onAwardXP(data.xpReward);
    } else {
      onWaveReaction("hint");
    }
  };

  const handleTryAgain = () => {
    setSelected(new Set());
    setSubmittedSelected(null);
    setShowFeedback(false);
  };

  const handleRevealAnswer = () => {
    if (locked) return;
    const correctSet = new Set(correctIndices);
    setSelected(correctSet);
    setSubmittedSelected(correctSet);
    setShowFeedback(true);
    setAnswerRevealed(true);
    setLocked(true);
    onProceed();
    onWaveReaction("hint");
  };

  const wasWrongSubmit = submittedSelected !== null && !locked;

  // What to say for a submitted answer that isn't fully right: if every pick was a correct one (just not all of
  // them yet) say so, using the option's own note when only one was picked; any wrong pick gets the wrong message.
  const partialMessage = (picked: Set<number>): string => {
    const pickedList = [...picked];
    const allPicksCorrect = pickedList.every((i) => data.options[i].correct);
    if (!allPicksCorrect) {
      const wrongPick = pickedList.map((i) => data.options[i]).find((o: any) => !o.correct && o.feedback);
      return wrongPick?.feedback ?? data.wrongFeedback;
    }
    if (pickedList.length === 1 && data.options[pickedList[0]].partialFeedback) return data.options[pickedList[0]].partialFeedback;
    return data.partialFeedback ?? "You're on the right track, but there are more correct answers here. Look through the options again.";
  };

  return (
    <div
      className="rounded-2xl p-8 border space-y-6"
      style={{ backgroundColor: colors.cardBackground, borderColor: "rgba(255,198,39,0.13)" }}
    >
      <div className="text-sm font-bold" style={{ color: colors.accentGold }}>
        ☑️ Knowledge Check {data.number}
      </div>

      <QuestionHeading question={data.question} colors={colors} />

      <div className="space-y-3">
        {data.options.map((option: any, index: number) => {
          const isPendingPick = !submittedSelected && selected.has(index);
          const isSubmittedWrongPick = submittedSelected?.has(index) && !option.correct;
          const isSubmittedCorrectPick = submittedSelected?.has(index) && option.correct;
          const showAsFinalCorrect = locked && option.correct;

          return (
            <button
              key={index}
              onClick={() => handleToggle(index)}
              disabled={locked}
              className="w-full flex items-start gap-4 p-4 rounded-xl border-2 transition-all text-left disabled:cursor-not-allowed hover:border-opacity-100"
              style={{
                backgroundColor: colors.cardBackground,
                borderColor: (() => {
                  if (isSubmittedWrongPick) return colors.accentPink;
                  if (showAsFinalCorrect || isSubmittedCorrectPick) return "#10B981";
                  if (isPendingPick) return colors.accentTeal;
                  return "rgba(122,90,98,0.3)";
                })(),
                ...(() => {
                  if (isSubmittedWrongPick) return { backgroundColor: "rgba(232,84,122,0.1)" };
                  if (showAsFinalCorrect || isSubmittedCorrectPick) return { backgroundColor: "rgba(16,185,129,0.1)" };
                  if (isPendingPick) return { backgroundColor: "rgba(75,183,196,0.08)" };
                  return {};
                })(),
              }}
            >
              <div
                className="w-6 h-6 rounded-md border-2 flex items-center justify-center flex-shrink-0"
                style={{
                  borderColor: (() => {
                    if (isSubmittedWrongPick) return colors.accentPink;
                    if (showAsFinalCorrect || isSubmittedCorrectPick) return "#10B981";
                    if (isPendingPick) return colors.accentTeal;
                    return colors.textSecondary;
                  })(),
                  backgroundColor: (() => {
                    if (isSubmittedWrongPick) return colors.accentPink;
                    if (showAsFinalCorrect || isSubmittedCorrectPick) return "#10B981";
                    if (isPendingPick) return colors.accentTeal;
                    return "transparent";
                  })(),
                }}
              >
                {(isPendingPick || isSubmittedWrongPick || isSubmittedCorrectPick || showAsFinalCorrect) && (
                  <CheckCircle2 size={14} color="#FFFFFF" />
                )}
              </div>
              <span style={{ color: colors.textPrimary }}>{option.text}</span>
            </button>
          );
        })}
      </div>

      <div className="flex justify-end gap-3">
        {!locked && !wasWrongSubmit && (
          <button
            onClick={handleRevealAnswer}
            className="px-4 py-2 rounded-lg font-semibold border transition-all hover:scale-105"
            style={{ color: colors.textPrimary, borderColor: colors.cardBorder, backgroundColor: "transparent" }}
          >
            Reveal Answer
          </button>
        )}
        {wasWrongSubmit ? (
          <button
            onClick={handleTryAgain}
            className="px-5 py-2 rounded-lg font-bold transition-all hover:scale-105"
            style={{ backgroundColor: colors.accentPink, color: "#FFFFFF" }}
          >
            Try Again
          </button>
        ) : !locked && (
          <button
            onClick={handleSubmit}
            disabled={selected.size === 0}
            className="px-5 py-2 rounded-lg font-bold transition-all hover:scale-105 disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ backgroundColor: colors.accentGold, color: "#0D0508" }}
          >
            Submit
          </button>
        )}
      </div>

      {showFeedback && submittedSelected !== null && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl p-6 border-2"
          style={{
            backgroundColor: answerRevealed ? "rgba(75,183,196,0.1)" : isCorrectSet(submittedSelected) ? "rgba(16,185,129,0.1)" : "rgba(232,84,122,0.1)",
            borderColor: answerRevealed ? colors.accentTeal : isCorrectSet(submittedSelected) ? "#10B981" : colors.accentPink,
          }}
        >
          <p style={{ color: colors.textPrimary }}>
            {answerRevealed
              ? `💡 Answer revealed: ${data.correctFeedback}`
              : isCorrectSet(submittedSelected)
                ? data.correctFeedback
                : partialMessage(submittedSelected)}
          </p>
          {answerRevealed && (
            <p className="mt-2 text-sm" style={{ color: colors.textSecondary }}>
              Revealed answers do not award XP.
            </p>
          )}
        </motion.div>
      )}
    </div>
  );
}

interface RankingItem {
  prompt: string;
  correctValue: number;
  feedback?: string;
}

// One colour per rating, used in the instructions, the dropdown and the card edge so the 1/2/3 scale reads at a glance.
const RANK_COLORS: Record<number, string> = { 1: "#10B981", 2: "#FFC627", 3: "#F2663B" };

export function RankingCheckStep({ data, colors, onProceed, onAwardXP, onWaveReaction }: any) {
  const items: RankingItem[] = data.items;
  const scale: { value: number; label: string }[] = data.scale;

  const [answers, setAnswers] = useState<Record<number, number | null>>(
    () => Object.fromEntries(items.map((_: RankingItem, i: number) => [i, null]))
  );
  const [submitted, setSubmitted] = useState(false);
  const [locked, setLocked] = useState(false);

  const allAnswered = items.every((_: RankingItem, i: number) => answers[i] !== null);
  const allCorrect = items.every((item: RankingItem, i: number) => answers[i] === item.correctValue);

  const handleSelect = (index: number, value: number) => {
    if (locked) return;
    setAnswers((prev) => ({ ...prev, [index]: value }));
  };

  const handleSubmit = () => {
    if (!allAnswered) return;
    setSubmitted(true);
    onProceed();
    if (allCorrect) {
      setLocked(true);
      onWaveReaction("celebrate");
      onAwardXP(data.xpReward);
    } else {
      onWaveReaction("hint");
    }
  };

  return (
    <div
      className="rounded-2xl p-8 border space-y-6"
      style={{ backgroundColor: colors.cardBackground, borderColor: "rgba(255,198,39,0.13)" }}
    >
      <div className="text-sm font-bold" style={{ color: colors.accentGold }}>
        ☑️ Knowledge Check {data.number}
      </div>

      <div
        className="rounded-xl p-5 space-y-2"
        style={{ backgroundColor: colors.background, border: `1px solid ${colors.cardBorder}` }}
      >
        <p style={{ color: colors.textPrimary }}>{data.instructions}</p>
        <div className="pt-1 space-y-1">
          {scale.map((s) => (
            <p key={s.value} className="text-sm flex items-center gap-2" style={{ color: colors.textPrimary }}>
              <span
                className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-extrabold flex-shrink-0"
                style={{ backgroundColor: RANK_COLORS[s.value], color: "#0D0508" }}
              >
                {s.value}
              </span>
              <span>{s.label}</span>
            </p>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {items.map((item: RankingItem, index: number) => {
          const value = answers[index];
          const isCorrect = submitted && value === item.correctValue;
          const isWrong = submitted && value !== item.correctValue;

          return (
            <div
              key={index}
              className="p-4 rounded-xl border-2"
              style={{
                borderColor: isCorrect ? "#10B981" : isWrong ? colors.accentPink : "rgba(122,90,98,0.3)",
                backgroundColor: isCorrect ? "rgba(16,185,129,0.08)" : isWrong ? "rgba(232,84,122,0.08)" : "transparent",
              }}
            >
              <div className="flex items-center gap-3">
                <p className="flex-1" style={{ color: colors.textPrimary }}>{item.prompt}</p>
                <select
                  value={value ?? ""}
                  onChange={(e) => handleSelect(index, Number(e.target.value))}
                  disabled={locked}
                  className="px-3 py-2 rounded-lg font-bold disabled:cursor-not-allowed flex-shrink-0"
                  style={{
                    backgroundColor: value ? RANK_COLORS[value] : colors.background,
                    color: value ? "#0D0508" : colors.textPrimary,
                    border: `2px solid ${value ? RANK_COLORS[value] : colors.accentGold}`,
                  }}
                >
                  <option value="" disabled>Select...</option>
                  {scale.map((s) => (
                    <option key={s.value} value={s.value} style={{ backgroundColor: RANK_COLORS[s.value], color: "#0D0508" }}>
                      {s.value}
                    </option>
                  ))}
                </select>
              </div>
              {submitted && item.feedback && (
                <p className="text-sm mt-2" style={{ color: colors.textSecondary }}>
                  {isCorrect ? "✅" : "❌"} {item.feedback}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleSubmit}
          disabled={!allAnswered || locked}
          className="px-5 py-2 rounded-lg font-bold transition-all hover:scale-105 disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ backgroundColor: colors.accentGold, color: "#0D0508" }}
        >
          {locked ? "Correct!" : submitted ? "Try Again" : "Submit"}
        </button>
      </div>
    </div>
  );
}

function ProsConsStep({ data, colors }: any) {
  return (
    <div
      className="rounded-2xl p-8 border space-y-6"
      style={{ backgroundColor: colors.cardBackground, borderColor: "rgba(255,198,39,0.13)" }}
    >
      <h3 className="text-xl font-bold" style={{ color: colors.textPrimary }}>{data.title}</h3>

      <div className="grid sm:grid-cols-2 gap-6">
        <div className="space-y-3">
          <p className="text-sm font-bold text-center" style={{ color: "#10B981" }}>GenAI Strengths</p>
          {data.strengths.map((text: string, i: number) => (
            <div key={i} className="flex items-start gap-3">
              <CheckCircle2 size={30} strokeWidth={2.5} color="#10B981" className="flex-shrink-0" />
              <p style={{ color: colors.textPrimary }}>{text}</p>
            </div>
          ))}
        </div>
        <div className="space-y-3">
          <p className="text-sm font-bold text-center" style={{ color: colors.accentPink }}>GenAI Weaknesses</p>
          {data.weaknesses.map((text: string, i: number) => (
            <div key={i} className="flex items-start gap-3">
              <XIcon size={30} strokeWidth={3} color={colors.accentPink} className="flex-shrink-0" />
              <p style={{ color: colors.textPrimary }}>{text}</p>
            </div>
          ))}
        </div>
      </div>

      {Array.isArray(data.sources) && data.sources.length > 0 && (
        <div className="pt-4" style={{ borderTop: `1px solid ${colors.cardBorder}` }}>
          <p className="text-xs font-bold mb-2" style={{ color: colors.textSecondary }}>Sources</p>
          <div className="space-y-1">
            {data.sources.map((s: { label: string; url?: string }, i: number) => (
              s.url ? (
                <a
                  key={i}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-xs hover:underline"
                  style={{ color: colors.accentTeal }}
                >
                  {s.label}
                </a>
              ) : (
                <p key={i} className="text-xs" style={{ color: colors.textSecondary }}>{s.label}</p>
              )
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function DragDropStep({ data, colors, onProceed, onAwardXP, onWaveReaction }: any) {
  const [poolItems, setPoolItems] = useState(data.tasks);
  const [goodZone, setGoodZone] = useState<any[]>([]);
  const [verifyZone, setVerifyZone] = useState<any[]>([]);
  const [checked, setChecked] = useState(false);
  const [draggedItem, setDraggedItem] = useState<string | null>(null);
  const [answerRevealed, setAnswerRevealed] = useState(false);

  const handleDragStart = (e: React.DragEvent, item: any, source: string) => {
    setDraggedItem(item.id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("item", JSON.stringify(item));
    e.dataTransfer.setData("source", source);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e: React.DragEvent, target: string) => {
    e.preventDefault();
    const item = JSON.parse(e.dataTransfer.getData("item"));
    const source = e.dataTransfer.getData("source");
    
    // Remove from source
    if (source === "pool") {
      setPoolItems(poolItems.filter((i: any) => i.id !== item.id));
    } else if (source === "good") {
      setGoodZone(goodZone.filter((i: any) => i.id !== item.id));
    } else if (source === "verify") {
      setVerifyZone(verifyZone.filter((i: any) => i.id !== item.id));
    }
    
    // Add to target
    if (target === "pool") {
      setPoolItems([...poolItems, item]);
    } else if (target === "good") {
      setGoodZone([...goodZone, item]);
    } else if (target === "verify") {
      setVerifyZone([...verifyZone, item]);
    }
    
    setDraggedItem(null);
  };

  const handleCheck = () => {
    setChecked(true);
    onProceed();
    
    let correct = 0;
    const total = data.tasks.length;
    
    goodZone.forEach((item: any) => {
      if (item.category === "good") correct++;
    });
    
    verifyZone.forEach((item: any) => {
      if (item.category === "verify") correct++;
    });
    
    const percentage = (correct / total) * 100;
    
    if (percentage === 100) {
      onWaveReaction("celebrate");
      onAwardXP(data.xpRewards.perfect);
    } else if (percentage >= 50) {
      onAwardXP(data.xpRewards.partial);
    } else {
      onWaveReaction("hint");
      onAwardXP(data.xpRewards.low);
    }
  };

  const handleRevealAnswer = () => {
    if (checked) return;

    setPoolItems([]);
    setGoodZone(data.tasks.filter((item: any) => item.category === "good"));
    setVerifyZone(data.tasks.filter((item: any) => item.category === "verify"));
    setChecked(true);
    setAnswerRevealed(true);
    onProceed();
    onWaveReaction("hint");
  };

  const getItemStyle = (item: any, zone?: string) => {
    if (!checked) return {};
    
    const isCorrect = 
      (zone === "good" && item.category === "good") ||
      (zone === "verify" && item.category === "verify");
    
    if (isCorrect) {
      return {
        backgroundColor: 'rgba(75,183,196,0.3)',
        borderColor: colors.accentTeal
      };
    } else {
      return {
        backgroundColor: 'rgba(232,84,122,0.3)',
        borderColor: colors.accentPink
      };
    }
  };

  const allItemsPlaced = poolItems.length === 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold mb-2" style={{ color: colors.textPrimary }}>
          {data.title.split(data.highlightWord)[0]}
          <span className="italic" style={{ color: colors.accentPink }}>
            {data.highlightWord}
          </span>
        </h2>
        <p style={{ color: colors.textSecondary }}>{data.subtitle}</p>
      </div>

      {/* Pool */}
      <div
        className="rounded-xl p-6 border-2 min-h-24"
        style={{
          backgroundColor: colors.cardBackground,
          borderColor: 'rgba(122,90,98,0.3)',
          borderStyle: 'dashed'
        }}
        onDragOver={handleDragOver}
        onDrop={(e) => handleDrop(e, "pool")}
      >
        <div className="text-sm font-bold mb-3" style={{ color: colors.textSecondary }}>
          Available Tasks
        </div>
        <div className="flex flex-wrap gap-2">
          {poolItems.map((item: any) => (
            <div
              key={item.id}
              draggable={!checked}
              onDragStart={(e) => handleDragStart(e, item, "pool")}
              className="px-4 py-2 rounded-lg border cursor-move transition-all hover:scale-105"
              style={{
                backgroundColor: draggedItem === item.id ? 'rgba(255,198,39,0.1)' : colors.cardBackground,
                borderColor: 'rgba(255,198,39,0.3)',
                color: colors.textPrimary,
                opacity: draggedItem === item.id ? 0.5 : 1,
                ...getItemStyle(item)
              }}
            >
              {item.text}
            </div>
          ))}
        </div>
      </div>

      {/* Drop Zones */}
      <div className="grid md:grid-cols-2 gap-4">
        <div
          className="rounded-xl p-6 border-2 min-h-48"
          style={{
            backgroundColor: colors.cardBackground,
            borderColor: draggedItem ? colors.accentGold : 'rgba(75,183,196,0.3)',
            borderStyle: 'dashed'
          }}
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, "good")}
        >
          <div className="font-bold mb-4" style={{ color: data.zones.good.color }}>
            {data.zones.good.label}
          </div>
          <div className="space-y-2">
            {goodZone.map((item: any) => (
              <div
                key={item.id}
                draggable={!checked}
                onDragStart={(e) => handleDragStart(e, item, "good")}
                className="px-4 py-2 rounded-lg border cursor-move"
                style={{
                  backgroundColor: colors.cardBackground,
                  borderColor: 'rgba(75,183,196,0.3)',
                  color: colors.textPrimary,
                  opacity: draggedItem === item.id ? 0.5 : 1,
                  ...getItemStyle(item, "good")
                }}
              >
                {item.text}
              </div>
            ))}
          </div>
        </div>

        <div
          className="rounded-xl p-6 border-2 min-h-48"
          style={{
            backgroundColor: colors.cardBackground,
            borderColor: draggedItem ? colors.accentGold : 'rgba(255,138,80,0.3)',
            borderStyle: 'dashed'
          }}
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, "verify")}
        >
          <div className="font-bold mb-4" style={{ color: data.zones.verify.color }}>
            {data.zones.verify.label}
          </div>
          <div className="space-y-2">
            {verifyZone.map((item: any) => (
              <div
                key={item.id}
                draggable={!checked}
                onDragStart={(e) => handleDragStart(e, item, "verify")}
                className="px-4 py-2 rounded-lg border cursor-move"
                style={{
                  backgroundColor: colors.cardBackground,
                  borderColor: 'rgba(255,138,80,0.3)',
                  color: colors.textPrimary,
                  opacity: draggedItem === item.id ? 0.5 : 1,
                  ...getItemStyle(item, "verify")
                }}
              >
                {item.text}
              </div>
            ))}
          </div>
        </div>
      </div>

      {!checked && (
        <div className="flex justify-center gap-3 flex-wrap">
          <button
            onClick={handleRevealAnswer}
            className="px-5 py-4 rounded-xl font-bold transition-all border hover:scale-105"
            style={{
              color: colors.textPrimary,
              borderColor: colors.cardBorder,
              backgroundColor: "transparent"
            }}
          >
            Reveal Answer
          </button>
          <button
            onClick={handleCheck}
            disabled={!allItemsPlaced}
            className="px-8 py-4 rounded-xl font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:scale-105"
            style={{
              backgroundColor: allItemsPlaced ? colors.accentGold : '#7A5A62',
              color: allItemsPlaced ? '#0D0508' : '#F0E0E4'
            }}
          >
            Check My Answers
          </button>
        </div>
      )}

      {checked && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl p-6 border-2"
          style={{
            backgroundColor: (() => {
              if (answerRevealed) return 'rgba(75,183,196,0.1)';
              const correct = [...goodZone, ...verifyZone].filter((item: any) => 
                (goodZone.includes(item) && item.category === "good") ||
                (verifyZone.includes(item) && item.category === "verify")
              ).length;
              const percentage = (correct / data.tasks.length) * 100;
              if (percentage === 100) return 'rgba(16,185,129,0.1)';
              if (percentage >= 50) return 'rgba(255,198,39,0.1)';
              return 'rgba(232,84,122,0.1)';
            })(),
            borderColor: (() => {
              if (answerRevealed) return colors.accentTeal;
              const correct = [...goodZone, ...verifyZone].filter((item: any) => 
                (goodZone.includes(item) && item.category === "good") ||
                (verifyZone.includes(item) && item.category === "verify")
              ).length;
              const percentage = (correct / data.tasks.length) * 100;
              if (percentage === 100) return '#10B981';
              if (percentage >= 50) return colors.accentGold;
              return colors.accentPink;
            })()
          }}
        >
          <p className="font-bold mb-2" style={{ color: colors.textPrimary }}>
            {(() => {
              if (answerRevealed) return "💡 Answer revealed";
              const correct = [...goodZone, ...verifyZone].filter((item: any) => 
                (goodZone.includes(item) && item.category === "good") ||
                (verifyZone.includes(item) && item.category === "verify")
              ).length;
              const percentage = (correct / data.tasks.length) * 100;
              if (percentage === 100) return "🎉 Perfect!";
              if (percentage >= 50) return "🟡 Good effort!";
              return "💭 Keep learning!";
            })()}
          </p>
          <p style={{ color: colors.textSecondary }}>
            {answerRevealed ? (
              "Wave placed each task in the correct category for you."
            ) : (
              <>
                You got {[...goodZone, ...verifyZone].filter((item: any) => 
                  (goodZone.includes(item) && item.category === "good") ||
                  (verifyZone.includes(item) && item.category === "verify")
                ).length} out of {data.tasks.length} correct.
              </>
            )}
          </p>
          {answerRevealed && (
            <p className="mt-2 text-sm" style={{ color: colors.textSecondary }}>
              Revealed answers do not award XP.
            </p>
          )}
        </motion.div>
      )}
    </div>
  );
}

function CompletionStep({ data, colors, totalXP, onComplete, nextModule, onNextModule }: any) {
  return (
    <div
      className="rounded-2xl p-12 text-center space-y-8 border-2"
      style={{
        backgroundColor: colors.cardBackground,
        borderColor: colors.accentGold,
        boxShadow: `0 0 40px ${colors.accentGold}40`
      }}
    >
      <div className="text-7xl">{data.emoji}</div>
      
      <div>
        <h1 className="text-4xl font-bold mb-3" style={{ color: colors.textPrimary }}>
          {data.title.split(data.highlightWord)[0]}
          <span className="italic" style={{ color: colors.accentGold }}>
            {data.highlightWord}
          </span>
        </h1>
        <p className="text-lg" style={{ color: colors.textSecondary }}>
          {data.subtitle}
        </p>
      </div>

      <div
        className="inline-block px-8 py-4 rounded-2xl"
        style={{
          backgroundColor: 'rgba(255,198,39,0.2)',
          border: `2px solid ${colors.accentGold}`
        }}
      >
        <div className="text-sm mb-1" style={{ color: colors.textSecondary }}>
          XP Earned
        </div>
        <div className="text-4xl font-bold" style={{ color: colors.accentGold }}>
          +{totalXP} XP
        </div>
      </div>

      <div className="flex gap-4 justify-center">
        {data.badges.map((badge: any, idx: number) => (
          <div
            key={idx}
            className="w-24 h-24 rounded-2xl flex items-center justify-center border-2"
            style={{
              backgroundColor: 'rgba(255,198,39,0.1)',
              borderColor: colors.accentGold
            }}
          >
            <div className="text-center">
              <div className="text-3xl mb-1">{badge.emoji}</div>
              <div className="text-xs font-bold" style={{ color: colors.textSecondary }}>
                {badge.name}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div
        className="rounded-xl p-6 text-left"
        style={{
          backgroundColor: 'rgba(122,90,98,0.2)'
        }}
      >
        <div className="font-bold mb-3 flex items-center gap-2" style={{ color: colors.textPrimary }}>
          <CheckCircle2 size={20} style={{ color: colors.accentGold }} />
          Key Takeaways
        </div>
        <ul className="space-y-2">
          {data.takeaways.map((takeaway: string, idx: number) => (
            <li key={idx} className="flex items-start gap-3">
              <span style={{ color: colors.accentGold }}>•</span>
              <span style={{ color: colors.textSecondary }}>{takeaway}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap gap-4 justify-center">
        {nextModule ? (
          <>
            <button
              onClick={onNextModule}
              className="px-10 py-5 rounded-xl font-bold text-xl transition-all hover:scale-105"
              style={{
                backgroundColor: colors.accentGold,
                color: '#0D0508'
              }}
            >
              Continue to {nextModule.name} →
            </button>
            <button
              onClick={onComplete}
              className="px-6 py-5 rounded-xl font-semibold transition-all hover:scale-105 border"
              style={{
                color: colors.textPrimary,
                borderColor: colors.cardBorder,
                backgroundColor: "transparent"
              }}
            >
              Back to Learning Lab
            </button>
          </>
        ) : (
          <button
            onClick={onComplete}
            className="px-10 py-5 rounded-xl font-bold text-xl transition-all hover:scale-105"
            style={{
              backgroundColor: colors.accentGold,
              color: '#0D0508'
            }}
          >
            Back to Learning Lab →
          </button>
        )}
      </div>
    </div>
  );
}



// ── WaveTalkStep ──────────────────────────────────────────────────────────────
// Wave appears at the same level as the active bubble, slides in from the left,
// and faces right toward the speech bubble. Previous bubbles stack above faded.
export function WaveTalkStep({ data, colors, onNext, onBackStep }: { data: any; colors: any; onNext: () => void; onBackStep?: () => void }) {
  const [msgIndex, setMsgIndex] = useState(0);
  const [maxReached, setMaxReached] = useState(0);
  const messages: { text: string; mood: string; link?: string; citation?: string; scenario?: boolean; emoji?: string; example?: boolean }[] = data.messages;
  const isLast = msgIndex === messages.length - 1;
  const current = messages[msgIndex];
  const currentStoryCharacter = detectStoryCharacter(current.text);
  const currentCharacterInfo = currentStoryCharacter ? getCharacterInfo(currentStoryCharacter) : null;
  // Messages that carry a "learn more" link are real-world examples of a concept; character
  // stories are scenarios. Each gets its own highlight so learners can tell them apart.
  // A scenario is a story about one of our characters, or any message marked `scenario: true` (e.g. a story
  // about someone else). Scenarios and real-world examples must never share a colour, so the real-world colour
  // is violet — none of the characters use it (Aisha pink, Dev teal, Jordan gold).
  const isScenarioWithoutCharacter = !currentStoryCharacter && Boolean(current.scenario);
  // `example: false` marks a bubble whose link is just a source for an explanation: it keeps the magnifying glass but not the real-world-example highlight.
  // `example: true` asks for the highlight on a real-world example that has no web link (only a citation).
  const isRealWorldExample = !currentStoryCharacter && !isScenarioWithoutCharacter && (current.example === true || (Boolean(current.link) && current.example !== false));
  const EXAMPLE_COLOR = "#9B8CFF";
  const SCENARIO_COLOR = "#FF8A5B";
  const bubbleColor = currentCharacterInfo
    ? currentCharacterInfo.color
    : isScenarioWithoutCharacter
      ? SCENARIO_COLOR
      : isRealWorldExample
        ? EXAMPLE_COLOR
        : colors.accentGold;
  const isHighlighted = Boolean(currentCharacterInfo) || isScenarioWithoutCharacter || isRealWorldExample;

  // Width of the dolphin column — used to indent previous messages so they align
  const DOLPHIN_COL = "w-28"; // ~112 px

  // Long messages shrink their text a little (down to 13px) until they sit inside the bubble instead of spilling over its edges.
  // The fit runs from a callback ref, i.e. the moment each message's text box is attached: the box for the next message mounts
  // after the effect for `msgIndex` has already run, so an effect alone only ever fitted the first message of a page.
  const textBoxRef = useRef<HTMLDivElement | null>(null);
  const fitText = useCallback(() => {
    const box = textBoxRef.current;
    const text = box?.querySelector("p");
    if (!box || !text) return;
    // Sizes follow the page's base font size (it grows on large screens), so 18px here means "text-lg" at 16px.
    const scale = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
    let size = 18 * scale;
    text.style.fontSize = `${size}px`;
    while (box.scrollHeight > box.clientHeight + 1 && size > 13 * scale) {
      size -= scale;
      text.style.fontSize = `${size}px`;
    }
  }, []);
  const setTextBox = useCallback((node: HTMLDivElement | null) => {
    textBoxRef.current = node;
    if (node) fitText();
  }, [fitText]);
  useLayoutEffect(() => {
    window.addEventListener("resize", fitText);
    return () => window.removeEventListener("resize", fitText);
  }, [fitText]);
  // A long message (a whole topic or scenario kept in one bubble) gets a taller frame so its text can stay a readable size.
  const isLongMessage = current.text.length > 560;

  const advance = () => {
    if (!isLast) {
      const next = msgIndex + 1;
      setMsgIndex(next);
      setMaxReached(m => Math.max(m, next));
    } else onNext();
  };
  // Back steps through this page's messages, then on to the previous page once it reaches the first message.
  const goBack = () => (msgIndex > 0 ? setMsgIndex(i => Math.max(0, i - 1)) : onBackStep?.());

  // Earlier messages fade into a small blurred stack behind the active one.
  const STACK_DEPTH = 3;
  const stackStart = Math.max(0, msgIndex - STACK_DEPTH);

  return (
    <div className="h-full flex flex-col gap-3">
      {/* Section header */}
      <div className="flex-shrink-0">
        <span
          className="inline-block px-3 py-1 rounded-full text-xs font-bold mb-2"
          style={{ backgroundColor: 'rgba(232,84,122,0.2)', color: colors.accentPink }}
        >
          Section {data.section}
        </span>
        <h2 className="text-2xl font-bold" style={{ color: colors.textPrimary }}>
          {data.title}
        </h2>
        <p className="text-sm" style={{ color: colors.textSecondary }}>{data.subtitle}</p>
      </div>

      {/* Chat thread — the active message frame stays fixed in the vertical middle; earlier
          messages collapse upward into a stack above it one at a time as the learner continues */}
      <div className="flex-1 min-h-0 flex flex-col gap-3">

        {/* Previous messages — shrunk and blurred behind the active one; click to go back */}
        <div className="flex-1 min-h-0 flex flex-col justify-end space-y-1 overflow-hidden">
          <AnimatePresence initial={false}>
            {messages.slice(stackStart, msgIndex).map((msg, i) => {
              const idx = stackStart + i;
              const depth = msgIndex - idx; // 1 = most recent
              const storyCharacter = detectStoryCharacter(msg.text);
              const characterInfo = storyCharacter ? getCharacterInfo(storyCharacter) : null;
              return (
                <motion.button
                  key={idx}
                  type="button"
                  layout
                  onClick={() => setMsgIndex(idx)}
                  aria-label={`Go back to message ${idx + 1}`}
                  initial={{ opacity: 0, scale: 1.1 }}
                  animate={{
                    opacity: Math.max(0.4, 0.85 - depth * 0.17),
                    scale: Math.max(0.8, 1 - depth * 0.05),
                    filter: `blur(${depth * 0.8}px)`
                  }}
                  whileHover={{ opacity: 0.95, scale: Math.max(0.8, 1 - depth * 0.05) + 0.02, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  transition={{ type: "spring", stiffness: 260, damping: 28 }}
                  className="flex gap-4 w-full text-left cursor-pointer"
                >
                  <div className={`${DOLPHIN_COL} flex-shrink-0`} /> {/* spacer */}
                  <div
                    className="flex-1 rounded-2xl px-5 py-1.5"
                    style={{ border: `1px solid ${characterInfo ? `${characterInfo.color}55` : 'rgba(255,198,39,0.25)'}` }}
                  >
                    <p
                      className="text-sm leading-snug line-clamp-1"
                      style={{ color: colors.textPrimary }}
                      dangerouslySetInnerHTML={{ __html: richText(msg.text.split("\n")[0], false) }}
                    />
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Active row — dolphin bounces in, bubble fades up smoothly */}
        <AnimatePresence mode="wait">
          <div
            key={msgIndex}
            className={`flex items-center gap-4 ${isLongMessage ? "h-[clamp(18.75rem,48vh,27.5rem)]" : "h-[clamp(15rem,36vh,20.625rem)] flex-shrink-0"}`}
          >

            {/* Wave, drawn as the animal the learner picked */}
            <motion.div
              className={`${DOLPHIN_COL} flex-shrink-0 flex flex-col items-center`}
              initial={{ x: -30, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
            >
              <div>
                <GuideMascot
                  size={96}
                  animate
                  expression={
                    current.mood === "celebrate" ? "celebrate"
                    : current.mood === "hint" ? "hint"
                    : "default"
                  }
                />
              </div>
              <p className="text-xs font-bold tracking-wider mt-1" style={{ color: colors.accentGold }}>
                WAVE
              </p>
            </motion.div>

            {/* Speech bubble */}
            <motion.div
              className="flex-1 relative rounded-2xl px-5 py-4 flex flex-col justify-center max-h-full"
              initial={{ scale: 0.82, opacity: 0, filter: 'blur(8px)' }}
              animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              style={{
                backgroundColor: colors.cardBackground,
                backgroundImage: isHighlighted
                  ? `linear-gradient(${bubbleColor}26, ${bubbleColor}0D)`
                  : undefined,
                border: `2px solid ${bubbleColor}`,
                boxShadow: isHighlighted
                  ? `0 0 32px ${bubbleColor}55`
                  : `0 0 24px rgba(255,198,39,0.08)`,
                // The magnifying glass (48px wide) sits 24px inside the bubble's right edge, so keep the
                // text clear of it: 24px for the overlap plus 20px of breathing room.
                paddingRight: current.link || current.citation ? 44 : undefined
              }}
            >
              {/* Pointer pointing left toward Wave */}
              <div
                className="absolute -left-[9px] top-6 w-4 h-4 rotate-45"
                style={{
                  backgroundColor: colors.cardBackground,
                  backgroundImage: isHighlighted
                    ? `linear-gradient(${bubbleColor}26, ${bubbleColor}26)`
                    : undefined,
                  borderLeft: `2px solid ${bubbleColor}`,
                  borderBottom: `2px solid ${bubbleColor}`
                }}
              />
              {currentStoryCharacter && (
                <StoryHeader character={currentStoryCharacter} label="🎭 SCENARIO" />
              )}
              {isScenarioWithoutCharacter && (
                <span
                  className="inline-block self-start px-2 py-0.5 mb-2 rounded-full text-[10px] font-extrabold tracking-widest"
                  style={{ backgroundColor: SCENARIO_COLOR, color: "#0D0508" }}
                >
                  🎭 SCENARIO
                </span>
              )}
              {isRealWorldExample && (
                <span
                  className="inline-block self-start px-2 py-0.5 mb-2 rounded-full text-[10px] font-extrabold tracking-widest"
                  style={{ backgroundColor: EXAMPLE_COLOR, color: "#0D0508" }}
                >
                  🌍 REAL-WORLD EXAMPLE
                </span>
              )}
              <div ref={setTextBox} className="flex items-center gap-4 min-h-0 overflow-y-auto">
                {current.emoji && (
                  <span className="text-5xl flex-shrink-0" aria-hidden>{current.emoji}</span>
                )}
                <p
                  className="leading-relaxed text-lg"
                  style={{ color: colors.textPrimary, whiteSpace: "pre-line" }}
                  dangerouslySetInnerHTML={{
                    __html: highlightCharacterName(
                      richText(current.text),
                      currentStoryCharacter
                    )
                  }}
                />
              </div>

              {/* Magnifying glass: a web link opens the page; a citation opens a small box with the reference
                  (and, when the message has both, a button to open the page). */}
              {(current.link || current.citation) && (
                <div className="absolute -right-6 top-1/2 -translate-y-1/2 z-20">
                  <SourceMagnifier link={current.link} citation={current.citation} colors={colors} />
                </div>
              )}
            </motion.div>
          </div>
        </AnimatePresence>

        {/* Lower half: same size as the stack above so the frame stays centred; the dots and
            Back/Continue sit right under the frame instead of at the bottom of the screen */}
        <div className="flex-1 min-h-[4.5rem] flex flex-col">
        {/* Progress dots + back/advance buttons — aligned with bubble column */}
        <div className="flex-shrink-0 flex flex-wrap items-center justify-between gap-x-3 gap-y-3 pt-3">
          <div className="flex gap-2 items-center sm:ml-[calc(7rem+1rem)]">
            {messages.map((_, idx) => (
              <motion.button
                key={idx}
                type="button"
                onClick={() => idx <= maxReached && setMsgIndex(idx)}
                aria-label={`Go to message ${idx + 1}`}
                animate={{ width: idx === msgIndex ? 20 : 8 }}
                transition={{ duration: 0.3 }}
                className="h-2 rounded-full"
                style={{
                  backgroundColor: idx <= msgIndex ? colors.accentGold : 'rgba(255,198,39,0.2)',
                  cursor: idx <= maxReached ? 'pointer' : 'default'
                }}
              />
            ))}
          </div>
          <div className="flex items-center gap-3 ml-auto">
            {(msgIndex > 0 || onBackStep) && (
              <button
                onClick={goBack}
                className="flex items-center gap-2 px-4 py-3 rounded-xl font-bold transition-all hover:scale-105 border"
                style={{ color: colors.accentGold, borderColor: 'rgba(255,198,39,0.4)' }}
              >
                <ArrowLeft size={18} />
                <span>Back</span>
              </button>
            )}
            <button
              onClick={advance}
              className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all hover:scale-105"
              style={{ backgroundColor: colors.accentGold, color: '#0D0508' }}
            >
              <span>{isLast ? "Got it!" : "Continue"}</span>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}

// ── Review Mode ───────────────────────────────────────────────────────────────

function ReviewModeContent({
  questions,
  colors,
  onDone
}: {
  questions: Array<{ step: Step; idx: number }>;
  colors: any;
  onDone: () => void;
}) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const total = questions.length;

  if (total === 0) {
    return (
      <div className="text-center py-20 space-y-6">
        <div className="text-6xl">📋</div>
        <h2 className="text-2xl font-bold" style={{ color: colors.textPrimary }}>
          Nothing to review yet
        </h2>
        <p style={{ color: colors.textSecondary }}>
          Complete at least one step to see it here.
        </p>
        <button
          onClick={onDone}
          className="px-6 py-3 rounded-xl font-bold transition-all hover:scale-105"
          style={{ backgroundColor: colors.accentGold, color: '#0D0508' }}
        >
          Back to Learning Lab
        </button>
      </div>
    );
  }

  const { step } = questions[currentIdx];
  const isConceptStep = step.type === "wave-talk" || step.type === "reading" || step.type === "web-map" || step.type === "process" || step.type === "framework-table" || step.type === "video";

  return (
    <div className="space-y-6">
      {/* Review header */}
      <div>
        <span
          className="inline-block px-3 py-1 rounded-full text-xs font-bold mb-3"
          style={{ backgroundColor: 'rgba(75,183,196,0.2)', color: colors.accentTeal }}
        >
          📋 REVIEW MODE
        </span>
        <h2 className="text-2xl font-bold" style={{ color: colors.textPrimary }}>
          Reviewing Module Content
        </h2>
        <p className="mt-1" style={{ color: colors.textSecondary }}>
          {currentIdx + 1} of {total} — {isConceptStep ? "concept" : "question"}
        </p>
      </div>

      {/* Progress dots — gold for concepts, teal for questions */}
      <div className="flex gap-2 items-center">
        {questions.map(({ step: s }, idx) => {
          const isConcept = s.type === "wave-talk" || s.type === "reading" || s.type === "web-map" || s.type === "process" || s.type === "framework-table" || s.type === "video";
          const isActive = idx === currentIdx;
          const isPast = idx < currentIdx;
          return (
            <button
              key={idx}
              onClick={() => setCurrentIdx(idx)}
              className="h-2 rounded-full transition-all"
              style={{
                width: isActive ? 24 : 8,
                backgroundColor: isActive || isPast
                  ? (isConcept ? colors.accentGold : colors.accentTeal)
                  : 'rgba(122,90,98,0.3)'
              }}
            />
          );
        })}
      </div>

      {/* Content card */}
      <motion.div
        key={currentIdx}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
      >
        {step.type === "wave-talk" && (
          <ReviewWaveTalk data={step.data} colors={colors} />
        )}
        {step.type === "reading" && (
          <ReviewReading data={step.data} colors={colors} />
        )}
        {step.type === "web-map" && (
          <WebMapStep data={step.data} colors={colors} />
        )}
        {step.type === "process" && (
          <ProcessStep data={step.data} colors={colors} />
        )}
        {step.type === "framework-table" && (
          <FrameworkTableStep data={step.data} colors={colors} />
        )}
        {step.type === "video" && (
          <VideoStep data={step.data} colors={colors} />
        )}
        {step.type === "knowledge-check" && (
          <ReviewKnowledgeCheck data={step.data} colors={colors} />
        )}
        {step.type === "scenario" && (
          <ReviewScenario data={step.data} colors={colors} />
        )}
        {step.type === "drag-drop" && (
          <ReviewDragDrop data={step.data} colors={colors} />
        )}
      </motion.div>

      {/* Navigation */}
      <div className="flex items-center justify-between pt-2">
        <button
          onClick={() => setCurrentIdx(i => i - 1)}
          disabled={currentIdx === 0}
          className="flex items-center gap-2 px-5 py-3 rounded-xl font-bold border transition-all disabled:opacity-30 hover:scale-105"
          style={{ color: colors.textPrimary, borderColor: colors.cardBorder, backgroundColor: 'transparent' }}
        >
          ← Previous
        </button>
        {currentIdx < total - 1 ? (
          <button
            onClick={() => setCurrentIdx(i => i + 1)}
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all hover:scale-105"
            style={{ backgroundColor: colors.accentTeal, color: '#0D0508' }}
          >
            Next →
          </button>
        ) : (
          <button
            onClick={onDone}
            className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all hover:scale-105"
            style={{ backgroundColor: colors.accentGold, color: '#0D0508' }}
          >
            Done Reviewing →
          </button>
        )}
      </div>
    </div>
  );
}

// Concept review: wave-talk displayed as a clean summary card (no dolphin/animation)
function ReviewWaveTalk({ data, colors }: { data: any; colors: any }) {
  return (
    <div
      className="rounded-2xl border-2 overflow-hidden"
      style={{ backgroundColor: colors.cardBackground, borderColor: 'rgba(255,198,39,0.35)' }}
    >
      {/* Header strip */}
      <div
        className="px-8 py-4 flex items-center gap-3"
        style={{ backgroundColor: 'rgba(255,198,39,0.08)', borderBottom: '1px solid rgba(255,198,39,0.15)' }}
      >
        <span className="text-lg">💡</span>
        <div>
          <div className="text-xs font-bold tracking-widest mb-0.5" style={{ color: colors.accentGoldText }}>
            KEY CONCEPTS · {data.section ? `SECTION ${data.section}` : ""}
          </div>
          <h3 className="font-bold text-lg leading-tight" style={{ color: colors.textPrimary }}>
            {data.title}
          </h3>
          {data.subtitle && (
            <p className="text-sm mt-0.5" style={{ color: colors.textSecondary }}>{data.subtitle}</p>
          )}
        </div>
      </div>

      {/* Messages as a clean bullet-style list */}
      <div className="px-8 py-6 space-y-4">
        {data.messages.map((msg: { text: string }, i: number) => (
          <div key={i} className="flex gap-3">
            <span
              className="mt-1 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
              style={{ backgroundColor: 'rgba(232,84,122,0.15)', color: colors.accentPink }}
            >
              {i + 1}
            </span>
            <p
              className="leading-relaxed flex-1"
              style={{ color: colors.textPrimary, whiteSpace: "pre-line" }}
              dangerouslySetInnerHTML={{
                __html: richText(msg.text)
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

// Concept review: reading step displayed as a clean summary card
function ReviewReading({ data, colors }: { data: any; colors: any }) {
  return (
    <div
      className="rounded-2xl border-2 overflow-hidden"
      style={{ backgroundColor: colors.cardBackground, borderColor: 'rgba(255,198,39,0.35)' }}
    >
      {/* Header strip */}
      <div
        className="px-8 py-4 flex items-center gap-3"
        style={{ backgroundColor: 'rgba(255,198,39,0.08)', borderBottom: '1px solid rgba(255,198,39,0.15)' }}
      >
        <span className="text-lg">📖</span>
        <div>
          <div className="text-xs font-bold tracking-widest mb-0.5" style={{ color: colors.accentGoldText }}>
            READING · {data.label ?? `SECTION ${data.section}`}
          </div>
          <h3 className="font-bold text-lg leading-tight" style={{ color: colors.textPrimary }}>
            {data.title}
          </h3>
          {data.subtitle && (
            <p className="text-sm mt-0.5" style={{ color: colors.textSecondary }}>{data.subtitle}</p>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="px-8 py-6 space-y-4">
        {data.content?.map((paragraph: string, idx: number) => (
          <p
            key={idx}
            className="leading-relaxed"
            style={{ color: colors.textPrimary, lineHeight: 1.75 }}
            dangerouslySetInnerHTML={{
              __html: paragraph.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            }}
          />
        ))}

        {data.comparison && (
          <div className="grid md:grid-cols-2 gap-4 mt-2">
            <div
              className="p-4 rounded-xl border"
              style={{ backgroundColor: 'rgba(232,84,122,0.05)', borderColor: 'rgba(232,84,122,0.3)' }}
            >
              <div className="font-bold mb-2 text-sm" style={{ color: colors.accentPink }}>
                {data.comparison.left.label}
              </div>
              <p className="text-sm" style={{ color: colors.textSecondary }}>
                {data.comparison.left.text}
              </p>
            </div>
            <div
              className="p-4 rounded-xl border"
              style={{ backgroundColor: 'rgba(75,183,196,0.05)', borderColor: 'rgba(75,183,196,0.3)' }}
            >
              <div className="font-bold mb-2 text-sm" style={{ color: colors.accentTeal }}>
                {data.comparison.right.label}
              </div>
              <p className="text-sm" style={{ color: colors.textSecondary }}>
                {data.comparison.right.text}
              </p>
            </div>
          </div>
        )}

        {data.hint && (
          <div
            className="p-4 rounded-xl border mt-2"
            style={{ backgroundColor: 'rgba(75,183,196,0.05)', borderColor: 'rgba(75,183,196,0.3)' }}
          >
            <p className="text-sm" style={{ color: colors.accentTeal }}>{data.hint}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function ReviewKnowledgeCheck({ data, colors }: { data: any; colors: any }) {
  return (
    <div
      className="rounded-2xl p-8 border-2 space-y-6"
      style={{ backgroundColor: colors.cardBackground, borderColor: 'rgba(75,183,196,0.35)' }}
    >
      <div className="text-sm font-bold" style={{ color: colors.accentTeal }}>
        ☑️ Knowledge Check · Section {data.section}
      </div>

      <h3 className="text-xl font-bold" style={{ color: colors.textPrimary }}>
        {data.question}
      </h3>

      <div className="space-y-3">
        {data.options.map((option: any, index: number) => {
          const isCorrect = option.correct;
          return (
            <div
              key={index}
              className="flex items-start gap-4 p-4 rounded-xl border-2"
              style={{
                backgroundColor: isCorrect ? 'rgba(16,185,129,0.1)' : colors.cardBackground,
                borderColor: isCorrect ? '#10B981' : 'rgba(122,90,98,0.2)'
              }}
            >
              <div
                className="w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5"
                style={{
                  borderColor: isCorrect ? '#10B981' : 'rgba(122,90,98,0.3)',
                  backgroundColor: isCorrect ? '#10B981' : 'transparent'
                }}
              >
                {isCorrect && <div className="w-2 h-2 rounded-full bg-white" />}
              </div>
              <div className="flex-1">
                <span style={{ color: isCorrect ? colors.textPrimary : colors.textSecondary }}>
                  {option.text}
                </span>
                {isCorrect && (
                  <div className="mt-1 text-xs font-bold" style={{ color: '#10B981' }}>
                    ✓ Correct Answer
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div
        className="rounded-xl p-4 border"
        style={{ backgroundColor: 'rgba(16,185,129,0.07)', borderColor: 'rgba(16,185,129,0.3)' }}
      >
        <p className="text-sm" style={{ color: colors.textSecondary }}>{data.correctFeedback}</p>
      </div>
    </div>
  );
}

function ReviewScenario({ data, colors }: { data: any; colors: any }) {
  const idealChoice = data.choices.find((c: any) => c.outcome === "ideal");
  return (
    <div
      className="rounded-2xl p-8 border-2 space-y-6"
      style={{ backgroundColor: colors.cardBackground, borderColor: 'rgba(75,183,196,0.35)' }}
    >
      <div className="text-sm font-bold" style={{ color: colors.accentTeal }}>
        💬 Scenario — {data.title}
      </div>

      <div>
        <span className="font-bold text-lg" style={{ color: colors.accentGold }}>
          {data.character}
        </span>
        <p className="mt-3 leading-relaxed" style={{ color: colors.textPrimary }}>
          {data.scenario}
        </p>
      </div>

      <div className="space-y-3">
        {data.choices.map((choice: any) => {
          const isIdeal = choice.outcome === "ideal";
          return (
            <div
              key={choice.id}
              className="flex items-start gap-4 p-4 rounded-xl border-2"
              style={{
                backgroundColor: isIdeal ? 'rgba(75,183,196,0.1)' : colors.cardBackground,
                borderColor: isIdeal ? colors.accentTeal : 'rgba(122,90,98,0.2)'
              }}
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center font-bold flex-shrink-0 border-2"
                style={{
                  borderColor: isIdeal ? colors.accentTeal : 'rgba(122,90,98,0.3)',
                  color: isIdeal ? colors.accentTeal : colors.textSecondary,
                  backgroundColor: isIdeal ? 'rgba(75,183,196,0.2)' : 'transparent'
                }}
              >
                {choice.id}
              </div>
              <div className="flex-1">
                <span style={{ color: isIdeal ? colors.textPrimary : colors.textSecondary }}>
                  {choice.text}
                </span>
                {isIdeal && (
                  <div className="mt-1 text-xs font-bold" style={{ color: colors.accentTeal }}>
                    ✓ Best Choice
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {idealChoice?.feedback && (
        <div
          className="rounded-xl p-4 border"
          style={{ backgroundColor: 'rgba(75,183,196,0.07)', borderColor: 'rgba(75,183,196,0.3)' }}
        >
          <p className="text-sm" style={{ color: colors.textSecondary }}>{idealChoice.feedback}</p>
        </div>
      )}
    </div>
  );
}

function ReviewDragDrop({ data, colors }: { data: any; colors: any }) {
  const goodItems = data.tasks.filter((t: any) => t.category === "good");
  const verifyItems = data.tasks.filter((t: any) => t.category === "verify");

  return (
    <div
      className="rounded-2xl p-8 border-2 space-y-6"
      style={{ backgroundColor: colors.cardBackground, borderColor: 'rgba(75,183,196,0.35)' }}
    >
      <div className="text-sm font-bold" style={{ color: colors.accentTeal }}>
        🗂️ Sort the Tasks
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-1" style={{ color: colors.textPrimary }}>
          {data.title}
        </h2>
        <p style={{ color: colors.textSecondary }}>{data.subtitle}</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div
          className="rounded-xl p-6 border-2"
          style={{ backgroundColor: 'rgba(75,183,196,0.05)', borderColor: 'rgba(75,183,196,0.4)' }}
        >
          <div className="font-bold mb-3" style={{ color: data.zones.good.color }}>
            {data.zones.good.label}
          </div>
          <div className="space-y-2">
            {goodItems.map((item: any) => (
              <div
                key={item.id}
                className="px-4 py-2 rounded-lg border"
                style={{
                  backgroundColor: 'rgba(75,183,196,0.12)',
                  borderColor: 'rgba(75,183,196,0.4)',
                  color: colors.textPrimary
                }}
              >
                {item.text}
              </div>
            ))}
          </div>
        </div>

        <div
          className="rounded-xl p-6 border-2"
          style={{ backgroundColor: 'rgba(255,138,80,0.05)', borderColor: 'rgba(255,138,80,0.4)' }}
        >
          <div className="font-bold mb-3" style={{ color: data.zones.verify.color }}>
            {data.zones.verify.label}
          </div>
          <div className="space-y-2">
            {verifyItems.map((item: any) => (
              <div
                key={item.id}
                className="px-4 py-2 rounded-lg border"
                style={{
                  backgroundColor: 'rgba(255,138,80,0.12)',
                  borderColor: 'rgba(255,138,80,0.4)',
                  color: colors.textPrimary
                }}
              >
                {item.text}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
