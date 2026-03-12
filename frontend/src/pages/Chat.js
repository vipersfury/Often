import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, Send, Shield, AlertTriangle, MoreVertical, Flag, UserX } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { useAuth } from "@/contexts/AuthContext";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function timeStr(d) {
  if (!d) return "";
  return new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function Chat() {
  const { token, user } = useAuth();
  const { matchId } = useParams();
  const navigate = useNavigate();
  const bottomRef = useRef(null);
  const [match, setMatch] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchChat();
    const iv = setInterval(fetchChat, 5000);
    return () => clearInterval(iv);
  }, [matchId]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const fetchChat = async () => {
    try {
      const res = await axios.get(`${API}/chat/${matchId}`, { headers });
      setMatch(res.data.match);
      setMessages(res.data.messages);
    } catch (e) {
      if (loading) toast.error("Could not load chat");
    } finally { setLoading(false); }
  };

  const sendMessage = async () => {
    if (!input.trim() || sending) return;
    const content = input.trim();
    setInput("");
    setSending(true);
    try {
      const res = await axios.post(`${API}/chat/${matchId}`, { content }, { headers });
      setMessages(prev => [...prev, res.data]);
    } catch (e) {
      setInput(content);
      toast.error(e.response?.data?.detail || "Could not send");
    } finally { setSending(false); }
  };

  const handleReport = async () => {
    if (!reportReason.trim()) return toast.error("Please enter a reason");
    const otherId = user?.gender === "female" ? match?.man_id : match?.woman_id;
    try {
      await axios.post(`${API}/report/${otherId}`, { reason: reportReason }, { headers });
      toast.success("Report submitted. Thank you.");
      setShowReport(false);
      setReportReason("");
    } catch { toast.error("Could not submit report"); }
  };

  const handleUnmatch = async () => {
    try {
      await axios.post(`${API}/match/${matchId}/unmatch`, {}, { headers });
      navigate("/matches");
    } catch { toast.error("Could not unmatch"); }
  };

  const otherName = user?.gender === "female" ? match?.man_name : match?.woman_name;
  const otherPhoto = user?.gender === "female" ? match?.man_photo : match?.woman_photo;
  const isFemale = user?.gender === "female";
  const canSend = isFemale || messages.some(m => m.sender_id !== user?.id);

  return (
    <div className="app-container bg-background flex flex-col h-screen">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-12 pb-3 border-b" style={{ borderColor: "#E0DEDC", backgroundColor: "#fff" }}>
        <button data-testid="chat-back-btn" onClick={() => navigate("/matches")}
          className="w-9 h-9 rounded-full flex items-center justify-center border transition-colors"
          style={{ borderColor: "#E0DEDC", backgroundColor: "#F8F6F2" }}>
          <ChevronLeft size={19} style={{ color: "#2A3651" }} />
        </button>
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-full overflow-hidden shrink-0" style={{ backgroundColor: "#F8F6F2" }}>
            {otherPhoto
              ? <img src={otherPhoto} alt={otherName} className="w-full h-full object-cover" />
              : <div className="w-full h-full flex items-center justify-center">
                <span className="font-bold text-sm" style={{ color: "#5B5E6E" }}>{otherName?.[0]}</span>
              </div>}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm truncate" style={{ color: "#2A3651" }}>{otherName}</p>
            <p className="text-xs" style={{ color: "#5B5E6E" }}>Often match</p>
          </div>
        </div>
        <div className="relative">
          <button data-testid="chat-menu-btn" onClick={() => setShowMenu(s => !s)}
            className="w-9 h-9 rounded-full flex items-center justify-center border" style={{ borderColor: "#E0DEDC" }}>
            <MoreVertical size={17} style={{ color: "#2A3651" }} />
          </button>
          <AnimatePresence>
            {showMenu && (
              <motion.div initial={{ opacity: 0, scale: 0.9, y: -5 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0 }}
                className="absolute right-0 top-11 bg-card rounded-2xl overflow-hidden z-50 min-w-[160px] card-shadow border" style={{ borderColor: "#E0DEDC" }}>
                <button data-testid="chat-report-btn" onClick={() => { setShowReport(true); setShowMenu(false); }}
                  className="flex items-center gap-3 px-4 py-3 text-sm w-full text-left transition-colors hover:bg-secondary"
                  style={{ color: "#2A3651" }}>
                  <Flag size={14} style={{ color: "#5B5E6E" }} /> Report
                </button>
                <button data-testid="chat-unmatch-btn" onClick={() => { handleUnmatch(); setShowMenu(false); }}
                  className="flex items-center gap-3 px-4 py-3 text-sm w-full text-left transition-colors hover:bg-secondary text-destructive">
                  <UserX size={14} /> Unmatch
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Safety */}
      <div className="px-4 py-2 flex items-center gap-2" style={{ backgroundColor: "rgba(45,184,134,0.06)", borderBottom: "1px solid rgba(45,184,134,0.15)" }}>
        <Shield size={12} style={{ color: "#2DB886" }} />
        <p className="text-xs" style={{ color: "#5B5E6E" }}>Be respectful. Block or report at any time.</p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3 no-scrollbar" onClick={() => setShowMenu(false)}>
        {loading ? (
          <div className="flex justify-center pt-10">
            <div className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: "#E99693", borderTopColor: "transparent" }} />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 text-center px-6">
            <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "rgba(233,150,147,0.08)" }}>
              <Shield size={24} style={{ color: "#E99693" }} />
            </div>
            <p className="font-semibold mb-1" style={{ color: "#2A3651" }}>Chat is open</p>
            <p className="text-sm leading-relaxed" style={{ color: "#5B5E6E" }}>
              {isFemale
                ? "Say hello — you opened this connection."
                : "Waiting for her to say hello first. This keeps the space safe."}
            </p>
          </div>
        ) : messages.map(msg => {
          const isMe = msg.sender_id === user?.id;
          return (
            <motion.div key={msg.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
              <div data-testid={`message-${msg.id}`}
                className="max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed"
                style={isMe
                  ? { backgroundColor: "#2A3651", color: "#F8F6F2", borderBottomRightRadius: 4 }
                  : { backgroundColor: "#fff", color: "#2A3651", border: "1px solid #E0DEDC", borderBottomLeftRadius: 4 }}>
                <p>{msg.content}</p>
                <p className="text-xs mt-1" style={{ color: isMe ? "rgba(248,246,242,0.5)" : "#5B5E6E" }}>{timeStr(msg.created_at)}</p>
              </div>
            </motion.div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-4 pb-8 pt-3 border-t" style={{ borderColor: "#E0DEDC", backgroundColor: "#fff" }}>
        {!canSend ? (
          <div className="flex items-center gap-2 py-3 px-4 rounded-2xl" style={{ backgroundColor: "#F8F6F2" }}>
            <AlertTriangle size={14} style={{ color: "#5B5E6E" }} />
            <p className="text-xs" style={{ color: "#5B5E6E" }}>She messages first. This keeps the space safe.</p>
          </div>
        ) : (
          <div className="flex gap-3 items-end">
            <textarea data-testid="chat-input" value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
              placeholder="Write something kind..." rows={1}
              className="flex-1 rounded-2xl px-4 py-3 text-sm outline-none resize-none no-scrollbar transition-colors border"
              style={{ backgroundColor: "#F8F6F2", borderColor: input ? "#E99693" : "#E0DEDC", color: "#2A3651", maxHeight: 120 }} />
            <button data-testid="chat-send-btn" onClick={sendMessage} disabled={!input.trim() || sending}
              className="w-11 h-11 rounded-full flex items-center justify-center transition-transform active:scale-95 disabled:opacity-40 shrink-0"
              style={{ backgroundColor: "#2A3651" }}>
              <Send size={16} style={{ color: "#F8F6F2" }} />
            </button>
          </div>
        )}
      </div>

      {/* Report modal */}
      <AnimatePresence>
        {showReport && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end" style={{ maxWidth: 480, margin: "0 auto" }}>
            <div className="absolute inset-0 bg-black/25" onClick={() => setShowReport(false)} />
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              className="relative w-full bg-card rounded-t-3xl p-6 z-10 card-shadow-lg">
              <h3 className="text-lg font-bold font-manrope mb-2" style={{ color: "#2A3651" }}>Report this person</h3>
              <p className="text-sm mb-4" style={{ color: "#5B5E6E" }}>We take all reports seriously.</p>
              <textarea value={reportReason} onChange={e => setReportReason(e.target.value)}
                placeholder="What happened?" rows={3}
                className="w-full rounded-2xl px-4 py-3 text-sm outline-none resize-none mb-4 border"
                style={{ backgroundColor: "#F8F6F2", borderColor: "#E0DEDC", color: "#2A3651" }} />
              <div className="flex gap-3">
                <button onClick={() => setShowReport(false)}
                  className="flex-1 py-3 rounded-full border text-sm font-medium" style={{ borderColor: "#E0DEDC", color: "#5B5E6E" }}>
                  Cancel
                </button>
                <button data-testid="report-submit-btn" onClick={handleReport}
                  className="flex-1 py-3 rounded-full text-sm font-semibold text-white active:scale-95 transition-transform"
                  style={{ backgroundColor: "#E05050" }}>
                  Submit Report
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
