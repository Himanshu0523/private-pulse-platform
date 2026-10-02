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
  { to: "/integrations", icon: Blocks, label: "Apps" },
  { to: "/knowledge", icon: BookOpen, label: "Knowledge" },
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
        className={`fixed md:static top-0 left-0 z-50 h-[100dvh] md:h-full w-64 max-w-[80vw] md:max-w-none shrink-0 bg-[var(--pulse-bg-secondary)] flex flex-col border-r border-[var(--pulse-border-subtle)] text-[var(--pulse-text-primary)] shadow-sm transition-transform duration-300 ease-in-out select-none ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        {/* Sidebar Brand Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--pulse-border-subtle)] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[var(--pulse-primary)]/15 border border-[var(--pulse-primary)]/30 flex items-center justify-center text-[var(--pulse-primary)] font-bold text-base shadow-xs">
              P
            </div>
            {(!isNarrow || sidebarOpen) && (
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm tracking-wide text-[var(--pulse-text-primary)]">PULSE</span>
                <span className="w-2 h-2 rounded-full bg-[var(--pulse-cyan)] pulse-signal-active" title="Live System Ready" />
              </div>
            )}
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            aria-label="Close Sidebar"
            className="md:hidden p-1.5 rounded-lg text-[var(--pulse-text-secondary)] hover:text-[var(--pulse-text-primary)] hover:bg-[var(--pulse-surface-hover)] transition-colors cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto overscroll-contain p-2 space-y-1 scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] pb-6 md:pb-3">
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
                } rounded-[10px] transition-all duration-150 cursor-pointer ${
                  isActive
                    ? "bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] font-medium border border-[var(--pulse-primary)]/30 shadow-xs"
                    : "text-[var(--pulse-text-secondary)] hover:text-[var(--pulse-text-primary)] hover:bg-[var(--pulse-surface-hover)] border border-transparent"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div
                    className={`h-8 w-8 md:h-9 md:w-9 rounded-[8px] flex items-center justify-center shrink-0 transition-all duration-150 ${
                      isActive
                        ? "bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] shadow-xs ring-1 ring-[var(--pulse-primary)]/40"
                        : "bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] text-[var(--pulse-text-muted)] group-hover:text-[var(--pulse-text-primary)] group-hover:border-[var(--pulse-border)]"
                    }`}
                  >
                    <Icon className={`h-4 w-4 md:h-4.5 md:w-4.5 ${isActive ? 'text-[var(--pulse-primary-hover)]' : 'text-[var(--pulse-text-muted)] group-hover:text-[var(--pulse-primary)]'}`} />
                  </div>
                  {(!isNarrow || sidebarOpen) && (
                    <span className={`text-sm truncate ${isNarrow ? "md:hidden" : ""}`}>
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
          className="hidden md:block absolute top-0 right-[-3px] h-full w-[6px] cursor-col-resize z-50 hover:bg-[var(--pulse-primary)]/30 transition-colors"
        />
      </aside>
    </>
  );
}

