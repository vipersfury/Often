import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Shield, LogOut, User, ChevronRight, MapPin, CheckCircle, Heart } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import BottomNav from "@/components/BottomNav";

export default function Settings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(false);

  const handleLogout = () => { logout(); navigate("/"); toast.success("Logged out"); };

  return (
    <div className="app-container bg-background min-h-screen pb-28">
      <div className="px-6 pt-12 pb-5">
        <div className="flex items-center gap-2 mb-2">
          <Heart size={14} fill="#E99693" style={{ color: "#E99693" }} />
          <span className="text-xs font-bold tracking-[0.2em] uppercase" style={{ color: "#E99693" }}>Often</span>
        </div>
        <h1 className="text-3xl font-bold font-manrope" style={{ color: "#2A3651" }}>Settings</h1>
      </div>

      <div className="px-6 flex flex-col gap-4">
        {/* Profile */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          data-testid="settings-profile-card"
          className="p-5 bg-card rounded-3xl border card-shadow" style={{ borderColor: "#E0DEDC" }}>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0" style={{ backgroundColor: "#F8F6F2" }}>
              {user?.profile_photos?.[0]
                ? <img src={user.profile_photos[0]} alt={user.name} className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center">
                  <User size={22} style={{ color: "#5B5E6E" }} />
                </div>}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-bold font-manrope" style={{ color: "#2A3651" }}>{user?.name}</p>
                {user?.is_verified_face && <Shield size={13} style={{ color: "#2DB886" }} />}
              </div>
              {user?.age_range && <p className="text-sm" style={{ color: "#5B5E6E" }}>{user.age_range}</p>}
              <p className="text-xs capitalize mt-0.5" style={{ color: "#5B5E6E" }}>{user?.gender}</p>
            </div>
          </div>
        </motion.div>

        {/* Verifications */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.07 }}
          className="p-5 bg-card rounded-3xl border" style={{ borderColor: "#E0DEDC" }}>
          <p className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: "#5B5E6E" }}>Verification</p>
          {[
            { label: "Location verified", value: user?.is_verified_location, detail: user?.location_name || "Not set" },
            { label: "Identity verified", value: user?.is_verified_face, detail: "Face matched" },
            { label: "Email verified", value: user?.is_verified_email, detail: user?.email || "—" },
          ].map(({ label, value, detail }) => (
            <div key={label} className="flex items-center justify-between py-2.5 border-b last:border-0" style={{ borderColor: "#F0EBE3" }}>
              <div className="flex items-center gap-3">
                <CheckCircle size={15} style={{ color: value ? "#2DB886" : "#E0DEDC" }} />
                <div>
                  <p className="text-sm font-medium" style={{ color: value ? "#2A3651" : "#5B5E6E" }}>{label}</p>
                  <p className="text-xs" style={{ color: "#5B5E6E" }}>{detail}</p>
                </div>
              </div>
            </div>
          ))}
        </motion.div>

        {/* Location */}
        {user?.location_name && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}
            className="p-5 bg-card rounded-3xl border" style={{ borderColor: "#E0DEDC" }}>
            <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "#5B5E6E" }}>Location</p>
            <div className="flex items-center gap-3">
              <MapPin size={17} style={{ color: "#E99693" }} />
              <div>
                <p className="text-sm font-semibold" style={{ color: "#2A3651" }}>{user.location_name}</p>
                {user.place_address && <p className="text-xs" style={{ color: "#5B5E6E" }}>{user.place_address}</p>}
                <p className="text-xs capitalize" style={{ color: "#5B5E6E" }}>{user.location_type}</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Privacy */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.17 }}
          className="p-5 bg-card rounded-3xl border" style={{ borderColor: "#E0DEDC" }}>
          <p className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: "#5B5E6E" }}>Privacy & Safety</p>
          {[
            { label: "No last names shown", desc: "Only first names are visible" },
            { label: "No exact age", desc: "Age ranges protect your privacy" },
            { label: "No searchable profile", desc: "You can't be searched for" },
            { label: "You control matches", desc: "Withdraw likes anytime" },
          ].map(({ label, desc }) => (
            <div key={label} className="flex items-start gap-3 py-2.5 border-b last:border-0" style={{ borderColor: "#F0EBE3" }}>
              <Shield size={14} className="shrink-0 mt-0.5" style={{ color: "#2DB886" }} />
              <div>
                <p className="text-sm font-medium" style={{ color: "#2A3651" }}>{label}</p>
                <p className="text-xs" style={{ color: "#5B5E6E" }}>{desc}</p>
              </div>
            </div>
          ))}
        </motion.div>

        {/* About */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="p-5 rounded-3xl border" style={{ backgroundColor: "#F8F6F2", borderColor: "#E0DEDC" }}>
          <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: "#5B5E6E" }}>About Often</p>
          <p className="text-xs leading-relaxed" style={{ color: "#5B5E6E" }}>
            Consent over growth. Safety over engagement. Privacy over virality.
            No ads. No dark patterns. No pressure.
          </p>
        </motion.div>

        {/* Logout */}
        {!confirm ? (
          <motion.button initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 }}
            data-testid="settings-logout-btn" onClick={() => setConfirm(true)}
            className="flex items-center justify-between p-5 bg-card rounded-3xl border w-full text-left transition-colors"
            style={{ borderColor: "rgba(224,80,80,0.2)" }}>
            <div className="flex items-center gap-3">
              <LogOut size={17} style={{ color: "#E05050" }} />
              <span className="text-sm font-semibold" style={{ color: "#E05050" }}>Sign out</span>
            </div>
            <ChevronRight size={15} style={{ color: "#5B5E6E" }} />
          </motion.button>
        ) : (
          <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
            className="p-5 bg-card rounded-3xl border" style={{ borderColor: "rgba(224,80,80,0.25)" }}>
            <p className="text-sm font-medium mb-4" style={{ color: "#2A3651" }}>Are you sure you want to sign out?</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirm(false)}
                className="flex-1 py-3 rounded-full border text-sm font-medium" style={{ borderColor: "#E0DEDC", color: "#5B5E6E" }}>
                Cancel
              </button>
              <button data-testid="settings-confirm-logout" onClick={handleLogout}
                className="flex-1 py-3 rounded-full text-sm font-semibold text-white active:scale-95 transition-transform"
                style={{ backgroundColor: "#E05050" }}>
                Sign out
              </button>
            </div>
          </motion.div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
