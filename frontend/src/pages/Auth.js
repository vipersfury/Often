import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, Phone, Mail, ChevronLeft, Heart, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { useAuth } from "@/contexts/AuthContext";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function getRedirectPath(user) {
  const step = user?.setup_step;
  if (!step || step === "location") return "/verify-location";
  if (step === "profile") return "/create-profile";
  if (step === "face") return "/verify-face";
  if (step === "complete") return user.gender === "female" ? "/browse" : "/waiting";
  return "/verify-location";
}

export default function Auth() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("signup");
  const [authMethod, setAuthMethod] = useState("email");
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [devOtp, setDevOtp] = useState("");
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({ name: "", gender: "", email: "", phone: "", password: "", otp: "" });

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const autofillOtp = () => {
    setForm((f) => ({ ...f, otp: devOtp }));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSignup = async () => {
    if (!form.name.trim()) return toast.error("Please enter your name");
    if (!form.gender) return toast.error("Please select Woman or Man");
    if (authMethod === "email" && (!form.email || !form.password)) return toast.error("Please enter email and password");
    if (authMethod === "phone" && !form.phone) return toast.error("Please enter your phone number");

    setLoading(true);
    try {
      await axios.post(`${API}/auth/signup`, {
        name: form.name.trim(),
        gender: form.gender,
        email: authMethod === "email" ? form.email.trim() : undefined,
        phone: authMethod === "phone" ? form.phone.trim() : undefined,
        password: authMethod === "email" ? form.password : undefined,
      });
      const otpKey = authMethod === "email" ? { email: form.email.trim() } : { phone: form.phone.trim() };
      const otpRes = await axios.post(`${API}/auth/send-otp`, otpKey);
      if (otpRes.data.dev_otp) {
        setDevOtp(otpRes.data.dev_otp);
        toast.info("Check the code shown below — no SMS service configured yet.");
      } else {
        toast.success("Verification code sent to your email!");
      }
      setStep(2);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (form.otp.length !== 6) return toast.error("Enter the 6-digit code");
    setLoading(true);
    try {
      const res = await axios.post(`${API}/auth/verify-otp`, {
        email: authMethod === "email" ? form.email.trim() : undefined,
        phone: authMethod === "phone" ? form.phone.trim() : undefined,
        otp: form.otp,
      });
      if (res.data.token) {
        login(res.data.token, res.data.user);
        navigate(getRedirectPath(res.data.user));
      }
    } catch (e) {
      toast.error(e.response?.data?.detail || "Invalid code");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    setLoading(true);
    try {
      if (authMethod === "phone") {
        const otpRes = await axios.post(`${API}/auth/send-otp`, { phone: form.phone.trim() });
        if (otpRes.data.dev_otp) {
          setDevOtp(otpRes.data.dev_otp);
          toast.info("Check the code shown below.");
        }
        setStep(2);
      } else {
        const res = await axios.post(`${API}/auth/login`, {
          email: form.email.trim(),
          password: form.password,
        });
        login(res.data.token, res.data.user);
        navigate(getRedirectPath(res.data.user));
      }
    } catch (e) {
      toast.error(e.response?.data?.detail || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleLoginWithOTP = async () => {
    if (form.otp.length !== 6) return toast.error("Enter the 6-digit code");
    setLoading(true);
    try {
      const res = await axios.post(`${API}/auth/verify-otp`, {
        phone: form.phone.trim(),
        otp: form.otp,
      });
      if (res.data.token) {
        login(res.data.token, res.data.user);
        navigate(getRedirectPath(res.data.user));
      }
    } catch (e) {
      toast.error(e.response?.data?.detail || "Invalid code");
    } finally {
      setLoading(false);
    }
  };

  const resendOTP = async () => {
    const key = authMethod === "email" ? { email: form.email.trim() } : { phone: form.phone.trim() };
    try {
      const res = await axios.post(`${API}/auth/send-otp`, key);
      if (res.data.dev_otp) {
        setDevOtp(res.data.dev_otp);
        toast.info("New code generated — see below.");
      } else {
        toast.success("New code sent to your email");
      }
    } catch {
      toast.error("Failed to resend code");
    }
  };

  return (
    <div className="app-container bg-background flex flex-col min-h-screen px-6 pb-10">
      {/* Header */}
      <div className="pt-12 pb-8">
        <div className="flex items-center gap-2 mb-8">
          <Heart size={16} fill="#E99693" className="text-accent" />
          <span className="font-manrope font-bold text-foreground tracking-wide">Often</span>
        </div>
        <h1 className="text-4xl font-bold text-foreground font-manrope mb-2">
          {mode === "signup" ? "Create account" : "Welcome back"}
        </h1>
        <p className="text-muted-foreground">
          {mode === "signup" ? "Find who finds you." : "Continue your journey."}
        </p>
      </div>

      {/* Mode toggle */}
      <div className="flex bg-secondary rounded-full p-1 mb-8" style={{ backgroundColor: "#EDE8DF" }}>
        {["signup", "login"].map((m) => (
          <button
            key={m}
            data-testid={`auth-mode-${m}`}
            onClick={() => { setMode(m); setStep(1); setDevOtp(""); }}
            className="flex-1 py-2.5 rounded-full text-sm font-semibold transition-all duration-200"
            style={mode === m ? { background: "#2A3651", color: "#F8F6F2" } : { color: "#5B5E6E" }}
          >
            {m === "signup" ? "Sign Up" : "Sign In"}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`${mode}-${step}`}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.25 }}
          className="flex-1 flex flex-col"
        >
          {step === 1 ? (
            <div className="flex flex-col gap-6 flex-1">
              {/* Auth method */}
              <div className="flex gap-3">
                {["email", "phone"].map((m) => (
                  <button
                    key={m}
                    data-testid={`auth-method-${m}`}
                    onClick={() => setAuthMethod(m)}
                    className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors duration-200 border"
                    style={authMethod === m
                      ? { borderColor: "#E99693", color: "#E99693", backgroundColor: "rgba(233,150,147,0.08)" }
                      : { borderColor: "#E0DEDC", color: "#5B5E6E" }}
                  >
                    {m === "email" ? <Mail size={14} /> : <Phone size={14} />}
                    {m === "email" ? "Email" : "Phone"}
                  </button>
                ))}
              </div>

              {mode === "signup" && (
                <>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-widest block mb-2" style={{ color: "#5B5E6E" }}>
                      Your first name
                    </label>
                    <input
                      data-testid="auth-name-input"
                      value={form.name}
                      onChange={set("name")}
                      className="w-full bg-transparent border-b-2 py-3 text-lg outline-none transition-colors duration-200"
                      style={{ borderColor: "#E0DEDC", color: "#2A3651" }}
                      onFocus={e => e.target.style.borderColor = "#E99693"}
                      onBlur={e => e.target.style.borderColor = "#E0DEDC"}
                      placeholder="First name only"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-widest block mb-3" style={{ color: "#5B5E6E" }}>
                      I am a
                    </label>
                    <div className="flex gap-3">
                      {[{ value: "female", label: "Woman" }, { value: "male", label: "Man" }].map(({ value, label }) => (
                        <button
                          key={value}
                          data-testid={`auth-gender-${value}`}
                          onClick={() => setForm((f) => ({ ...f, gender: value }))}
                          className="flex-1 py-3 rounded-2xl border font-semibold text-sm transition-all duration-200"
                          style={form.gender === value
                            ? value === "female"
                              ? { borderColor: "#E99693", backgroundColor: "rgba(233,150,147,0.1)", color: "#E99693" }
                              : { borderColor: "#2A3651", backgroundColor: "rgba(42,54,81,0.08)", color: "#2A3651" }
                            : { borderColor: "#E0DEDC", color: "#5B5E6E" }}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {authMethod === "email" ? (
                <>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-widest block mb-2" style={{ color: "#5B5E6E" }}>
                      Email
                    </label>
                    <input
                      data-testid="auth-email-input"
                      type="email"
                      value={form.email}
                      onChange={set("email")}
                      className="w-full bg-transparent border-b-2 py-3 text-lg outline-none transition-colors"
                      style={{ borderColor: "#E0DEDC", color: "#2A3651" }}
                      onFocus={e => e.target.style.borderColor = "#E99693"}
                      onBlur={e => e.target.style.borderColor = "#E0DEDC"}
                      placeholder="you@example.com"
                    />
                  </div>
                  <div className="relative">
                    <label className="text-xs font-semibold uppercase tracking-widest block mb-2" style={{ color: "#5B5E6E" }}>
                      Password
                    </label>
                    <input
                      data-testid="auth-password-input"
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={set("password")}
                      className="w-full bg-transparent border-b-2 py-3 text-lg outline-none transition-colors pr-10"
                      style={{ borderColor: "#E0DEDC", color: "#2A3651" }}
                      onFocus={e => e.target.style.borderColor = "#E99693"}
                      onBlur={e => e.target.style.borderColor = "#E0DEDC"}
                      placeholder="••••••••"
                    />
                    <button onClick={() => setShowPassword(s => !s)} className="absolute right-0 bottom-3" style={{ color: "#5B5E6E" }}>
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </>
              ) : (
                <div>
                  <label className="text-xs font-semibold uppercase tracking-widest block mb-2" style={{ color: "#5B5E6E" }}>
                    Phone number
                  </label>
                  <input
                    data-testid="auth-phone-input"
                    type="tel"
                    value={form.phone}
                    onChange={set("phone")}
                    className="w-full bg-transparent border-b-2 py-3 text-lg outline-none transition-colors"
                    style={{ borderColor: "#E0DEDC", color: "#2A3651" }}
                    onFocus={e => e.target.style.borderColor = "#E99693"}
                    onBlur={e => e.target.style.borderColor = "#E0DEDC"}
                    placeholder="+1 234 567 8900"
                  />
                </div>
              )}

              <div className="mt-auto pt-4">
                <button
                  data-testid="auth-submit-btn"
                  onClick={mode === "signup" ? handleSignup : handleLogin}
                  disabled={loading}
                  className="w-full rounded-full h-14 font-semibold text-base transition-all active:scale-95 disabled:opacity-50"
                  style={{ background: "#2A3651", color: "#F8F6F2" }}
                >
                  {loading ? "..." : mode === "signup" ? "Create Account" : "Sign In"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-5 flex-1">
              <button onClick={() => setStep(1)} className="flex items-center gap-2 text-sm w-fit hover:text-foreground transition-colors" style={{ color: "#5B5E6E" }}>
                <ChevronLeft size={16} /> Back
              </button>

              <div>
                <h2 className="text-2xl font-bold font-manrope text-foreground mb-1">Verify it's you</h2>
                <p className="text-sm" style={{ color: "#5B5E6E" }}>
                  {authMethod === "email"
                    ? `Check ${form.email} for your code`
                    : `Enter the code for ${form.phone}`}
                </p>
              </div>

              {/* Dev OTP display — shown for phone or if email failed */}
              {devOtp && (
                <div className="p-4 rounded-2xl border" style={{ backgroundColor: "rgba(233,150,147,0.06)", borderColor: "rgba(233,150,147,0.3)" }}>
                  <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: "#E99693" }}>
                    Your verification code
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-3xl font-bold tracking-[0.4em] font-mono" style={{ color: "#2A3651" }}>
                      {devOtp}
                    </span>
                    <button
                      onClick={autofillOtp}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors"
                      style={{ background: "rgba(42,54,81,0.08)", color: "#2A3651" }}
                    >
                      {copied ? <Check size={13} /> : <Copy size={13} />}
                      {copied ? "Filled" : "Use this"}
                    </button>
                  </div>
                </div>
              )}

              <input
                data-testid="auth-otp-input"
                value={form.otp}
                onChange={set("otp")}
                maxLength={6}
                className="w-full bg-card border-2 rounded-2xl py-4 text-3xl tracking-[0.5em] text-center outline-none transition-colors"
                style={{ borderColor: form.otp.length > 0 ? "#E99693" : "#E0DEDC", color: "#2A3651" }}
                placeholder="——————"
              />

              <div className="mt-auto flex flex-col gap-3">
                <button
                  data-testid="auth-verify-btn"
                  onClick={mode === "signup" ? handleVerifyOTP : handleLoginWithOTP}
                  disabled={loading || form.otp.length !== 6}
                  className="w-full rounded-full h-14 font-semibold text-base transition-all active:scale-95 disabled:opacity-50"
                  style={{ background: "#2A3651", color: "#F8F6F2" }}
                >
                  {loading ? "Verifying..." : "Verify Code"}
                </button>
                <button onClick={resendOTP} className="text-sm text-center transition-colors" style={{ color: "#5B5E6E" }}>
                  Resend code
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
