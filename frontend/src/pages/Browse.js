import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Shield, MapPin, X } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { useAuth } from "@/contexts/AuthContext";
import BottomNav from "@/components/BottomNav";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function LocationBadge({ type }) {
  const styles = {
    office: { bg: "rgba(59,130,246,0.1)", color: "#3B82F6" },
    gym: { bg: "rgba(34,197,94,0.1)", color: "#16A34A" },
    college: { bg: "rgba(168,85,247,0.1)", color: "#7C3AED" },
  };
  const s = styles[type] || { bg: "rgba(0,0,0,0.05)", color: "#5B5E6E" };
  return (
    <span className="text-xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-full capitalize"
      style={{ backgroundColor: s.bg, color: s.color }}>{type}</span>
  );
}

function ProfileSheet({ profile, onClose, onLike, liked }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col justify-end" style={{ maxWidth: 480, margin: "0 auto" }}>
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 280 }}
        className="relative bg-card rounded-t-3xl overflow-hidden z-10 card-shadow-lg"
        style={{ maxHeight: "90vh" }}>
        <div className="relative h-72">
          {profile.profile_photos?.[0]
            ? <img src={profile.profile_photos[0]} alt={profile.name} className="w-full h-full object-cover" />
            : <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: "#F8F6F2" }}>
              <span className="text-5xl font-bold" style={{ color: "#5B5E6E" }}>{profile.name?.[0]}</span>
            </div>}
          <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(42,54,81,0.85) 0%, rgba(42,54,81,0.1) 60%, transparent 100%)" }} />
          <button onClick={onClose} className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center"
            style={{ backgroundColor: "rgba(255,255,255,0.85)" }}>
            <X size={17} style={{ color: "#2A3651" }} />
          </button>
        </div>

        <div className="px-6 pt-4 pb-8">
          <div className="flex items-start justify-between mb-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-2xl font-bold font-manrope" style={{ color: "#2A3651" }}>{profile.name}</h2>
                {profile.is_verified_face && <Shield size={15} style={{ color: "#2DB886" }} title="Verified" />}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {profile.age_range && <span className="text-sm" style={{ color: "#5B5E6E" }}>{profile.age_range}</span>}
                {profile.location_type && <LocationBadge type={profile.location_type} />}
              </div>
            </div>
          </div>

          {profile.location_name && (
            <div className="flex items-center gap-2 mb-4">
              <MapPin size={13} style={{ color: "#E99693" }} />
              <span className="text-sm" style={{ color: "#5B5E6E" }}>{profile.location_name}</span>
            </div>
          )}

          {profile.bio_prompt && (
            <div className="p-4 rounded-2xl mb-5 border" style={{ backgroundColor: "#F8F6F2", borderColor: "#E0DEDC" }}>
              <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: "#5B5E6E" }}>
                Something people wouldn't guess
              </p>
              <p className="text-sm leading-relaxed" style={{ color: "#2A3651" }}>"{profile.bio_prompt}"</p>
            </div>
          )}

          <button data-testid={`like-btn-${profile.id}`} onClick={() => onLike(profile.id)} disabled={liked}
            className="w-full flex items-center justify-center gap-2 h-14 rounded-full font-semibold text-base transition-all active:scale-95 disabled:cursor-default"
            style={liked
              ? { backgroundColor: "rgba(233,150,147,0.12)", color: "#E99693", border: "1px solid rgba(233,150,147,0.3)" }
              : { backgroundColor: "#E99693", color: "#fff", boxShadow: "0 8px 24px rgba(233,150,147,0.35)" }}>
            <Heart size={18} fill={liked ? "currentColor" : "none"} />
            {liked ? "Liked" : "I'm interested"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function Browse() {
  const { token } = useAuth();
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [likedIds, setLikedIds] = useState(new Set());
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => { fetchProfiles(); }, []);

  const fetchProfiles = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/browse`, { headers });
      setProfiles(res.data);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Could not load profiles");
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async userId => {
    try {
      await axios.post(`${API}/like/${userId}`, {}, { headers });
      setLikedIds(prev => new Set([...prev, userId]));
      toast.success("Liked!");
      setTimeout(() => setSelected(null), 1000);
    } catch (e) {
      if (e.response?.status === 400) setLikedIds(prev => new Set([...prev, userId]));
      else toast.error(e.response?.data?.detail || "Could not like profile");
    }
  };

  return (
    <div className="app-container bg-background min-h-screen pb-28">
      <div className="px-6 pt-12 pb-5">
        <span className="text-xs font-bold uppercase tracking-[0.2em] block mb-2" style={{ color: "#E99693" }}>Often</span>
        <h1 className="text-3xl font-bold font-manrope" style={{ color: "#2A3651" }}>Discover</h1>
        <p className="text-sm mt-1" style={{ color: "#5B5E6E" }}>People at your location</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center pt-20">
          <div className="w-7 h-7 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: "#E99693", borderTopColor: "transparent" }} />
        </div>
      ) : profiles.length === 0 ? (
        <div className="flex flex-col items-center justify-center pt-20 px-8 text-center">
          <div className="w-20 h-20 rounded-full flex items-center justify-center mb-6" style={{ backgroundColor: "#F8F6F2" }}>
            <Heart size={28} style={{ color: "#5B5E6E" }} />
          </div>
          <h2 className="text-xl font-bold font-manrope mb-2" style={{ color: "#2A3651" }}>No new profiles</h2>
          <p className="text-sm leading-relaxed" style={{ color: "#5B5E6E" }}>
            You've seen everyone at your location. Check back later.
          </p>
          <button onClick={fetchProfiles} className="mt-5 text-sm font-semibold" style={{ color: "#E99693" }}>Refresh</button>
        </div>
      ) : (
        <div className="px-6">
          <div className="grid grid-cols-2 gap-4" data-testid="profile-grid">
            {profiles.map((profile, idx) => (
              <motion.div key={profile.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }} data-testid={`profile-card-${profile.id}`}
                onClick={() => setSelected(profile)}
                className="relative rounded-3xl overflow-hidden cursor-pointer transition-transform duration-200 hover:-translate-y-1 card-shadow"
                style={{ aspectRatio: "3/4", backgroundColor: "#F8F6F2" }}>
                {profile.profile_photos?.[0]
                  ? <img src={profile.profile_photos[0]} alt={profile.name} className="w-full h-full object-cover" />
                  : <div className="w-full h-full flex items-center justify-center">
                    <span className="text-4xl font-bold" style={{ color: "#5B5E6E" }}>{profile.name?.[0]}</span>
                  </div>}
                <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(42,54,81,0.75) 0%, transparent 55%)" }} />
                <div className="absolute bottom-0 left-0 right-0 p-3">
                  <div className="flex items-center gap-1 mb-0.5">
                    <span className="text-white font-semibold text-sm">{profile.name}</span>
                    {profile.is_verified_face && <Shield size={10} style={{ color: "#2DB886" }} />}
                  </div>
                  {profile.age_range && <span className="text-white/80 text-xs">{profile.age_range}</span>}
                </div>
                {likedIds.has(profile.id) && (
                  <div className="absolute top-3 right-3 w-7 h-7 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: "#E99693" }}>
                    <Heart size={12} fill="white" className="text-white" />
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      )}

      <AnimatePresence>
        {selected && <ProfileSheet profile={selected} onClose={() => setSelected(null)} onLike={handleLike} liked={likedIds.has(selected.id)} />}
      </AnimatePresence>
      <BottomNav />
    </div>
  );
}
