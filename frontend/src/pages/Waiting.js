import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Shield, Users, Heart, CheckCircle, X } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { useAuth } from "@/contexts/AuthContext";
import BottomNav from "@/components/BottomNav";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Waiting() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, matchesRes] = await Promise.all([
        axios.get(`${API}/waiting-stats`, { headers }),
        axios.get(`${API}/matches`, { headers }),
      ]);
      setStats(statsRes.data);
      setMatches(matchesRes.data.filter((m) => m.status === "pending"));
    } catch (e) {
      toast.error("Could not load status");
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (matchId) => {
    try {
      await axios.post(`${API}/match/${matchId}/accept`, {}, { headers });
      toast.success("Match accepted! Chat is now open.");
      setMatches((prev) => prev.filter((m) => m.id !== matchId));
      navigate("/matches");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Could not accept match");
    }
  };

  const handleDecline = async (matchId) => {
    try {
      await axios.post(`${API}/match/${matchId}/decline`, {}, { headers });
      setMatches((prev) => prev.filter((m) => m.id !== matchId));
      toast.success("Passed");
    } catch (e) {
      toast.error("Could not decline match");
    }
  };

  return (
    <div className="app-container bg-background min-h-screen pb-28">
      <div className="px-6 pt-14 pb-6">
        <span className="text-sm font-semibold tracking-[0.3em] text-muted-foreground uppercase block mb-2">
          Often
        </span>
        <h1 className="text-3xl font-bold font-manrope text-foreground">Your Status</h1>
      </div>

      {loading ? (
        <div className="flex items-center justify-center pt-20">
          <div className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
        </div>
      ) : (
        <div className="px-6 flex flex-col gap-5">
          {/* Status card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            data-testid="profile-status-card"
            className="p-6 rounded-3xl bg-card border border-white/5 card-shadow"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-3 h-3 rounded-full bg-verified animate-pulse" />
              <span className="text-sm font-semibold text-verified">Profile is live</span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-secondary/40 rounded-2xl">
                <Users size={18} className="text-muted-foreground mb-2" />
                <p className="text-2xl font-bold font-manrope text-foreground">{stats?.women_at_location ?? 0}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Women at your location</p>
              </div>
              <div className="p-3 bg-secondary/40 rounded-2xl">
                <Heart size={18} className="text-accent mb-2" />
                <p className="text-2xl font-bold font-manrope text-foreground">{(stats?.pending_matches ?? 0) + (stats?.active_matches ?? 0)}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Total matches</p>
              </div>
            </div>
          </motion.div>

          {/* Location info */}
          {stats?.location_name && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="flex items-center gap-3 p-4 bg-secondary/30 rounded-2xl border border-border"
            >
              <Shield size={18} className="text-verified shrink-0" />
              <div>
                <p className="text-sm font-semibold text-foreground">{stats.location_name}</p>
                <p className="text-xs text-muted-foreground capitalize">{stats.location_type} · Verified location</p>
              </div>
            </motion.div>
          )}

          {/* Pending matches to accept */}
          {matches.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-3">
                Someone is interested
              </h2>
              <div className="flex flex-col gap-3">
                {matches.map((match) => (
                  <div
                    key={match.id}
                    data-testid={`pending-match-${match.id}`}
                    className="p-4 bg-card rounded-2xl border border-accent/20 flex items-center gap-4"
                  >
                    <div className="w-12 h-12 rounded-full bg-accent/15 flex items-center justify-center shrink-0">
                      {match.woman_photo ? (
                        <img src={match.woman_photo} alt="" className="w-full h-full rounded-full object-cover" />
                      ) : (
                        <span className="text-accent font-bold text-lg">{match.woman_name?.[0]}</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-foreground font-semibold text-sm">Someone at your location</p>
                      <p className="text-xs text-muted-foreground">Expressed interest in you</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        data-testid={`accept-match-${match.id}`}
                        onClick={() => handleAccept(match.id)}
                        className="w-9 h-9 rounded-full bg-verified/20 hover:bg-verified/30 flex items-center justify-center transition-colors"
                      >
                        <CheckCircle size={18} className="text-verified" />
                      </button>
                      <button
                        data-testid={`decline-match-${match.id}`}
                        onClick={() => handleDecline(match.id)}
                        className="w-9 h-9 rounded-full bg-secondary hover:bg-secondary/70 flex items-center justify-center transition-colors"
                      >
                        <X size={18} className="text-muted-foreground" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Explainer */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="p-5 bg-secondary/20 rounded-3xl border border-border"
          >
            <h3 className="text-sm font-semibold text-foreground mb-3">How it works for you</h3>
            {[
              "Your profile is visible to women at your verified location.",
              "You can't browse or like — they come to you.",
              "When someone likes you, you'll see a notification here.",
              "Accept the match to open a chat. She messages first.",
            ].map((tip, i) => (
              <div key={i} className="flex items-start gap-3 mb-2 last:mb-0">
                <div className="w-5 h-5 rounded-full bg-accent/15 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-accent text-xs font-bold">{i + 1}</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{tip}</p>
              </div>
            ))}
          </motion.div>

          {/* Profile preview */}
          {user && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              data-testid="profile-preview"
              className="p-5 bg-card rounded-3xl border border-white/5"
            >
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/80 mb-4">Your profile</p>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-secondary shrink-0">
                  {user.profile_photos?.[0] ? (
                    <img src={user.profile_photos[0]} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="text-2xl font-bold text-muted-foreground">{user.name?.[0]}</span>
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-foreground font-semibold">{user.name}</p>
                    {user.is_verified_face && <Shield size={14} className="text-verified" />}
                  </div>
                  {user.age_range && <p className="text-sm text-muted-foreground">{user.age_range}</p>}
                  {user.bio_prompt && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">"{user.bio_prompt}"</p>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </div>
      )}

      <BottomNav />
    </div>
  );
}
