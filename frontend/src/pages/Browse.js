import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Shield, MapPin, ChevronRight, X } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { useAuth } from "@/contexts/AuthContext";
import BottomNav from "@/components/BottomNav";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function LocationBadge({ type }) {
  const colors = { office: "bg-blue-900/50 text-blue-300", gym: "bg-green-900/50 text-green-300", college: "bg-purple-900/50 text-purple-300" };
  return (
    <span className={`text-xs font-semibold uppercase tracking-widest px-2.5 py-1 rounded-full ${colors[type] || "bg-secondary text-muted-foreground"}`}>
      {type}
    </span>
  );
}

function ProfileDetailSheet({ profile, onClose, onLike, liked }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col justify-end"
      style={{ maxWidth: 480, margin: "0 auto" }}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="relative bg-card rounded-t-3xl overflow-hidden z-10"
        style={{ maxHeight: "90vh" }}
      >
        {/* Photo */}
        <div className="relative h-72 bg-secondary">
          {profile.profile_photos?.[0] ? (
            <img src={profile.profile_photos[0]} alt={profile.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <div className="w-20 h-20 rounded-full bg-secondary-foreground/10 flex items-center justify-center">
                <span className="text-3xl font-bold text-muted-foreground">{profile.name?.[0]}</span>
              </div>
            </div>
          )}
          <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(21,27,43,1) 0%, rgba(21,27,43,0.3) 60%, transparent 100%)" }} />
          <button onClick={onClose} className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/40 flex items-center justify-center hover:bg-black/60 transition-colors">
            <X size={18} className="text-white" />
          </button>
        </div>

        {/* Info */}
        <div className="px-6 pt-4 pb-8">
          <div className="flex items-start justify-between mb-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-2xl font-bold font-manrope text-foreground">{profile.name}</h2>
                {profile.is_verified_face && (
                  <Shield size={16} className="text-verified" title="Identity verified" />
                )}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {profile.age_range && <span className="text-muted-foreground text-sm">{profile.age_range}</span>}
                {profile.location_type && <LocationBadge type={profile.location_type} />}
              </div>
            </div>
          </div>

          {profile.location_name && (
            <div className="flex items-center gap-2 mb-4">
              <MapPin size={14} className="text-muted-foreground" />
              <span className="text-sm text-muted-foreground">{profile.location_name}</span>
            </div>
          )}

          {profile.bio_prompt && (
            <div className="p-4 bg-secondary/40 rounded-2xl mb-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/70 mb-2">
                Something people wouldn't guess
              </p>
              <p className="text-foreground text-sm leading-relaxed">"{profile.bio_prompt}"</p>
            </div>
          )}

          <div className="flex gap-3">
            <button
              data-testid={`like-btn-${profile.id}`}
              onClick={() => onLike(profile.id)}
              disabled={liked}
              className={`flex-1 flex items-center justify-center gap-2 h-14 rounded-full font-semibold text-base transition-all duration-200 ${
                liked
                  ? "bg-accent/20 text-accent border border-accent/30 cursor-default"
                  : "bg-accent text-white hover:bg-accent/90 active:scale-95 shadow-lg"
              }`}
              style={!liked ? { boxShadow: "0 8px 30px rgba(225, 127, 127, 0.3)" } : {}}
            >
              <Heart size={18} fill={liked ? "currentColor" : "none"} />
              {liked ? "Liked" : "I'm interested"}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function Browse() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [likedIds, setLikedIds] = useState(new Set());

  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchProfiles();
  }, []);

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

  const handleLike = async (userId) => {
    try {
      await axios.post(`${API}/like/${userId}`, {}, { headers });
      setLikedIds((prev) => new Set([...prev, userId]));
      toast.success("Liked! You'll be notified if it's mutual.");
      setTimeout(() => setSelected(null), 1200);
    } catch (e) {
      if (e.response?.status === 400) {
        setLikedIds((prev) => new Set([...prev, userId]));
      } else {
        toast.error(e.response?.data?.detail || "Could not like profile");
      }
    }
  };

  return (
    <div className="app-container bg-background min-h-screen pb-28">
      {/* Header */}
      <div className="px-6 pt-14 pb-6">
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm font-semibold tracking-[0.3em] text-muted-foreground uppercase">Often</span>
        </div>
        <h1 className="text-3xl font-bold font-manrope text-foreground">Discover</h1>
        <p className="text-muted-foreground text-sm mt-1">People at your location</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center pt-20">
          <div className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
        </div>
      ) : profiles.length === 0 ? (
        <div className="flex flex-col items-center justify-center pt-20 px-8 text-center">
          <div className="w-20 h-20 rounded-full bg-secondary/50 flex items-center justify-center mb-6">
            <Heart size={28} className="text-muted-foreground" />
          </div>
          <h2 className="text-xl font-bold font-manrope text-foreground mb-2">No new profiles</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">
            You've seen everyone at your location. Check back later or browse matches.
          </p>
          <button onClick={fetchProfiles} className="mt-6 text-accent text-sm font-medium hover:text-accent/80 transition-colors">
            Refresh
          </button>
        </div>
      ) : (
        <div className="px-6">
          <div className="grid grid-cols-2 gap-4" data-testid="profile-grid">
            {profiles.map((profile, idx) => (
              <motion.div
                key={profile.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                data-testid={`profile-card-${profile.id}`}
                onClick={() => setSelected(profile)}
                className="relative rounded-3xl overflow-hidden bg-card border border-white/5 cursor-pointer hover:-translate-y-1 transition-transform duration-300"
                style={{ aspectRatio: "3/4" }}
              >
                {profile.profile_photos?.[0] ? (
                  <img src={profile.profile_photos[0]} alt={profile.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-secondary">
                    <span className="text-4xl font-bold text-muted-foreground">{profile.name?.[0]}</span>
                  </div>
                )}
                <div
                  className="absolute inset-0"
                  style={{ background: "linear-gradient(to top, rgba(11,15,25,0.9) 0%, rgba(11,15,25,0.2) 50%, transparent 100%)" }}
                />
                <div className="absolute bottom-0 left-0 right-0 p-3">
                  <div className="flex items-center gap-1 mb-0.5">
                    <span className="text-white font-semibold text-sm">{profile.name}</span>
                    {profile.is_verified_face && <Shield size={11} className="text-verified" />}
                  </div>
                  {profile.age_range && <span className="text-white/70 text-xs">{profile.age_range}</span>}
                </div>
                {likedIds.has(profile.id) && (
                  <div className="absolute top-3 right-3 w-7 h-7 rounded-full bg-accent/90 flex items-center justify-center">
                    <Heart size={12} fill="white" className="text-white" />
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      )}

      <AnimatePresence>
        {selected && (
          <ProfileDetailSheet
            profile={selected}
            onClose={() => setSelected(null)}
            onLike={handleLike}
            liked={likedIds.has(selected.id)}
          />
        )}
      </AnimatePresence>

      <BottomNav />
    </div>
  );
}
