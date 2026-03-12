import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, Heart, Shield, Users } from "lucide-react";

const screens = [
  {
    id: 0,
    badge: "Consent-first connections",
    headline: ["See someone", "often?"],
    sub: "That colleague, gym regular, or classmate you keep noticing — we help you find out if it's mutual.",
    detail: "Offices · Gyms · Colleges",
  },
  {
    id: 1,
    badge: "Verified locations only",
    headline: ["We check if", "it's mutual."],
    sub: "No public profiles. No unsolicited messages. A quiet, private check to see if the feeling goes both ways.",
    detail: "Real identities. Real places.",
  },
  {
    id: 2,
    badge: "Safety by design",
    headline: ["Only when", "both want it."],
    sub: "Your privacy is protected at every step. No one knows unless it's truly mutual.",
    detail: "Consent first. Always.",
  },
];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const navigate = useNavigate();

  const next = () => (step < 2 ? setStep(step + 1) : navigate("/auth"));

  const icons = [
    <Users size={28} className="text-accent" />,
    <Heart size={28} className="text-accent" />,
    <Shield size={28} className="text-accent" />,
  ];

  return (
    <div className="app-container bg-background flex flex-col min-h-screen relative overflow-hidden">
      {/* Soft background blobs */}
      <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(233,150,147,0.18) 0%, transparent 70%)" }} />
      <div className="absolute -bottom-32 -left-20 w-80 h-80 rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(42,54,81,0.07) 0%, transparent 70%)" }} />

      {/* Top nav */}
      <div className="flex items-center justify-between px-6 pt-12 pb-4 relative z-10">
        <div className="flex items-center gap-2">
          <Heart size={16} fill="#E99693" className="text-accent" />
          <span className="font-manrope font-bold text-foreground tracking-wide">Often</span>
        </div>
        {step < 2 && (
          <button
            data-testid="onboarding-skip"
            onClick={() => navigate("/auth")}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors font-medium"
          >
            Skip
          </button>
        )}
      </div>

      {/* Main content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -28 }}
          transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
          className="flex-1 flex flex-col px-6 pt-6 pb-4 relative z-10"
        >
          {/* Badge */}
          <div className="mb-8 self-start">
            <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-accent/30 bg-accent/8"
              style={{ backgroundColor: "rgba(233,150,147,0.09)" }}>
              <div className="w-5 h-5 flex items-center justify-center">{icons[step]}</div>
              <span className="text-xs font-semibold text-accent" style={{ color: "#E99693" }}>
                {screens[step].badge}
              </span>
            </div>
          </div>

          {/* Visual circle */}
          <div className="flex items-center justify-center mb-10">
            <div className="w-36 h-36 rounded-full flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, rgba(233,150,147,0.15), rgba(42,54,81,0.08))" }}>
              <div className="w-24 h-24 rounded-full flex items-center justify-center"
                style={{ background: "rgba(255,255,255,0.8)", boxShadow: "0 4px 24px rgba(42,54,81,0.1)" }}>
                {icons[step]}
              </div>
            </div>
          </div>

          {/* Headline */}
          <h1 className="font-manrope font-bold text-foreground mb-4 leading-tight"
            style={{ fontSize: "clamp(36px, 9vw, 44px)", lineHeight: 1.15 }}>
            {screens[step].headline[0]}{" "}
            <span className="text-often" style={{ color: "#E99693" }}>
              {screens[step].headline[1]}
            </span>
          </h1>

          <p className="text-muted-foreground text-base leading-relaxed mb-5">
            {screens[step].sub}
          </p>

          <span className="text-xs font-bold uppercase tracking-[0.2em]" style={{ color: "#E99693" }}>
            {screens[step].detail}
          </span>
        </motion.div>
      </AnimatePresence>

      {/* Bottom */}
      <div className="px-6 pb-14 relative z-10">
        {/* Progress */}
        <div className="flex gap-2 mb-6">
          {screens.map((_, i) => (
            <motion.div
              key={i}
              animate={{ width: i === step ? 32 : 8 }}
              transition={{ duration: 0.3 }}
              className="h-1.5 rounded-full"
              style={{ backgroundColor: i === step ? "#E99693" : "#E0DEDC" }}
            />
          ))}
        </div>

        <button
          data-testid="onboarding-next"
          onClick={next}
          className="w-full rounded-full h-14 font-semibold text-base flex items-center justify-center gap-2 transition-all duration-150 active:scale-95"
          style={{ background: "#2A3651", color: "#F8F6F2" }}
        >
          {step < 2 ? "Continue" : "Start Safely"}
          <ChevronRight size={18} />
        </button>

        {step === 2 && (
          <button
            onClick={() => navigate("/auth")}
            className="w-full mt-3 rounded-full h-11 font-medium text-sm border text-muted-foreground hover:bg-secondary transition-colors"
            style={{ borderColor: "#E0DEDC" }}
          >
            Learn More
          </button>
        )}
      </div>
    </div>
  );
}
