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
} from "lucide-react";
import { useUIStore } from "@/store/uiStore";

const links = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/chat", icon: MessageSquare, label: "Chat" },
  { to: "/friends", icon: Users, label: "Friends" },
  { to: "/files", icon: FolderOpen, label: "Files" },
  { to: "/calls", icon: Phone, label: "Calls" },
  { to: "/rooms", icon: DoorOpenIcon, label: "Rooms" },
  { to: "/knowledge", icon: BookOpen, label: "Knowledge Base" },
  { to: "/notifications", icon: Bell, label: "Notifications", showBadge: true },
  { to: "/friends/blocked", icon: ShieldOff, label: "Blocked" },
];

export default function Sidebar() {
  return (
    <aside className="w-[75px] shrink-0 bg-[#111b21] flex flex-col h-full border-r border-[#1f2e38]">
      <nav className="flex-1 overflow-y-auto scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none]">
        {links.map(({ to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/friends"}
            className={({ isActive }) =>
              `flex items-center justify-center py-3 border-b border-[#1f2e38] last:border-0 transition-colors cursor-pointer ${
                isActive ? "bg-[#2a3942]" : "hover:bg-[#202c33]"
              }`
            }
          >
            <div className="h-10 w-10 rounded-full bg-[#1f2e38] flex items-center justify-center text-[#e9edef] flex-shrink-0">
              <Icon className="h-5 w-5" />
            </div>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
