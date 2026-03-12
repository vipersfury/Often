import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Building2, Dumbbell, GraduationCap, ChevronRight, MapPin, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { useAuth } from "@/contexts/AuthContext";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const locationTypes = [
  { id: "office", icon: Building2, label: "Office", subtitle: "Work email required" },
  { id: "gym", icon: Dumbbell, label: "Gym", subtitle: "Membership email" },
  { id: "college", icon: GraduationCap, label: "College", subtitle: "College email (.edu)" },
];

export default function VerifyLocation() {
  const { token, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [locationType, setLocationType] = useState("");
  const [locationEmail, setLocationEmail] = useState("");
  const [locationName, setLocationName] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoCapt, setGeoCapt] = useState(false);

  const headers = { Authorization: `Bearer ${token}` };

  const sendOTP = async () => {
    if (!locationEmail.trim()) return toast.error("Please enter your email");
    setLoading(true);
    try {
      const res = await axios.post(`${API}/auth/send-otp`, { email: locationEmail.trim().toLowerCase() });
      toast.success(`OTP sent! ${res.data.dev_otp ? `(Dev: ${res.data.dev_otp})` : ""}`);
      setStep(3);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const captureGeo = () => {
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await axios.post(
            `${API}/profile/verify-geo`,
            { lat: pos.coords.latitude, lng: pos.coords.longitude, location_name: locationName || locationType, location_type: locationType },
            { headers }
          );
          setGeoCapt(true);
          toast.success("Location captured");
        } catch {
          toast.error("Could not save location");
        } finally {
          setGeoLoading(false);
        }
      },
      () => {
        setGeoLoading(false);
        toast.error("GPS not available. You can skip this step.");
      }
    );
  };

  const verifyAndContinue = async () => {
    if (otp.length !== 6) return toast.error("Enter the 6-digit code");
    setLoading(true);
    try {
      const res = await axios.post(
        `${API}/profile/verify-location-email`,
        { location_type: locationType, location_email: locationEmail.trim().toLowerCase(), location_name: locationName || undefined, otp },
        { headers }
      );
      await refreshUser();
      toast.success("Location verified!");
      navigate("/create-profile");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const getEmailHint = () => {
    if (locationType === "office") return "your-name@company.com";
    if (locationType === "college") return "your-name@university.edu";
    return "your-name@gym.com";
  };

  return (
    <div className="app-container bg-background flex flex-col min-h-screen px-6 pb-10">
      <div className="pt-14 pb-6">
        <span className="text-sm font-semibold tracking-[0.3em] text-muted-foreground uppercase block mb-8">
          Step 1 of 3
        </span>
        <h1 className="text-4xl font-bold text-foreground font-manrope mb-2">Verify your location</h1>
        <p className="text-muted-foreground text-base">
          This connects you only with people at the same place.
        </p>
      </div>

      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div key="step1" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex flex-col gap-4 flex-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/80 mb-2">
              Where do you see them?
            </p>
            {locationTypes.map(({ id, icon: Icon, label, subtitle }) => (
              <button
                key={id}
                data-testid={`location-type-${id}`}
                onClick={() => setLocationType(id)}
                className={`flex items-center gap-4 p-5 rounded-2xl border transition-all duration-200 text-left ${
                  locationType === id
                    ? "border-accent bg-accent/10"
                    : "border-border bg-secondary/30 hover:border-border/70"
                }`}
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${locationType === id ? "bg-accent/20" : "bg-secondary"}`}>
                  <Icon size={22} className={locationType === id ? "text-accent" : "text-muted-foreground"} />
                </div>
                <div>
                  <p className={`font-semibold ${locationType === id ? "text-foreground" : "text-foreground"}`}>{label}</p>
                  <p className="text-sm text-muted-foreground">{subtitle}</p>
                </div>
                {locationType === id && <CheckCircle size={18} className="text-accent ml-auto" />}
              </button>
            ))}

            <div className="mt-auto pt-4">
              <button
                data-testid="location-type-next"
                onClick={() => locationType && setStep(2)}
                disabled={!locationType}
                className="w-full bg-foreground text-background rounded-full h-14 font-semibold text-base hover:bg-foreground/90 active:scale-95 transition-transform duration-150 disabled:opacity-40"
              >
                Continue
              </button>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="step2" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex flex-col gap-6 flex-1">
            <div className="flex items-center gap-3 p-4 bg-secondary/30 rounded-2xl border border-border">
              <div className="w-10 h-10 rounded-xl bg-accent/15 flex items-center justify-center">
                {locationType === "office" && <Building2 size={18} className="text-accent" />}
                {locationType === "gym" && <Dumbbell size={18} className="text-accent" />}
                {locationType === "college" && <GraduationCap size={18} className="text-accent" />}
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground capitalize">{locationType}</p>
                <p className="text-xs text-muted-foreground">Email verification</p>
              </div>
            </div>

            {locationType === "gym" && (
              <div>
                <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/80 block mb-2">
                  Gym name
                </label>
                <input
                  data-testid="location-gym-name"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  className="w-full bg-transparent border-b-2 border-border focus:border-accent py-3 text-lg placeholder:text-muted-foreground/50 text-foreground outline-none transition-colors duration-200"
                  placeholder="e.g. FitLife Gym, Anytime Fitness"
                />
              </div>
            )}

            <div>
              <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/80 block mb-2">
                {locationType === "office" ? "Work email" : locationType === "college" ? "College email" : "Membership email"}
              </label>
              <input
                data-testid="location-email-input"
                type="email"
                value={locationEmail}
                onChange={(e) => setLocationEmail(e.target.value)}
                className="w-full bg-transparent border-b-2 border-border focus:border-accent py-3 text-lg placeholder:text-muted-foreground/50 text-foreground outline-none transition-colors duration-200"
                placeholder={getEmailHint()}
              />
            </div>

            {/* Optional GPS */}
            <div className="p-4 bg-secondary/20 rounded-2xl border border-border">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <MapPin size={16} className={geoCapt ? "text-verified" : "text-muted-foreground"} />
                  <span className="text-sm font-medium text-foreground">GPS verification</span>
                  <span className="text-xs text-muted-foreground">(optional)</span>
                </div>
                {geoCapt && <CheckCircle size={16} className="text-verified" />}
              </div>
              <p className="text-xs text-muted-foreground mb-3">Adds an extra layer of trust to your profile.</p>
              <button
                data-testid="location-gps-btn"
                onClick={captureGeo}
                disabled={geoLoading || geoCapt}
                className="text-xs font-semibold text-accent hover:text-accent/80 transition-colors disabled:opacity-50"
              >
                {geoLoading ? "Detecting..." : geoCapt ? "Captured" : "Capture my location"}
              </button>
            </div>

            <div className="mt-auto flex flex-col gap-3">
              <button
                data-testid="location-send-otp"
                onClick={sendOTP}
                disabled={loading}
                className="w-full bg-foreground text-background rounded-full h-14 font-semibold text-base hover:bg-foreground/90 active:scale-95 transition-transform duration-150 disabled:opacity-50"
              >
                {loading ? "Sending..." : "Send verification code"}
              </button>
              <button onClick={() => setStep(1)} className="text-muted-foreground text-sm text-center hover:text-foreground transition-colors">
                Change location type
              </button>
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div key="step3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex flex-col gap-6 flex-1">
            <div>
              <h2 className="text-2xl font-bold font-manrope text-foreground mb-2">Enter the code</h2>
              <p className="text-muted-foreground text-sm">
                Sent to <span className="text-foreground font-medium">{locationEmail}</span>
              </p>
            </div>

            <input
              data-testid="location-otp-input"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              maxLength={6}
              className="w-full bg-transparent border-b-2 border-border focus:border-accent py-3 text-3xl tracking-[0.5em] text-center placeholder:text-muted-foreground/50 text-foreground outline-none transition-colors duration-200"
              placeholder="000000"
            />

            <div className="mt-auto flex flex-col gap-3">
              <button
                data-testid="location-verify-btn"
                onClick={verifyAndContinue}
                disabled={loading || otp.length !== 6}
                className="w-full bg-foreground text-background rounded-full h-14 font-semibold text-base hover:bg-foreground/90 active:scale-95 transition-transform duration-150 disabled:opacity-50"
              >
                {loading ? "Verifying..." : "Verify & Continue"}
              </button>
              <button
                onClick={() => { setStep(2); setOtp(""); }}
                className="text-muted-foreground text-sm text-center hover:text-foreground transition-colors"
              >
                Back
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
