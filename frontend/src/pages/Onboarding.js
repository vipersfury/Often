import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight } from "lucide-react";

const screens = [
  {
    id: 0,
    emoji: null,
    title: "See someone often?",
    subtitle: "That colleague, gym regular, or classmate you keep noticing — but never know if they notice you back.",
    detail: "Often is for offices, gyms, and colleges.",
    color: "from-indigo-950/80 to-transparent",
  },
  {
    id: 1,
    title: "We check if it's mutual.",
    subtitle: "No public profiles. No unsolicited messages. Just a quiet, private check to see if the feeling goes both ways.",
    detail: "Verified locations. Real identities.",
    color: "from-rose-950/80 to-transparent",
  },
  {
    id: 2,
    title: "Only when both want it.",
    subtitle: "Your privacy is protected at every step. You're always in control — and no one knows unless it's mutual.",
    detail: "Consent-first. Safety by design.",
    color: "from-indigo-900/80 to-transparent",
  },
];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const navigate = useNavigate();

  const next = () => {
    if (step < 2) setStep(step + 1);
    else navigate("/auth");
  };

  return (
    <div className="app-container bg-background flex flex-col overflow-hidden">
      {/* Background illustration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute -top-20 -right-20 w-80 h-80 rounded-full opacity-10"
          style={{ background: "radial-gradient(circle, hsl(var(--accent)) 0%, transparent 70%)" }}
        />
        <div
          className="absolute -bottom-20 -left-20 w-60 h-60 rounded-full opacity-8"
          style={{ background: "radial-gradient(circle, hsl(214, 60%, 40%) 0%, transparent 70%)" }}
        />
      </div>

      {/* Skip */}
      {step < 2 && (
        <button
          data-testid="onboarding-skip"
          onClick={() => navigate("/auth")}
          className="absolute top-10 right-6 text-muted-foreground text-sm z-10 hover:text-foreground transition-colors"
        >
          Skip
        </button>
      )}

      {/* Logo */}
      <div className="pt-16 px-8">
        <span className="text-sm font-semibold tracking-[0.3em] text-muted-foreground uppercase">Often</span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -30 }}
          transition={{ duration: 0.45, ease: [0.25, 0.1, 0.25, 1] }}
          className="flex-1 flex flex-col justify-center px-8 pt-8 pb-4"
        >
          {/* Visual */}
          <div className="relative h-52 mb-10 flex items-center justify-center">
            <div className="w-36 h-36 rounded-full bg-secondary/60 flex items-center justify-center relative">
              <div className="w-24 h-24 rounded-full bg-accent/15 flex items-center justify-center">
                <div className="w-14 h-14 rounded-full bg-accent/25" />
              </div>
              {step === 1 && (
                <>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -right-6 -top-2 w-10 h-10 rounded-full bg-card border border-white/10 flex items-center justify-center"
                  >
                    <div className="w-5 h-5 rounded-full bg-accent/40" />
                  </motion.div>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.15 }}
                    className="absolute -left-6 -bottom-2 w-10 h-10 rounded-full bg-card border border-white/10 flex items-center justify-center"
                  >
                    <div className="w-5 h-5 rounded-full bg-indigo-400/40" />
                  </motion.div>
                </>
              )}
              {step === 2 && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -right-3 -top-3 w-12 h-12 rounded-full bg-verified/20 flex items-center justify-center"
                >
                  <div className="w-6 h-6 rounded-full bg-verified/60" />
                </motion.div>
              )}
            </div>
          </div>

          <div className="mb-3">
            <span className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
              {step + 1} of 3
            </span>
          </div>

          <h1 className="text-4xl font-bold text-foreground font-manrope mb-4 leading-tight">
            {screens[step].title}
          </h1>
          <p className="text-muted-foreground text-base leading-relaxed mb-4">
            {screens[step].subtitle}
          </p>
          <span className="text-xs font-semibold uppercase tracking-widest text-accent/80">
            {screens[step].detail}
          </span>
        </motion.div>
      </AnimatePresence>

      {/* Bottom */}
      <div className="px-8 pb-14">
        <div className="flex gap-2 mb-8">
          {screens.map((_, i) => (
            <motion.div
              key={i}
              animate={{ width: i === step ? 32 : 8 }}
              transition={{ duration: 0.3 }}
              className={`h-1 rounded-full ${i === step ? "bg-accent" : "bg-secondary"}`}
            />
          ))}
        </div>

        <button
          data-testid="onboarding-next"
          onClick={next}
          className="w-full bg-foreground text-background rounded-full h-14 font-semibold text-base flex items-center justify-center gap-2 hover:bg-foreground/90 active:scale-95 transition-transform duration-150"
        >
          {step < 2 ? "Continue" : "Get Started"}
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}
