import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { MessageCircle, Heart, Clock } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { useAuth } from "@/contexts/AuthContext";
import BottomNav from "@/components/BottomNav";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function timeAgo(d) {
  if (!d) return "";
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export default function Matches() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => { fetchMatches(); }, []);

  const fetchMatches = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/matches`, { headers });
      setMatches(res.data);
    } catch { toast.error("Could not load matches"); }
    finally { setLoading(false); }
  };

  const active = matches.filter(m => m.status === "active");
  const pending = matches.filter(m => m.status === "pending");

  const other = match => {
    const f = user?.gender === "female";
    return { name: f ? match.man_name : match.woman_name, photo: f ? match.man_photo : match.woman_photo };
  };

  return (
    <div className="app-container bg-background min-h-screen pb-28">
      <div className="px-6 pt-12 pb-5">
        <span className="text-xs font-bold uppercase tracking-[0.2em] block mb-2" style={{ color: "#E99693" }}>Often</span>
        <h1 className="text-3xl font-bold font-manrope" style={{ color: "#2A3651" }}>Matches</h1>
        <p className="text-sm mt-1" style={{ color: "#5B5E6E" }}>
          {active.length} active · {pending.length} pending
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center pt-20">
          <div className="w-7 h-7 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: "#E99693", borderTopColor: "transparent" }} />
        </div>
      ) : matches.length === 0 ? (
        <div className="flex flex-col items-center justify-center pt-20 px-8 text-center">
          <div className="w-20 h-20 rounded-full flex items-center justify-center mb-5" style={{ backgroundColor: "#F8F6F2" }}>
            <Heart size={28} style={{ color: "#5B5E6E" }} />
          </div>
          <h2 className="text-xl font-bold font-manrope mb-2" style={{ color: "#2A3651" }}>No matches yet</h2>
          <p className="text-sm leading-relaxed" style={{ color: "#5B5E6E" }}>
            {user?.gender === "female"
              ? "Explore profiles at your location to find a match."
              : "Your profile is live. Matches appear here."}
          </p>
          {user?.gender === "female" && (
            <button onClick={() => navigate("/browse")}
              className="mt-5 rounded-full px-6 h-11 font-semibold text-sm transition-all active:scale-95"
              style={{ background: "#2A3651", color: "#F8F6F2" }}>
              Browse profiles
            </button>
          )}
        </div>
      ) : (
        <div className="px-6 flex flex-col gap-6">
          {active.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "#5B5E6E" }}>Active chats</p>
              <div className="flex flex-col gap-3">
                {active.map((match, idx) => {
                  const o = other(match);
                  return (
                    <motion.button key={match.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      data-testid={`match-card-${match.id}`}
                      onClick={() => navigate(`/chat/${match.id}`)}
                      className="flex items-center gap-4 p-4 bg-card rounded-2xl border text-left w-full transition-colors hover:bg-secondary card-shadow"
                      style={{ borderColor: "#E0DEDC" }}>
                      <div className="relative shrink-0">
                        <div className="w-14 h-14 rounded-2xl overflow-hidden" style={{ backgroundColor: "#F8F6F2" }}>
                          {o.photo
                            ? <img src={o.photo} alt={o.name} className="w-full h-full object-cover" />
                            : <div className="w-full h-full flex items-center justify-center">
                              <span className="text-xl font-bold" style={{ color: "#5B5E6E" }}>{o.name?.[0]}</span>
                            </div>}
                        </div>
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-background"
                          style={{ backgroundColor: "#2DB886" }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="font-semibold text-sm" style={{ color: "#2A3651" }}>{o.name}</span>
                          {match.last_message_at && <span className="text-xs" style={{ color: "#5B5E6E" }}>{timeAgo(match.last_message_at)}</span>}
                        </div>
                        <p className="text-sm truncate" style={{ color: "#5B5E6E" }}>
                          {match.last_message || (user?.gender === "female" ? "Say hello first..." : "Waiting for her message...")}
                        </p>
                      </div>
                      <MessageCircle size={17} style={{ color: "#5B5E6E" }} className="shrink-0" />
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}

          {pending.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "#5B5E6E" }}>Pending</p>
              <div className="flex flex-col gap-3">
                {pending.map((match, idx) => {
                  const o = other(match);
                  return (
                    <motion.div key={match.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      data-testid={`pending-match-card-${match.id}`}
                      className="flex items-center gap-4 p-4 bg-card rounded-2xl border" style={{ borderColor: "#E0DEDC", opacity: 0.75 }}>
                      <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0" style={{ backgroundColor: "#F8F6F2" }}>
                        {o.photo
                          ? <img src={o.photo} alt={o.name} className="w-full h-full object-cover" />
                          : <div className="w-full h-full flex items-center justify-center">
                            <span className="text-xl font-bold" style={{ color: "#5B5E6E" }}>{o.name?.[0]}</span>
                          </div>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="font-semibold text-sm block mb-0.5" style={{ color: "#2A3651" }}>{o.name}</span>
                        <div className="flex items-center gap-1.5">
                          <Clock size={11} style={{ color: "#5B5E6E" }} />
                          <span className="text-xs" style={{ color: "#5B5E6E" }}>
                            {user?.gender === "female" ? "Waiting for response" : "Awaiting acceptance"}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
      <BottomNav />
    </div>
  );
}
