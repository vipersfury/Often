import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, Phone, Mail, ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { useAuth } from "@/contexts/AuthContext";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function getRedirectPath(user) {
  if (!user) return "/verify-location";
  const step = user.setup_step;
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
  const [form, setForm] = useState({ name: "", gender: "", email: "", phone: "", password: "", otp: "" });

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSignup = async () => {
    if (!form.name.trim()) return toast.error("Please enter your name");
    if (!form.gender) return toast.error("Please select your gender");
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
      toast.success(`OTP sent! ${otpRes.data.dev_otp ? `(Dev: ${otpRes.data.dev_otp})` : ""}`);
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
      toast.error(e.response?.data?.detail || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    setLoading(true);
    try {
      if (authMethod === "phone") {
        const otpRes = await axios.post(`${API}/auth/send-otp`, { phone: form.phone.trim() });
        toast.success(`OTP sent! ${otpRes.data.dev_otp ? `(Dev: ${otpRes.data.dev_otp})` : ""}`);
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
      toast.error(e.response?.data?.detail || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const resendOTP = async () => {
    const key = authMethod === "email" ? { email: form.email.trim() } : { phone: form.phone.trim() };
    try {
      const res = await axios.post(`${API}/auth/send-otp`, key);
      toast.success(`New OTP sent! ${res.data.dev_otp ? `(Dev: ${res.data.dev_otp})` : ""}`);
    } catch {
      toast.error("Failed to resend OTP");
    }
  };

  return (
    <div className="app-container bg-background flex flex-col min-h-screen px-6 pb-10">
      {/* Header */}
      <div className="pt-14 pb-8">
        <span className="text-sm font-semibold tracking-[0.3em] text-muted-foreground uppercase block mb-8">
          Often
        </span>
        <h1 className="text-4xl font-bold text-foreground font-manrope mb-2">
          {mode === "signup" ? "Create account" : "Welcome back"}
        </h1>
        <p className="text-muted-foreground text-base">
          {mode === "signup" ? "Find who finds you." : "Continue your journey."}
        </p>
      </div>

      {/* Mode toggle */}
      <div className="flex bg-secondary/60 rounded-full p-1 mb-8">
        {["signup", "login"].map((m) => (
          <button
            key={m}
            data-testid={`auth-mode-${m}`}
            onClick={() => { setMode(m); setStep(1); }}
            className={`flex-1 py-2.5 rounded-full text-sm font-semibold transition-all duration-200 ${
              mode === m ? "bg-foreground text-background shadow-md" : "text-muted-foreground"
            }`}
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
          transition={{ duration: 0.3 }}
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
                    className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-medium transition-colors duration-200 ${
                      authMethod === m
                        ? "border-accent text-accent bg-accent/10"
                        : "border-border text-muted-foreground hover:border-border/80"
                    }`}
                  >
                    {m === "email" ? <Mail size={15} /> : <Phone size={15} />}
                    {m === "email" ? "Email" : "Phone"}
                  </button>
                ))}
              </div>

              {/* Signup fields */}
              {mode === "signup" && (
                <>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/80 block mb-2">
                      Your first name
                    </label>
                    <input
                      data-testid="auth-name-input"
                      value={form.name}
                      onChange={set("name")}
                      className="w-full bg-transparent border-b-2 border-border focus:border-accent py-3 text-lg placeholder:text-muted-foreground/50 text-foreground outline-none transition-colors duration-200"
                      placeholder="First name only"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/80 block mb-3">
                      I am a
                    </label>
                    <div className="flex gap-3">
                      {[
                        { value: "female", label: "Woman" },
                        { value: "male", label: "Man" },
                      ].map(({ value, label }) => (
                        <button
                          key={value}
                          data-testid={`auth-gender-${value}`}
                          onClick={() => setForm((f) => ({ ...f, gender: value }))}
                          className={`flex-1 py-3 rounded-2xl border font-semibold text-sm transition-all duration-200 ${
                            form.gender === value
                              ? value === "female"
                                ? "border-accent bg-accent/15 text-accent"
                                : "border-foreground/30 bg-secondary text-foreground"
                              : "border-border text-muted-foreground hover:border-border/70"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Email / Phone fields */}
              {authMethod === "email" ? (
                <>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/80 block mb-2">
                      Email
                    </label>
                    <input
                      data-testid="auth-email-input"
                      type="email"
                      value={form.email}
                      onChange={set("email")}
                      className="w-full bg-transparent border-b-2 border-border focus:border-accent py-3 text-lg placeholder:text-muted-foreground/50 text-foreground outline-none transition-colors duration-200"
                      placeholder="you@example.com"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/80 block mb-2">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        data-testid="auth-password-input"
                        type={showPassword ? "text" : "password"}
                        value={form.password}
                        onChange={set("password")}
                        className="w-full bg-transparent border-b-2 border-border focus:border-accent py-3 text-lg placeholder:text-muted-foreground/50 text-foreground outline-none transition-colors duration-200 pr-10"
                        placeholder="••••••••"
                      />
                      <button
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute right-0 bottom-3 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div>
                  <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/80 block mb-2">
                    Phone number
                  </label>
                  <input
                    data-testid="auth-phone-input"
                    type="tel"
                    value={form.phone}
                    onChange={set("phone")}
                    className="w-full bg-transparent border-b-2 border-border focus:border-accent py-3 text-lg placeholder:text-muted-foreground/50 text-foreground outline-none transition-colors duration-200"
                    placeholder="+1 234 567 8900"
                  />
                </div>
              )}

              <div className="mt-auto pt-4">
                <button
                  data-testid="auth-submit-btn"
                  onClick={mode === "signup" ? handleSignup : handleLogin}
                  disabled={loading}
                  className="w-full bg-foreground text-background rounded-full h-14 font-semibold text-base hover:bg-foreground/90 active:scale-95 transition-transform duration-150 disabled:opacity-50"
                >
                  {loading ? "..." : mode === "signup" ? "Create Account" : "Sign In"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-6 flex-1">
              <button onClick={() => setStep(1)} className="flex items-center gap-2 text-muted-foreground text-sm w-fit hover:text-foreground transition-colors">
                <ChevronLeft size={16} /> Back
              </button>
              <div>
                <h2 className="text-2xl font-bold font-manrope text-foreground mb-2">Verify it's you</h2>
                <p className="text-muted-foreground text-sm">
                  Enter the 6-digit code sent to{" "}
                  <span className="text-foreground font-medium">
                    {authMethod === "email" ? form.email : form.phone}
                  </span>
                </p>
              </div>

              <input
                data-testid="auth-otp-input"
                value={form.otp}
                onChange={set("otp")}
                maxLength={6}
                className="w-full bg-transparent border-b-2 border-border focus:border-accent py-3 text-3xl tracking-[0.5em] text-center placeholder:text-muted-foreground/50 text-foreground outline-none transition-colors duration-200"
                placeholder="000000"
              />

              <div className="mt-auto flex flex-col gap-3 pt-4">
                <button
                  data-testid="auth-verify-btn"
                  onClick={mode === "signup" ? handleVerifyOTP : handleLoginWithOTP}
                  disabled={loading || form.otp.length !== 6}
                  className="w-full bg-foreground text-background rounded-full h-14 font-semibold text-base hover:bg-foreground/90 active:scale-95 transition-transform duration-150 disabled:opacity-50"
                >
                  {loading ? "Verifying..." : "Verify Code"}
                </button>
                <button
                  onClick={resendOTP}
                  className="text-muted-foreground text-sm text-center hover:text-foreground transition-colors"
                >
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
