import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Shield, LogOut, User, ChevronRight, MapPin, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import BottomNav from "@/components/BottomNav";

export default function Settings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/");
    toast.success("Logged out");
  };

  const verifiedCount = [user?.is_verified_location, user?.is_verified_face, user?.is_verified_email].filter(Boolean).length;

  return (
    <div className="app-container bg-background min-h-screen pb-28">
      <div className="px-6 pt-14 pb-6">
        <span className="text-sm font-semibold tracking-[0.3em] text-muted-foreground uppercase block mb-2">
          Often
        </span>
        <h1 className="text-3xl font-bold font-manrope text-foreground">Settings</h1>
      </div>

      <div className="px-6 flex flex-col gap-5">
        {/* Profile card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          data-testid="settings-profile-card"
          className="p-5 bg-card rounded-3xl border border-white/5 card-shadow"
        >
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl overflow-hidden bg-secondary shrink-0">
              {user?.profile_photos?.[0] ? (
                <img src={user.profile_photos[0]} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <User size={24} className="text-muted-foreground" />
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-bold text-foreground font-manrope">{user?.name}</p>
                {user?.is_verified_face && (
                  <Shield size={14} className="text-verified" title="Identity verified" />
                )}
              </div>
              {user?.age_range && <p className="text-sm text-muted-foreground">{user.age_range}</p>}
              <p className="text-xs text-muted-foreground capitalize mt-0.5">{user?.gender}</p>
            </div>
          </div>
        </motion.div>

        {/* Verification status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-5 bg-card rounded-3xl border border-white/5"
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/80 mb-4">
            Verification
          </p>
          <div className="flex flex-col gap-3">
            {[
              { label: "Location verified", value: user?.is_verified_location, detail: user?.location_name || "Not set" },
              { label: "Identity verified", value: user?.is_verified_face, detail: "Face matched" },
              { label: "Email verified", value: user?.is_verified_email, detail: user?.email || "—" },
            ].map(({ label, value, detail }) => (
              <div key={label} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CheckCircle size={16} className={value ? "text-verified" : "text-border"} />
                  <div>
                    <p className={`text-sm font-medium ${value ? "text-foreground" : "text-muted-foreground"}`}>{label}</p>
                    <p className="text-xs text-muted-foreground">{detail}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Location info */}
        {user?.location_name && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="p-5 bg-card rounded-3xl border border-white/5"
          >
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/80 mb-3">
              Location
            </p>
            <div className="flex items-center gap-3">
              <MapPin size={18} className="text-muted-foreground" />
              <div>
                <p className="text-sm font-semibold text-foreground">{user.location_name}</p>
                <p className="text-xs text-muted-foreground capitalize">{user.location_type}</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Privacy & Safety */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-5 bg-card rounded-3xl border border-white/5"
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/80 mb-4">
            Privacy & Safety
          </p>
          <div className="flex flex-col gap-0">
            {[
              { label: "No last names shown", desc: "Only first names are visible" },
              { label: "No exact age", desc: "Age ranges protect your privacy" },
              { label: "No searchable profile", desc: "You can't be searched for" },
              { label: "You control matches", desc: "Withdraw likes anytime" },
            ].map(({ label, desc }) => (
              <div key={label} className="flex items-start gap-3 py-3 border-b border-border last:border-0">
                <Shield size={15} className="text-verified shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* App info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="p-5 bg-secondary/20 rounded-3xl border border-border"
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground/80 mb-3">About Often</p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Often is a mutual-intent verification app. We do not use your data for advertising.
            Consent over growth. Safety over engagement. Privacy over virality.
          </p>
        </motion.div>

        {/* Logout */}
        {!showLogoutConfirm ? (
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            data-testid="settings-logout-btn"
            onClick={() => setShowLogoutConfirm(true)}
            className="flex items-center justify-between p-5 bg-card rounded-3xl border border-destructive/20 w-full text-left hover:bg-destructive/5 transition-colors"
          >
            <div className="flex items-center gap-3">
              <LogOut size={18} className="text-destructive" />
              <span className="text-sm font-semibold text-destructive">Sign out</span>
            </div>
            <ChevronRight size={16} className="text-muted-foreground" />
          </motion.button>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-5 bg-card rounded-3xl border border-destructive/30"
          >
            <p className="text-sm text-foreground font-medium mb-4">Are you sure you want to sign out?</p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 py-3 rounded-full border border-border text-sm font-medium text-muted-foreground hover:bg-secondary transition-colors"
              >
                Cancel
              </button>
              <button
                data-testid="settings-confirm-logout"
                onClick={handleLogout}
                className="flex-1 py-3 rounded-full bg-destructive text-white text-sm font-semibold hover:bg-destructive/90 active:scale-95 transition-transform"
              >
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
