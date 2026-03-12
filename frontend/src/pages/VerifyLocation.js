import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Building2, Dumbbell, GraduationCap, Search, MapPin, CheckCircle, ChevronRight, ChevronLeft, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { useAuth } from "@/contexts/AuthContext";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const locationTypes = [
  { id: "office", icon: Building2, label: "Office", subtitle: "Verify with work email" },
  { id: "gym", icon: Dumbbell, label: "Gym", subtitle: "Verify with GPS location" },
  { id: "college", icon: GraduationCap, label: "College", subtitle: "Verify with college email" },
];

function useDebounce(fn, delay) {
  const timer = useRef(null);
  return useCallback((...args) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => fn(...args), delay);
  }, [fn, delay]);
}

export default function VerifyLocation() {
  const { token, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: type, 2: search, 3: email/gps, 4: otp
  const [locationType, setLocationType] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [locationEmail, setLocationEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [devOtp, setDevOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsVerified, setGpsVerified] = useState(false);

  const headers = { Authorization: `Bearer ${token}` };

  const doSearch = useCallback(async (q, type) => {
    if (!q || q.trim().length < 2) { setSearchResults([]); return; }
    setSearching(true);
    try {
      const res = await axios.get(`${API}/profile/location-search`, {
        params: { q: q.trim(), location_type: type },
        headers,
      });
      setSearchResults(res.data);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  }, [token]);

  const debouncedSearch = useDebounce(doSearch, 600);

  useEffect(() => {
    debouncedSearch(searchQuery, locationType);
  }, [searchQuery, locationType]);

  const sendOTP = async () => {
    if (!locationEmail.trim()) return toast.error("Please enter your email");
    setLoading(true);
    try {
      const res = await axios.post(`${API}/auth/send-otp`, { email: locationEmail.trim().toLowerCase() });
      if (res.data.dev_otp) {
        setDevOtp(res.data.dev_otp);
        toast.info("Check the code shown below");
      } else {
        toast.success("Verification code sent to your email!");
      }
      setStep(4);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to send code");
    } finally {
      setLoading(false);
    }
  };

  const verifyGymGPS = async () => {
    if (!selectedPlace) return toast.error("Please select your gym first");
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await axios.post(
            `${API}/profile/verify-gym-location`,
            {
              place_id: selectedPlace.place_id,
              place_name: selectedPlace.name,
              place_address: selectedPlace.address,
              place_lat: selectedPlace.lat,
              place_lng: selectedPlace.lng,
              user_lat: pos.coords.latitude,
              user_lng: pos.coords.longitude,
            },
            { headers }
          );
          await refreshUser();
          toast.success("Gym location verified!");
          navigate("/create-profile");
        } catch (e) {
          toast.error(e.response?.data?.detail || "GPS check failed");
        } finally {
          setGpsLoading(false);
        }
      },
      () => {
        setGpsLoading(false);
        toast.error("Please enable location access and try again");
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  const verifyAndContinue = async () => {
    if (otp.length !== 6) return toast.error("Enter the 6-digit code");
    setLoading(true);
    try {
      await axios.post(
        `${API}/profile/verify-location-email`,
        {
          location_type: locationType,
          location_email: locationEmail.trim().toLowerCase(),
          location_name: selectedPlace?.name,
          otp,
          place_id: selectedPlace?.place_id,
          place_address: selectedPlace?.address,
          place_lat: selectedPlace?.lat,
          place_lng: selectedPlace?.lng,
        },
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

  const emailHint = { office: "you@company.com", college: "you@university.edu", gym: "you@gym.com" }[locationType] || "you@example.com";
  const searchHint = { office: "e.g. Google, Microsoft, Deloitte", college: "e.g. MIT, Harvard, IIT Bombay", gym: "e.g. Planet Fitness, Gold's Gym" }[locationType] || "";

  return (
    <div className="app-container bg-background flex flex-col min-h-screen">
      {/* Header */}
      <div className="px-6 pt-12 pb-4">
        <div className="flex items-center justify-between mb-8">
          {step > 1 ? (
            <button onClick={() => setStep(s => s - 1)} className="flex items-center gap-1.5 text-sm font-medium" style={{ color: "#5B5E6E" }}>
              <ChevronLeft size={16} /> Back
            </button>
          ) : (
            <span className="text-xs font-bold tracking-[0.2em] uppercase" style={{ color: "#E99693" }}>Often</span>
          )}
          <div className="flex gap-1.5">
            {[1, 2, 3, 4].slice(0, locationType === "gym" ? 3 : 4).map(i => (
              <div key={i} className="h-1.5 rounded-full transition-all duration-300"
                style={{ width: i <= step ? 20 : 8, backgroundColor: i <= step ? "#E99693" : "#E0DEDC" }} />
            ))}
          </div>
        </div>

        <h1 className="text-3xl font-bold text-foreground font-manrope mb-1">
          {step === 1 && "Where do you see them?"}
          {step === 2 && `Find your ${locationType}`}
          {step === 3 && (locationType === "gym" ? "Confirm with GPS" : "Verify your email")}
          {step === 4 && "Enter the code"}
        </h1>
        <p className="text-sm" style={{ color: "#5B5E6E" }}>
          {step === 1 && "Select where you often see the person."}
          {step === 2 && `Search and select your exact ${locationType} to match with people there.`}
          {step === 3 && locationType !== "gym" && `Enter your ${locationType === "office" ? "work" : "college"} email for verification.`}
          {step === 3 && locationType === "gym" && "We'll confirm your presence using GPS."}
          {step === 4 && `Enter the code sent to ${locationEmail}`}
        </p>
      </div>

      <div className="px-6 pb-10 flex-1 flex flex-col">
        <AnimatePresence mode="wait">

          {/* STEP 1: Location Type */}
          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col gap-3 flex-1">
              {locationTypes.map(({ id, icon: Icon, label, subtitle }) => (
                <button
                  key={id}
                  data-testid={`location-type-${id}`}
                  onClick={() => setLocationType(id)}
                  className="flex items-center gap-4 p-5 rounded-2xl border text-left transition-all duration-200"
                  style={locationType === id
                    ? { borderColor: "#E99693", backgroundColor: "rgba(233,150,147,0.06)" }
                    : { borderColor: "#E0DEDC", backgroundColor: "#fff" }}
                >
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center transition-colors"
                    style={{ backgroundColor: locationType === id ? "rgba(233,150,147,0.12)" : "#F8F6F2" }}>
                    <Icon size={22} style={{ color: locationType === id ? "#E99693" : "#5B5E6E" }} />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold" style={{ color: "#2A3651" }}>{label}</p>
                    <p className="text-sm" style={{ color: "#5B5E6E" }}>{subtitle}</p>
                  </div>
                  {locationType === id && <CheckCircle size={18} style={{ color: "#E99693" }} />}
                </button>
              ))}
              <div className="mt-auto pt-4">
                <button
                  data-testid="location-type-next"
                  onClick={() => locationType && setStep(2)}
                  disabled={!locationType}
                  className="w-full rounded-full h-14 font-semibold text-base transition-all active:scale-95 disabled:opacity-40"
                  style={{ background: "#2A3651", color: "#F8F6F2" }}
                >
                  Continue <ChevronRight size={17} className="inline ml-1" />
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 2: Location Search */}
          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col gap-4 flex-1">
              {/* Search input */}
              <div className="relative">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: "#5B5E6E" }} />
                <input
                  data-testid="location-search-input"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-11 pr-10 py-4 rounded-2xl border text-sm outline-none transition-colors bg-card"
                  style={{ borderColor: searchQuery ? "#E99693" : "#E0DEDC", color: "#2A3651" }}
                  placeholder={searchHint}
                  autoFocus
                />
                {searchQuery && (
                  <button onClick={() => { setSearchQuery(""); setSearchResults([]); setSelectedPlace(null); }}
                    className="absolute right-4 top-1/2 -translate-y-1/2" style={{ color: "#5B5E6E" }}>
                    <X size={16} />
                  </button>
                )}
              </div>

              {/* Selected place */}
              {selectedPlace && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-3 p-4 rounded-2xl border"
                  style={{ borderColor: "#E99693", backgroundColor: "rgba(233,150,147,0.06)" }}
                >
                  <CheckCircle size={18} style={{ color: "#E99693" }} className="shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate" style={{ color: "#2A3651" }}>{selectedPlace.name}</p>
                    <p className="text-xs truncate" style={{ color: "#5B5E6E" }}>{selectedPlace.address}</p>
                  </div>
                  <button onClick={() => setSelectedPlace(null)} style={{ color: "#5B5E6E" }}><X size={15} /></button>
                </motion.div>
              )}

              {/* Search results */}
              {searching ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 size={22} className="animate-spin" style={{ color: "#E99693" }} />
                </div>
              ) : searchResults.length > 0 ? (
                <div className="flex flex-col gap-2 max-h-64 overflow-y-auto no-scrollbar">
                  {searchResults.map((place) => (
                    <button
                      key={place.place_id}
                      data-testid={`place-result-${place.place_id}`}
                      onClick={() => { setSelectedPlace(place); setSearchResults([]); setSearchQuery(place.name); }}
                      className="flex items-start gap-3 p-4 rounded-2xl border text-left transition-colors hover:bg-secondary"
                      style={{ borderColor: "#E0DEDC", backgroundColor: "#fff" }}
                    >
                      <MapPin size={16} className="shrink-0 mt-0.5" style={{ color: "#E99693" }} />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm" style={{ color: "#2A3651" }}>{place.name}</p>
                        <p className="text-xs" style={{ color: "#5B5E6E" }}>{place.address}</p>
                      </div>
                    </button>
                  ))}
                </div>
              ) : searchQuery.length >= 2 && !searching ? (
                <p className="text-sm text-center py-6" style={{ color: "#5B5E6E" }}>
                  No results found. Try a different search term.
                </p>
              ) : null}

              <div className="mt-auto">
                <button
                  data-testid="location-place-next"
                  onClick={() => setStep(3)}
                  disabled={!selectedPlace}
                  className="w-full rounded-full h-14 font-semibold text-base transition-all active:scale-95 disabled:opacity-40"
                  style={{ background: "#2A3651", color: "#F8F6F2" }}
                >
                  This is my {locationType} <ChevronRight size={17} className="inline ml-1" />
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 3: Email or GPS */}
          {step === 3 && (
            <motion.div key="s3" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col gap-5 flex-1">
              {/* Selected place summary */}
              <div className="flex items-center gap-3 p-4 rounded-2xl" style={{ backgroundColor: "#F8F6F2", border: "1px solid #E0DEDC" }}>
                <MapPin size={16} style={{ color: "#E99693" }} className="shrink-0" />
                <div>
                  <p className="font-semibold text-sm" style={{ color: "#2A3651" }}>{selectedPlace?.name}</p>
                  <p className="text-xs" style={{ color: "#5B5E6E" }}>{selectedPlace?.address}</p>
                </div>
              </div>

              {locationType === "gym" ? (
                <>
                  <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 px-4">
                    <div className="w-20 h-20 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: "rgba(233,150,147,0.1)" }}>
                      <MapPin size={30} style={{ color: "#E99693" }} />
                    </div>
                    <div>
                      <p className="font-semibold text-lg mb-2" style={{ color: "#2A3651" }}>Confirm with GPS</p>
                      <p className="text-sm leading-relaxed" style={{ color: "#5B5E6E" }}>
                        We'll check that you're near <strong>{selectedPlace?.name}</strong>. Please tap the button while you're at or close to the gym.
                      </p>
                    </div>
                    {gpsVerified && (
                      <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: "#2DB886" }}>
                        <CheckCircle size={16} /> Location confirmed!
                      </div>
                    )}
                  </div>
                  <button
                    data-testid="location-gps-verify-btn"
                    onClick={verifyGymGPS}
                    disabled={gpsLoading}
                    className="w-full rounded-full h-14 font-semibold text-base transition-all active:scale-95 disabled:opacity-50"
                    style={{ background: "#2A3651", color: "#F8F6F2" }}
                  >
                    {gpsLoading ? <><Loader2 size={17} className="inline animate-spin mr-2" />Checking location...</> : "Verify with GPS"}
                  </button>
                </>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-widest block mb-2" style={{ color: "#5B5E6E" }}>
                      {locationType === "office" ? "Work email" : "College email"}
                    </label>
                    <input
                      data-testid="location-email-input"
                      type="email"
                      value={locationEmail}
                      onChange={e => setLocationEmail(e.target.value)}
                      className="w-full bg-transparent border-b-2 py-3 text-lg outline-none transition-colors"
                      style={{ borderColor: "#E0DEDC", color: "#2A3651" }}
                      onFocus={e => e.target.style.borderColor = "#E99693"}
                      onBlur={e => e.target.style.borderColor = "#E0DEDC"}
                      placeholder={emailHint}
                    />
                  </div>
                  <p className="text-xs" style={{ color: "#5B5E6E" }}>
                    {locationType === "office"
                      ? "Use your work email (not Gmail/Yahoo). This confirms you belong to this organization."
                      : "Use your college-issued email to confirm enrollment."}
                  </p>
                  <div className="mt-auto">
                    <button
                      data-testid="location-send-otp"
                      onClick={sendOTP}
                      disabled={loading}
                      className="w-full rounded-full h-14 font-semibold text-base transition-all active:scale-95 disabled:opacity-50"
                      style={{ background: "#2A3651", color: "#F8F6F2" }}
                    >
                      {loading ? "Sending..." : "Send verification code"}
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          )}

          {/* STEP 4: OTP */}
          {step === 4 && (
            <motion.div key="s4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col gap-5 flex-1">
              {devOtp && (
                <div className="p-4 rounded-2xl border" style={{ backgroundColor: "rgba(233,150,147,0.06)", borderColor: "rgba(233,150,147,0.3)" }}>
                  <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: "#E99693" }}>Your verification code</p>
                  <div className="flex items-center justify-between">
                    <span className="text-3xl font-bold tracking-[0.4em] font-mono" style={{ color: "#2A3651" }}>{devOtp}</span>
                    <button onClick={() => setOtp(devOtp)} className="px-3 py-1.5 rounded-full text-xs font-semibold"
                      style={{ background: "rgba(42,54,81,0.08)", color: "#2A3651" }}>Use this</button>
                  </div>
                </div>
              )}

              <input
                data-testid="location-otp-input"
                value={otp}
                onChange={e => setOtp(e.target.value)}
                maxLength={6}
                className="w-full bg-card border-2 rounded-2xl py-4 text-3xl tracking-[0.5em] text-center outline-none transition-colors"
                style={{ borderColor: otp.length > 0 ? "#E99693" : "#E0DEDC", color: "#2A3651" }}
                placeholder="——————"
              />

              <div className="mt-auto flex flex-col gap-3">
                <button
                  data-testid="location-verify-btn"
                  onClick={verifyAndContinue}
                  disabled={loading || otp.length !== 6}
                  className="w-full rounded-full h-14 font-semibold text-base transition-all active:scale-95 disabled:opacity-50"
                  style={{ background: "#2A3651", color: "#F8F6F2" }}
                >
                  {loading ? "Verifying..." : "Verify & Continue"}
                </button>
                <button onClick={() => { setStep(3); setOtp(""); setDevOtp(""); }} className="text-sm text-center" style={{ color: "#5B5E6E" }}>
                  Resend code
                </button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
