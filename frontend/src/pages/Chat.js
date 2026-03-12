import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, Send, Shield, AlertTriangle, MoreVertical, Flag, UserX } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { useAuth } from "@/contexts/AuthContext";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function timeStr(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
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
  const [reportReason, setReportReason] = useState("");
  const [showReport, setShowReport] = useState(false);

  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchChat();
    const interval = setInterval(fetchChat, 5000);
    return () => clearInterval(interval);
  }, [matchId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchChat = async () => {
    try {
      const res = await axios.get(`${API}/chat/${matchId}`, { headers });
      setMatch(res.data.match);
      setMessages(res.data.messages);
    } catch (e) {
      if (loading) toast.error("Could not load chat");
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || sending) return;
    setSending(true);
    const content = input.trim();
    setInput("");
    try {
      const res = await axios.post(`${API}/chat/${matchId}`, { content }, { headers });
      setMessages((prev) => [...prev, res.data]);
    } catch (e) {
      setInput(content);
      toast.error(e.response?.data?.detail || "Could not send message");
    } finally {
      setSending(false);
    }
  };

  const handleReport = async () => {
    if (!reportReason.trim()) return toast.error("Please enter a reason");
    const otherId = user?.gender === "female" ? match?.man_id : match?.woman_id;
    try {
      await axios.post(`${API}/report/${otherId}`, { reason: reportReason }, { headers });
      toast.success("Report submitted. Thank you.");
      setShowReport(false);
      setReportReason("");
    } catch {
      toast.error("Could not submit report");
    }
  };

  const handleUnmatch = async () => {
    try {
      await axios.post(`${API}/match/${matchId}/unmatch`, {}, { headers });
      toast.success("Unmatched");
      navigate("/matches");
    } catch {
      toast.error("Could not unmatch");
    }
  };

  const otherName = user?.gender === "female" ? match?.man_name : match?.woman_name;
  const otherPhoto = user?.gender === "female" ? match?.man_photo : match?.woman_photo;
  const isFemale = user?.gender === "female";
  const canSend = isFemale || messages.some((m) => m.sender_id !== user?.id);

  return (
    <div className="app-container bg-background flex flex-col h-screen">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-12 pb-4 border-b border-border shrink-0">
        <button
          data-testid="chat-back-btn"
          onClick={() => navigate("/matches")}
          className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors"
        >
          <ChevronLeft size={20} />
        </button>

        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-full overflow-hidden bg-secondary shrink-0">
            {otherPhoto ? (
              <img src={otherPhoto} alt={otherName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="font-bold text-muted-foreground">{otherName?.[0]}</span>
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-foreground text-sm truncate">{otherName}</p>
            <p className="text-xs text-muted-foreground">Often match</p>
          </div>
        </div>

        <div className="relative">
          <button
            data-testid="chat-menu-btn"
            onClick={() => setShowMenu((s) => !s)}
            className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors"
          >
            <MoreVertical size={18} />
          </button>
          <AnimatePresence>
            {showMenu && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: -5 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="absolute right-0 top-11 bg-card border border-border rounded-2xl overflow-hidden z-50 min-w-[160px] card-shadow"
              >
                <button
                  data-testid="chat-report-btn"
                  onClick={() => { setShowReport(true); setShowMenu(false); }}
                  className="flex items-center gap-3 px-4 py-3 text-sm text-foreground hover:bg-secondary w-full text-left transition-colors"
                >
                  <Flag size={15} className="text-muted-foreground" /> Report
                </button>
                <button
                  data-testid="chat-unmatch-btn"
                  onClick={() => { handleUnmatch(); setShowMenu(false); }}
                  className="flex items-center gap-3 px-4 py-3 text-sm text-destructive hover:bg-secondary w-full text-left transition-colors"
                >
                  <UserX size={15} /> Unmatch
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Safety banner */}
      <div className="px-4 py-2 bg-secondary/30 flex items-center gap-2 shrink-0">
        <Shield size={13} className="text-verified shrink-0" />
        <p className="text-xs text-muted-foreground">Be respectful. Block or report at any time.</p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3 no-scrollbar" onClick={() => setShowMenu(false)}>
        {loading ? (
          <div className="flex justify-center pt-10">
            <div className="w-6 h-6 rounded-full border-2 border-accent border-t-transparent animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 text-center px-6">
            <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center mb-4">
              <Shield size={24} className="text-accent" />
            </div>
            <p className="text-foreground font-semibold mb-1">Chat is open</p>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {isFemale
                ? "Say hello. You opened this connection — no pressure, just genuine interest."
                : "Waiting for her to say hello first. This keeps the space safe and intentional."}
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender_id === user?.id;
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${isMe ? "justify-end" : "justify-start"}`}
              >
                <div
                  data-testid={`message-${msg.id}`}
                  className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                    isMe
                      ? "bg-accent/80 text-white rounded-br-sm"
                      : "bg-card text-foreground border border-white/5 rounded-bl-sm"
                  }`}
                >
                  <p>{msg.content}</p>
                  <p className={`text-xs mt-1 ${isMe ? "text-white/60" : "text-muted-foreground"}`}>
                    {timeStr(msg.created_at)}
                  </p>
                </div>
              </motion.div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-4 pb-8 pt-3 border-t border-border shrink-0">
        {!canSend ? (
          <div className="flex items-center gap-2 py-3 px-4 bg-secondary/30 rounded-2xl">
            <AlertTriangle size={14} className="text-muted-foreground" />
            <p className="text-xs text-muted-foreground">She messages first. This keeps the space safe.</p>
          </div>
        ) : (
          <div className="flex gap-3 items-end">
            <textarea
              data-testid="chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
              placeholder="Write something kind..."
              rows={1}
              className="flex-1 bg-secondary/50 rounded-2xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none border border-border focus:border-accent transition-colors resize-none no-scrollbar"
              style={{ maxHeight: 120 }}
            />
            <button
              data-testid="chat-send-btn"
              onClick={sendMessage}
              disabled={!input.trim() || sending}
              className="w-11 h-11 rounded-full bg-accent flex items-center justify-center hover:bg-accent/90 active:scale-95 transition-transform duration-150 disabled:opacity-40 shrink-0"
            >
              <Send size={17} className="text-white" />
            </button>
          </div>
        )}
      </div>

      {/* Report modal */}
      <AnimatePresence>
        {showReport && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end"
            style={{ maxWidth: 480, margin: "0 auto" }}
          >
            <div className="absolute inset-0 bg-black/60" onClick={() => setShowReport(false)} />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="relative w-full bg-card rounded-t-3xl p-6 z-10"
            >
              <h3 className="text-lg font-bold font-manrope text-foreground mb-2">Report this person</h3>
              <p className="text-sm text-muted-foreground mb-4">We take all reports seriously.</p>
              <textarea
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="What happened?"
                rows={3}
                className="w-full bg-secondary/50 rounded-2xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none border border-border focus:border-accent transition-colors resize-none mb-4"
              />
              <div className="flex gap-3">
                <button onClick={() => setShowReport(false)} className="flex-1 py-3 rounded-full border border-border text-muted-foreground text-sm font-medium hover:bg-secondary transition-colors">
                  Cancel
                </button>
                <button
                  data-testid="report-submit-btn"
                  onClick={handleReport}
                  className="flex-1 py-3 rounded-full bg-destructive text-white text-sm font-semibold hover:bg-destructive/90 active:scale-95 transition-transform"
                >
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
