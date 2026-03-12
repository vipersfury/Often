import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Heart, MessageCircle, User, Settings } from "lucide-react";

export default function BottomNav() {
  const { user } = useAuth();
  const location = useLocation();

  const femaleLinks = [
    { to: "/browse", icon: Heart, label: "Discover" },
    { to: "/matches", icon: MessageCircle, label: "Matches" },
    { to: "/settings", icon: Settings, label: "Settings" },
  ];

  const maleLinks = [
    { to: "/waiting", icon: User, label: "Status" },
    { to: "/matches", icon: MessageCircle, label: "Matches" },
    { to: "/settings", icon: Settings, label: "Settings" },
  ];

  const links = user?.gender === "female" ? femaleLinks : maleLinks;

  const hiddenPaths = ["/", "/auth", "/verify-location", "/create-profile", "/verify-face"];
  if (hiddenPaths.some((p) => location.pathname.startsWith(p) && p !== "/matches" && p !== "/settings")) {
    if (!location.pathname.startsWith("/browse") && !location.pathname.startsWith("/waiting") && !location.pathname.startsWith("/matches") && !location.pathname.startsWith("/settings") && !location.pathname.startsWith("/chat")) {
      return null;
    }
  }

  return (
    <nav
      data-testid="bottom-nav"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-sm glass rounded-full px-6 py-3 flex justify-around items-center z-40 card-shadow"
    >
      {links.map(({ to, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          data-testid={`nav-${label.toLowerCase()}`}
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 transition-colors duration-200 py-1 px-3 ${
              isActive ? "text-accent" : "text-muted-foreground hover:text-foreground"
            }`
          }
        >
          <Icon size={22} strokeWidth={isActive => isActive ? 2.5 : 1.5} />
          <span className="text-xs font-medium">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
