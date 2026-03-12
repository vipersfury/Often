import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, Heart, Shield, Clock } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { useAuth } from "@/contexts/AuthContext";
import BottomNav from "@/components/BottomNav";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function timeAgo(dateStr) {
  if (!dateStr) return "";
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function Matches() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchMatches();
  }, []);

  const fetchMatches = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/matches`, { headers });
      setMatches(res.data);
    } catch {
      toast.error("Could not load matches");
    } finally {
      setLoading(false);
    }
  };

  const activeMatches = matches.filter((m) => m.status === "active");
  const pendingMatches = matches.filter((m) => m.status === "pending");

  const getOtherPerson = (match) => {
    const isFemale = user?.gender === "female";
    return {
      name: isFemale ? match.man_name : match.woman_name,
      photo: isFemale ? match.man_photo : match.woman_photo,
    };
  };

  return (
    <div className="app-container bg-background min-h-screen pb-28">
      <div className="px-6 pt-14 pb-6">
        <span className="text-sm font-semibold tracking-[0.3em] text-muted-foreground uppercase block mb-2">
          Often
        </span>
        <h1 className="text-3xl font-bold font-manrope text-foreground">Matches</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {activeMatches.length} active · {pendingMatches.length} pending
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center pt-20">
          <div className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
        </div>
      ) : matches.length === 0 ? (
        <div className="flex flex-col items-center justify-center pt-20 px-8 text-center">
          <div className="w-20 h-20 rounded-full bg-secondary/50 flex items-center justify-center mb-6">
            <Heart size={28} className="text-muted-foreground" />
          </div>
          <h2 className="text-xl font-bold font-manrope text-foreground mb-2">No matches yet</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {user?.gender === "female"
              ? "Explore profiles in your location to find a match."
              : "Your profile is live. Matches will appear here when someone is interested."}
          </p>
          {user?.gender === "female" && (
            <button
              onClick={() => navigate("/browse")}
              className="mt-6 bg-foreground text-background rounded-full px-6 h-11 font-semibold text-sm hover:bg-foreground/90 active:scale-95 transition-transform"
            >
              Browse profiles
            </button>
          )}
        </div>
      ) : (
        <div className="px-6 flex flex-col gap-6">
          {/* Active matches */}
          {activeMatches.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/80 mb-3">
                Active chats
              </h2>
              <div className="flex flex-col gap-3">
                {activeMatches.map((match, idx) => {
                  const other = getOtherPerson(match);
                  return (
                    <motion.button
                      key={match.id}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.06 }}
                      data-testid={`match-card-${match.id}`}
                      onClick={() => navigate(`/chat/${match.id}`)}
                      className="flex items-center gap-4 p-4 bg-card rounded-2xl border border-white/5 hover:border-white/10 transition-colors text-left w-full"
                    >
                      <div className="relative shrink-0">
                        <div className="w-14 h-14 rounded-2xl overflow-hidden bg-secondary">
                          {other.photo ? (
                            <img src={other.photo} alt={other.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <span className="text-xl font-bold text-muted-foreground">{other.name?.[0]}</span>
                            </div>
                          )}
                        </div>
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-verified border-2 border-background" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="font-semibold text-foreground text-sm">{other.name}</span>
                          {match.last_message_at && (
                            <span className="text-xs text-muted-foreground">{timeAgo(match.last_message_at)}</span>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground truncate">
                          {match.last_message || (
                            user?.gender === "female"
                              ? "Say hello first..."
                              : "Waiting for her message..."
                          )}
                        </p>
                      </div>

                      <MessageCircle size={18} className="text-muted-foreground shrink-0" />
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pending matches */}
          {pendingMatches.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/80 mb-3">
                Pending
              </h2>
              <div className="flex flex-col gap-3">
                {pendingMatches.map((match, idx) => {
                  const other = getOtherPerson(match);
                  return (
                    <motion.div
                      key={match.id}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.06 }}
                      data-testid={`pending-match-card-${match.id}`}
                      className="flex items-center gap-4 p-4 bg-card rounded-2xl border border-border opacity-70"
                    >
                      <div className="w-14 h-14 rounded-2xl overflow-hidden bg-secondary shrink-0">
                        {other.photo ? (
                          <img src={other.photo} alt={other.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <span className="text-xl font-bold text-muted-foreground">{other.name?.[0]}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="font-semibold text-foreground text-sm block mb-0.5">{other.name}</span>
                        <div className="flex items-center gap-1.5">
                          <Clock size={12} className="text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">
                            {user?.gender === "female" ? "Waiting for their response" : "Awaiting your acceptance"}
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
