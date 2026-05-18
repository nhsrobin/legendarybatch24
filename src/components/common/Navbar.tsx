import { Link, useLocation } from "react-router-dom";
import { Home, MessageCircle, FolderArchive, User, Settings, LogOut, ShieldCheck, Bell } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { cn } from "../../lib/utils";
import { useState, useEffect } from "react";
import { io } from "socket.io-client";

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [unreadMsgs, setUnreadMsgs] = useState(0);
  const [unreadNotifs, setUnreadNotifs] = useState(0);

  useEffect(() => {
    if (!user) return;
    
    // Initial fetch
    fetch("/api/notifications", {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
    }).then(res => res.json()).then(data => {
      setUnreadNotifs(data.filter((n: any) => !n.seen).length);
    });

    const socket = io();
    socket.emit("join_chat", user.id);
    
    socket.on("new_notification", () => {
      setUnreadNotifs(prev => prev + 1);
    });

    socket.on("receive_message", (msg) => {
      if (location.pathname !== "/chat" && msg.receiverId === user.id) {
        setUnreadMsgs(prev => prev + 1);
      }
    });

    return () => { socket.disconnect(); };
  }, [user, location.pathname]);

  useEffect(() => {
    if (location.pathname === "/chat") setUnreadMsgs(0);
  }, [location.pathname]);

  const navItems = [
    { label: "Feed", icon: Home, path: "/" },
    { label: "Notifications", icon: Bell, path: "/notifications", badge: unreadNotifs },
    { label: "Chat", icon: MessageCircle, path: "/chat", badge: unreadMsgs },
    { label: "Archive", icon: FolderArchive, path: "/archive" },
    { label: "Profile", icon: User, path: "/profile" },
  ];

  if (user?.role === "superadmin") {
    navItems.push({ label: "Admin", icon: ShieldCheck, path: "/admin" });
  }

  return (
    <>
      {/* Mobile Bottom Bar */}
      <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-gray-200 flex items-center justify-around px-2 z-50 md:hidden">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={cn(
              "flex flex-col items-center justify-center p-1 rounded-xl transition-all duration-300 relative min-w-[60px]",
              location.pathname === item.path ? "text-orange-600 scale-105" : "text-gray-500"
            )}
          >
            <div className="relative">
              <item.icon size={20} />
              {(item.badge !== undefined && item.badge > 0) && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[8px] font-black w-4 h-4 flex items-center justify-center rounded-full ring-2 ring-white">
                  {item.badge}
                </span>
              )}
            </div>
            <span className="text-[9px] mt-1 font-bold whitespace-nowrap">{item.label}</span>
          </Link>
        ))}
      </nav>

      {/* Desktop Sidebar */}
      <nav className="hidden md:flex flex-col w-20 lg:w-64 h-screen sticky top-0 bg-white border-r border-gray-200 p-4 transition-all duration-300">
        <div className="flex items-center gap-3 px-2 mb-10">
          <div className="w-10 h-10 bg-orange-600 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-orange-200 shrink-0">
            L
          </div>
          <span className="hidden lg:block font-extrabold text-xl text-gray-900 tracking-tighter">Legendary<span className="text-orange-600">24</span></span>
        </div>

        <div className="flex-1 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-4 px-4 py-3 rounded-2xl transition-all duration-300 group",
                location.pathname === item.path 
                  ? "bg-orange-50 text-orange-600 shadow-sm" 
                  : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              <item.icon size={24} className={cn("transition-transform group-hover:scale-110", location.pathname === item.path && "scale-110")} />
              <span className="hidden lg:block font-medium">{item.label}</span>
            </Link>
          ))}
        </div>

        <div className="pt-6 border-t border-gray-100">
          <button 
            onClick={logout}
            className="w-full flex items-center gap-4 px-4 py-3 rounded-2xl text-gray-500 hover:bg-red-50 hover:text-red-600 transition-all duration-300 group"
          >
            <LogOut size={24} className="group-hover:translate-x-1 transition-transform" />
            <span className="hidden lg:block font-medium">Logout</span>
          </button>
        </div>
      </nav>
    </>
  );
}
