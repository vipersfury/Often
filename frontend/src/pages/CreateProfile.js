import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { X, Plus, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { useAuth } from "@/contexts/AuthContext";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const AGE_RANGES = ["18-22", "23-26", "27-30", "31-35", "36-40", "41+"];

function compressImage(file, maxWidth = 800) {
  return new Promise(resolve => {
    const canvas = document.createElement("canvas");
    const img = new Image();
    img.onload = () => {
      const ratio = Math.min(maxWidth / img.width, 1);
      canvas.width = img.width * ratio;
      canvas.height = img.height * ratio;
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.75));
    };
    img.src = URL.createObjectURL(file);
  });
}

export default function CreateProfile() {
  const { token, refreshUser } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [photos, setPhotos] = useState([]);
  const [ageRange, setAgeRange] = useState("");
  const [bioPrompt, setBioPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  const headers = { Authorization: `Bearer ${token}` };

  const handlePhotoAdd = async e => {
    const files = Array.from(e.target.files).slice(0, 3 - photos.length);
    const compressed = await Promise.all(files.map(f => compressImage(f)));
    setPhotos(prev => [...prev, ...compressed].slice(0, 3));
    e.target.value = "";
  };

  const savePhotos = async () => {
    if (photos.length === 0) return toast.error("Please add at least one photo");
    setLoading(true);
    try {
      await axios.post(`${API}/profile/photos`, { photos }, { headers });
      setStep(2);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to save photos");
    } finally {
      setLoading(false);
    }
  };

  const saveProfile = async () => {
    if (!ageRange) return toast.error("Please select your age range");
    setLoading(true);
    try {
      await axios.put(`${API}/profile`, { age_range: ageRange, bio_prompt: bioPrompt || undefined }, { headers });
      await axios.post(`${API}/profile/complete-setup`, {}, { headers });
      await refreshUser();
      toast.success("Profile created!");
      navigate("/verify-face");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to save profile");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container bg-background flex flex-col min-h-screen px-6 pb-10">
      <div className="pt-12 pb-6">
        <span className="text-xs font-bold uppercase tracking-[0.2em] block mb-8" style={{ color: "#E99693" }}>
          Step 2 of 3
        </span>
        <h1 className="text-3xl font-bold text-foreground font-manrope mb-2">
          {step === 1 ? "Add your photos" : "About you"}
        </h1>
        <p className="text-sm" style={{ color: "#5B5E6E" }}>
          {step === 1 ? "1–3 photos. Your first photo is your main profile image." : "Minimal info. Privacy protected."}
        </p>
      </div>

      {step === 1 ? (
        <div className="flex flex-col gap-5 flex-1">
          <div className="grid grid-cols-3 gap-3">
            {photos.map((photo, idx) => (
              <motion.div key={idx} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                className="relative aspect-square rounded-2xl overflow-hidden border" style={{ borderColor: "#E0DEDC" }}>
                <img src={photo} alt="" className="w-full h-full object-cover" />
                <button onClick={() => setPhotos(prev => prev.filter((_, i) => i !== idx))}
                  data-testid={`remove-photo-${idx}`}
                  className="absolute top-2 right-2 w-6 h-6 rounded-full bg-white/80 flex items-center justify-center shadow-sm">
                  <X size={12} style={{ color: "#2A3651" }} />
                </button>
                {idx === 0 && (
                  <div className="absolute bottom-0 left-0 right-0 py-1 text-center"
                    style={{ backgroundColor: "rgba(42,54,81,0.6)" }}>
                    <span className="text-xs text-white font-medium">Main</span>
                  </div>
                )}
              </motion.div>
            ))}
            {photos.length < 3 && (
              <button data-testid="add-photo-btn" onClick={() => fileRef.current.click()}
                className="aspect-square rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-colors"
                style={{ borderColor: "#E0DEDC" }}
                onMouseEnter={e => e.currentTarget.style.borderColor = "#E99693"}
                onMouseLeave={e => e.currentTarget.style.borderColor = "#E0DEDC"}>
                <Plus size={22} style={{ color: "#5B5E6E" }} />
                <span className="text-xs" style={{ color: "#5B5E6E" }}>Add photo</span>
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple onChange={handlePhotoAdd} className="hidden" />

          <div className="p-4 rounded-2xl border" style={{ backgroundColor: "#F8F6F2", borderColor: "#E0DEDC" }}>
            <p className="text-xs leading-relaxed" style={{ color: "#5B5E6E" }}>
              Use clear, recent photos. Avoid group photos for your main image. Your privacy is built in.
            </p>
          </div>

          <div className="mt-auto">
            <button data-testid="photos-continue-btn" onClick={savePhotos}
              disabled={loading || photos.length === 0}
              className="w-full rounded-full h-14 font-semibold text-base transition-all active:scale-95 disabled:opacity-40"
              style={{ background: "#2A3651", color: "#F8F6F2" }}>
              {loading ? "Saving..." : "Continue"}
              {!loading && <ChevronRight size={17} className="inline ml-1" />}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-6 flex-1">
          <div>
            <label className="text-xs font-bold uppercase tracking-widest block mb-3" style={{ color: "#5B5E6E" }}>Age range</label>
            <div className="flex flex-wrap gap-2">
              {AGE_RANGES.map(range => (
                <button key={range} data-testid={`age-range-${range}`} onClick={() => setAgeRange(range)}
                  className="px-4 py-2 rounded-full border text-sm font-medium transition-all duration-200"
                  style={ageRange === range
                    ? { borderColor: "#E99693", backgroundColor: "rgba(233,150,147,0.1)", color: "#E99693" }
                    : { borderColor: "#E0DEDC", color: "#5B5E6E" }}>
                  {range}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-widest block mb-2" style={{ color: "#5B5E6E" }}>
              Something people wouldn't guess about me
            </label>
            <textarea data-testid="bio-prompt-input" value={bioPrompt} onChange={e => setBioPrompt(e.target.value)}
              maxLength={150} rows={3}
              className="w-full bg-transparent border-b-2 py-3 text-base outline-none transition-colors resize-none"
              style={{ borderColor: "#E0DEDC", color: "#2A3651" }}
              onFocus={e => e.target.style.borderColor = "#E99693"}
              onBlur={e => e.target.style.borderColor = "#E0DEDC"}
              placeholder="Optional — but makes you memorable" />
            <p className="text-xs text-right mt-1" style={{ color: "#5B5E6E" }}>{bioPrompt.length}/150</p>
          </div>

          <div className="p-4 rounded-2xl border" style={{ backgroundColor: "#F8F6F2", borderColor: "#E0DEDC" }}>
            <p className="text-xs leading-relaxed" style={{ color: "#5B5E6E" }}>
              No last names, no exact job titles, no exact ages. Privacy is built into every step.
            </p>
          </div>

          <div className="mt-auto">
            <button data-testid="profile-save-btn" onClick={saveProfile}
              disabled={loading || !ageRange}
              className="w-full rounded-full h-14 font-semibold text-base transition-all active:scale-95 disabled:opacity-40"
              style={{ background: "#2A3651", color: "#F8F6F2" }}>
              {loading ? "Saving..." : "Create Profile"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
