import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  MessageSquare,
  Users,
  Bell,
  FolderOpen,
  DoorOpenIcon,
  Phone,
  ShieldOff,
  BookOpen,
  Blocks,
  X,
} from "lucide-react";
import { useUIStore } from "@/store/uiStore";

const links = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/chat", icon: MessageSquare, label: "Chat" },
  { to: "/friends", icon: Users, label: "Friends" },
  { to: "/files", icon: FolderOpen, label: "Files" },
  { to: "/calls", icon: Phone, label: "Calls" },
  { to: "/rooms", icon: DoorOpenIcon, label: "Rooms" },
  { to: "/integrations", icon: Blocks, label: "Integrations" },
  { to: "/knowledge", icon: BookOpen, label: "Knowledge Base" },
  { to: "/notifications", icon: Bell, label: "Notifications", showBadge: true },
  { to: "/friends/blocked", icon: ShieldOff, label: "Blocked" },
];

export default function Sidebar() {
  const sidebarOpen = useUIStore((s) => s.sidebarOpen);
  const setSidebarOpen = useUIStore((s) => s.setSidebarOpen);
  const sidebarWidth = useUIStore((s) => s.sidebarWidth);
  const setSidebarWidth = useUIStore((s) => s.setSidebarWidth);

  const isNarrow = sidebarWidth < 150;

  const startResize = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = sidebarWidth;

    const onMove = (ev) => {
      const next = Math.min(420, Math.max(75, startW + ev.clientX - startX));
      setSidebarWidth(next);
    };
    const onUp = () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      document.body.style.userSelect = "";
    };

    document.body.style.userSelect = "none";
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs md:hidden animate-in fade-in duration-200"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        style={{
          width: sidebarOpen ? undefined : sidebarWidth,
        }}
        className={`fixed md:static top-0 left-0 z-50 h-[100dvh] md:h-full w-64 max-w-[80vw] md:max-w-none shrink-0 bg-surface/80 dark:bg-surface2/80 md:bg-surface/50 md:dark:bg-surface2/50 backdrop-blur-xl flex flex-col border-r border-border/60 text-text shadow-sm transition-transform duration-300 ease-in-out select-none ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        {/* Mobile Header in Drawer (Compact, without 'Navigation' text) */}
        <div className="flex items-center justify-end p-3 border-b border-border/60 md:hidden bg-transparent shrink-0">
          <button
            onClick={() => setSidebarOpen(false)}
            aria-label="Close Sidebar"
            className="p-2 rounded-xl text-muted hover:text-text hover:bg-surface2 dark:hover:bg-surface transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto overscroll-contain p-2 md:py-3 space-y-1 scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] pb-6 md:pb-3">
          {links.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              title={label}
              end={to === "/friends"}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-2 md:py-2.5 ${
                  isNarrow ? "md:justify-center md:px-0 md:py-2" : ""
                } rounded-xl transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-semibold border border-emerald-500/20 dark:border-emerald-500/30 shadow-xs"
                    : "text-muted hover:text-text hover:bg-surface2/80 dark:hover:bg-surface/80 border border-transparent"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div
                    className={`h-9 w-9 md:h-10 md:w-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
                      isActive
                        ? "bg-emerald-500/20 dark:bg-emerald-500/30 text-emerald-600 dark:text-emerald-400 shadow-xs ring-1 ring-emerald-500/40"
                        : "bg-surface2/70 dark:bg-surface/70 border border-border/50 text-muted group-hover:text-emerald-600 dark:group-hover:text-emerald-400 group-hover:scale-105 group-hover:border-emerald-500/30"
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5 md:h-5 md:w-5" />
                  </div>
                  {(!isNarrow || sidebarOpen) && (
                    <span className={`font-medium text-sm text-text truncate ${isNarrow ? "md:hidden" : ""}`}>
                      {label}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Desktop drag handle on the border */}
        <div
          onMouseDown={startResize}
          className="hidden md:block absolute top-0 right-[-3px] h-full w-[6px] cursor-col-resize z-50 hover:bg-emerald-500/30 transition-colors"
        />
      </aside>
    </>
  );
}

