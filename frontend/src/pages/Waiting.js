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

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [s, m] = await Promise.all([
        axios.get(`${API}/waiting-stats`, { headers }),
        axios.get(`${API}/matches`, { headers }),
      ]);
      setStats(s.data);
      setMatches(m.data.filter(m => m.status === "pending"));
    } catch { toast.error("Could not load status"); }
    finally { setLoading(false); }
  };

  const handleAccept = async matchId => {
    try {
      await axios.post(`${API}/match/${matchId}/accept`, {}, { headers });
      toast.success("Match accepted! Chat is now open.");
      setMatches(prev => prev.filter(m => m.id !== matchId));
      navigate("/matches");
    } catch (e) { toast.error(e.response?.data?.detail || "Could not accept"); }
  };

  const handleDecline = async matchId => {
    try {
      await axios.post(`${API}/match/${matchId}/decline`, {}, { headers });
      setMatches(prev => prev.filter(m => m.id !== matchId));
    } catch { toast.error("Could not decline"); }
  };

  return (
    <div className="app-container bg-background min-h-screen pb-28">
      <div className="px-6 pt-12 pb-5">
        <span className="text-xs font-bold uppercase tracking-[0.2em] block mb-2" style={{ color: "#E99693" }}>Often</span>
        <h1 className="text-3xl font-bold font-manrope" style={{ color: "#2A3651" }}>Your Status</h1>
      </div>

      {loading ? (
        <div className="flex items-center justify-center pt-20">
          <div className="w-7 h-7 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: "#E99693", borderTopColor: "transparent" }} />
        </div>
      ) : (
        <div className="px-6 flex flex-col gap-5">
          {/* Status card */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            data-testid="profile-status-card"
            className="p-6 rounded-3xl bg-card card-shadow border" style={{ borderColor: "#E0DEDC" }}>
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-2.5 h-2.5 rounded-full animate-pulse" style={{ backgroundColor: "#2DB886" }} />
              <span className="text-sm font-semibold" style={{ color: "#2DB886" }}>Profile is live</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: <Users size={16} style={{ color: "#5B5E6E" }} />, value: stats?.women_at_location ?? 0, label: "Women at your location" },
                { icon: <Heart size={16} style={{ color: "#E99693" }} />, value: (stats?.pending_matches ?? 0) + (stats?.active_matches ?? 0), label: "Total matches" },
              ].map(({ icon, value, label }) => (
                <div key={label} className="p-3 rounded-2xl" style={{ backgroundColor: "#F8F6F2" }}>
                  <div className="mb-2">{icon}</div>
                  <p className="text-2xl font-bold font-manrope" style={{ color: "#2A3651" }}>{value}</p>
                  <p className="text-xs mt-0.5" style={{ color: "#5B5E6E" }}>{label}</p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Location */}
          {stats?.location_name && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="flex items-center gap-3 p-4 rounded-2xl border bg-card" style={{ borderColor: "#E0DEDC" }}>
              <Shield size={17} style={{ color: "#2DB886" }} className="shrink-0" />
              <div>
                <p className="font-semibold text-sm" style={{ color: "#2A3651" }}>{stats.location_name}</p>
                <p className="text-xs capitalize" style={{ color: "#5B5E6E" }}>{stats.location_type} · Verified</p>
              </div>
            </motion.div>
          )}

          {/* Pending matches */}
          {matches.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
              <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "#5B5E6E" }}>Someone is interested</p>
              <div className="flex flex-col gap-3">
                {matches.map(match => (
                  <div key={match.id} data-testid={`pending-match-${match.id}`}
                    className="flex items-center gap-4 p-4 rounded-2xl border bg-card" style={{ borderColor: "rgba(233,150,147,0.3)" }}>
                    <div className="w-12 h-12 rounded-full overflow-hidden shrink-0" style={{ backgroundColor: "#F8F6F2" }}>
                      {match.woman_photo
                        ? <img src={match.woman_photo} alt="" className="w-full h-full object-cover" />
                        : <div className="w-full h-full flex items-center justify-center">
                          <span className="font-bold" style={{ color: "#E99693" }}>{match.woman_name?.[0]}</span>
                        </div>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm" style={{ color: "#2A3651" }}>Someone at your location</p>
                      <p className="text-xs" style={{ color: "#5B5E6E" }}>Expressed interest in you</p>
                    </div>
                    <div className="flex gap-2">
                      <button data-testid={`accept-match-${match.id}`} onClick={() => handleAccept(match.id)}
                        className="w-9 h-9 rounded-full flex items-center justify-center transition-colors"
                        style={{ backgroundColor: "rgba(45,184,134,0.12)" }}>
                        <CheckCircle size={17} style={{ color: "#2DB886" }} />
                      </button>
                      <button data-testid={`decline-match-${match.id}`} onClick={() => handleDecline(match.id)}
                        className="w-9 h-9 rounded-full flex items-center justify-center border" style={{ borderColor: "#E0DEDC" }}>
                        <X size={17} style={{ color: "#5B5E6E" }} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* How it works */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="p-5 rounded-3xl border" style={{ backgroundColor: "#F8F6F2", borderColor: "#E0DEDC" }}>
            <p className="text-sm font-semibold mb-3" style={{ color: "#2A3651" }}>How it works for you</p>
            {["Your profile is visible to women at your verified location.",
              "You can't browse — they come to you.",
              "When someone likes you, you'll be notified here.",
              "Accept to open a chat. She messages first.",
            ].map((tip, i) => (
              <div key={i} className="flex items-start gap-3 mb-2 last:mb-0">
                <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                  style={{ backgroundColor: "rgba(233,150,147,0.12)" }}>
                  <span className="text-xs font-bold" style={{ color: "#E99693" }}>{i + 1}</span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "#5B5E6E" }}>{tip}</p>
              </div>
            ))}
          </motion.div>

          {/* Profile preview */}
          {user && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
              data-testid="profile-preview"
              className="p-5 rounded-3xl bg-card border card-shadow" style={{ borderColor: "#E0DEDC" }}>
              <p className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: "#5B5E6E" }}>Your profile</p>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0" style={{ backgroundColor: "#F8F6F2" }}>
                  {user.profile_photos?.[0]
                    ? <img src={user.profile_photos[0]} alt={user.name} className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center">
                      <span className="text-2xl font-bold" style={{ color: "#5B5E6E" }}>{user.name?.[0]}</span>
                    </div>}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold" style={{ color: "#2A3651" }}>{user.name}</p>
                    {user.is_verified_face && <Shield size={13} style={{ color: "#2DB886" }} />}
                  </div>
                  {user.age_range && <p className="text-sm" style={{ color: "#5B5E6E" }}>{user.age_range}</p>}
                  {user.bio_prompt && <p className="text-xs mt-1 line-clamp-2" style={{ color: "#5B5E6E" }}>"{user.bio_prompt}"</p>}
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
