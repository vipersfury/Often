import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Camera, X, Plus, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { useAuth } from "@/contexts/AuthContext";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AGE_RANGES = ["18-22", "23-26", "27-30", "31-35", "36-40", "41+"];

function compressImage(file, maxWidth = 800) {
  return new Promise((resolve) => {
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
  const [name, setName] = useState("");
  const [ageRange, setAgeRange] = useState("");
  const [bioPrompt, setBioPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  const headers = { Authorization: `Bearer ${token}` };

  const handlePhotoAdd = async (e) => {
    const files = Array.from(e.target.files).slice(0, 3 - photos.length);
    const compressed = await Promise.all(files.map((f) => compressImage(f)));
    setPhotos((prev) => [...prev, ...compressed].slice(0, 3));
    e.target.value = "";
  };

  const removePhoto = (idx) => setPhotos((prev) => prev.filter((_, i) => i !== idx));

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
      const res = await axios.post(`${API}/profile/complete-setup`, {}, { headers });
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
      <div className="pt-14 pb-6">
        <span className="text-sm font-semibold tracking-[0.3em] text-muted-foreground uppercase block mb-8">
          Step 2 of 3
        </span>
        <h1 className="text-4xl font-bold text-foreground font-manrope mb-2">
          {step === 1 ? "Add your photos" : "About you"}
        </h1>
        <p className="text-muted-foreground text-base">
          {step === 1
            ? "Add 1–3 clear photos. Your first photo is your main profile image."
            : "Keep it minimal. No last names, no exact details."}
        </p>
      </div>

      {step === 1 ? (
        <div className="flex flex-col gap-6 flex-1">
          {/* Photo grid */}
          <div className="grid grid-cols-3 gap-3">
            {photos.map((photo, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative aspect-square rounded-2xl overflow-hidden border border-border"
              >
                <img src={photo} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
                <button
                  onClick={() => removePhoto(idx)}
                  data-testid={`remove-photo-${idx}`}
                  className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/60 flex items-center justify-center hover:bg-black/80 transition-colors"
                >
                  <X size={12} className="text-white" />
                </button>
                {idx === 0 && (
                  <div className="absolute bottom-0 left-0 right-0 bg-black/50 py-1 text-center">
                    <span className="text-xs text-white font-medium">Main</span>
                  </div>
                )}
              </motion.div>
            ))}
            {photos.length < 3 && (
              <button
                data-testid="add-photo-btn"
                onClick={() => fileRef.current.click()}
                className="aspect-square rounded-2xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-2 hover:border-accent/50 hover:bg-accent/5 transition-colors"
              >
                <Plus size={22} className="text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Add photo</span>
              </button>
            )}
          </div>

          <input ref={fileRef} type="file" accept="image/*" multiple onChange={handlePhotoAdd} className="hidden" />

          <div className="mt-4 p-4 bg-secondary/20 rounded-2xl border border-border">
            <div className="flex items-start gap-3">
              <Camera size={16} className="text-muted-foreground shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground leading-relaxed">
                Use clear, recent photos. Avoid group photos for your main image. Your privacy is protected.
              </p>
            </div>
          </div>

          <div className="mt-auto">
            <button
              data-testid="photos-continue-btn"
              onClick={savePhotos}
              disabled={loading || photos.length === 0}
              className="w-full bg-foreground text-background rounded-full h-14 font-semibold text-base hover:bg-foreground/90 active:scale-95 transition-transform duration-150 disabled:opacity-40"
            >
              {loading ? "Saving..." : "Continue"}
              {!loading && <ChevronRight size={18} className="inline ml-2" />}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-7 flex-1">
          {/* Age range */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/80 block mb-3">
              Age range
            </label>
            <div className="flex flex-wrap gap-2">
              {AGE_RANGES.map((range) => (
                <button
                  key={range}
                  data-testid={`age-range-${range}`}
                  onClick={() => setAgeRange(range)}
                  className={`px-4 py-2 rounded-full border text-sm font-medium transition-all duration-200 ${
                    ageRange === range
                      ? "border-accent bg-accent/15 text-accent"
                      : "border-border text-muted-foreground hover:border-border/70"
                  }`}
                >
                  {range}
                </button>
              ))}
            </div>
          </div>

          {/* Bio prompt */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/80 block mb-2">
              Something people wouldn't guess about me
            </label>
            <textarea
              data-testid="bio-prompt-input"
              value={bioPrompt}
              onChange={(e) => setBioPrompt(e.target.value)}
              maxLength={150}
              rows={3}
              className="w-full bg-transparent border-b-2 border-border focus:border-accent py-3 text-base placeholder:text-muted-foreground/50 text-foreground outline-none transition-colors duration-200 resize-none"
              placeholder="Optional — but makes you memorable"
            />
            <p className="text-xs text-muted-foreground mt-1 text-right">{bioPrompt.length}/150</p>
          </div>

          {/* Preview note */}
          <div className="p-4 bg-secondary/20 rounded-2xl border border-border">
            <p className="text-xs text-muted-foreground leading-relaxed">
              No last names, no exact job titles, no exact ages. Privacy is built in.
            </p>
          </div>

          <div className="mt-auto">
            <button
              data-testid="profile-save-btn"
              onClick={saveProfile}
              disabled={loading || !ageRange}
              className="w-full bg-foreground text-background rounded-full h-14 font-semibold text-base hover:bg-foreground/90 active:scale-95 transition-transform duration-150 disabled:opacity-40"
            >
              {loading ? "Saving..." : "Create Profile"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
