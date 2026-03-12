import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Heart, MessageCircle, User, Settings } from "lucide-react";

export default function BottomNav() {
  const { user } = useAuth();
  const location = useLocation();

  const showNavPaths = ["/browse", "/waiting", "/matches", "/chat", "/settings"];
  if (!showNavPaths.some((p) => location.pathname.startsWith(p))) return null;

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
            `flex flex-col items-center gap-1 transition-colors duration-200 py-1 px-3 ${isActive ? "" : ""}`
          }
        >
          {({ isActive }) => (
            <>
              <Icon size={22} strokeWidth={isActive ? 2.5 : 1.8}
                style={{ color: isActive ? "#E99693" : "#5B5E6E" }} />
              <span className="text-xs font-semibold"
                style={{ color: isActive ? "#E99693" : "#5B5E6E" }}>
                {label}
              </span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
