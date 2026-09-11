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

  return (
    <>
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed md:static top-0 left-0 z-50 h-full w-[240px] md:w-[75px] shrink-0 bg-[#111b21] flex flex-col border-r border-[#1f2e38] transition-transform duration-300 ease-in-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        {/* Mobile Header in Drawer */}
        <div className="flex items-center justify-between p-4 border-b border-[#1f2e38] md:hidden">
          <span className="font-bold text-[#e9edef] text-base">Menu</span>
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-1 rounded-lg text-[#8696a0] hover:text-[#e9edef] hover:bg-[#202c33]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none]">
          {links.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/friends"}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 md:px-0 md:justify-center py-3 border-b border-[#1f2e38] last:border-0 transition-colors cursor-pointer ${
                  isActive ? "bg-[#2a3942] text-emerald-400" : "hover:bg-[#202c33] text-[#e9edef]"
                }`
              }
            >
              <div className="h-10 w-10 rounded-full bg-[#1f2e38] flex items-center justify-center text-inherit flex-shrink-0">
                <Icon className="h-5 w-5" />
              </div>
              <span className="md:hidden font-medium text-sm text-[#e9edef]">{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}

