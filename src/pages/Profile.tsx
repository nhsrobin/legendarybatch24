import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { User, Mail, Hash, Calendar, Camera, Settings, Shield, Bell, Lock, ChevronRight, Loader2, LogOut } from "lucide-react";
import { motion } from "motion/react";
import { format } from "date-fns";
import { cn } from "../lib/utils";
import { toast } from "react-hot-toast";

export default function Profile() {
  const { user, login, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("profile");
  const [name, setName] = useState(user?.name || "");
  const [avatar, setAvatar] = useState(user?.avatar || "");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setAvatar(user.avatar);
    }
  }, [user]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({ name, avatar })
      });
      if (res.ok) {
        const updatedUser = await res.json();
        login(localStorage.getItem("token")!, updatedUser);
        toast.success("Profile updated!");
      } else {
        toast.error("Failed to update profile");
      }
    } catch (err) {
      toast.error("An error occurred");
    } finally {
      setIsSaving(false);
    }
  };

  const tabs = [
    { id: "profile", label: "My Profile", icon: User },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security", icon: Lock },
  ];

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-10 h-full overflow-y-auto pb-24 md:pb-10">
      <div className="flex flex-col md:flex-row gap-6 md:gap-10">
        {/* Sidebar Nav */}
        <div className="w-full md:w-64 space-y-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "w-full flex items-center justify-between px-4 py-4 rounded-[22px] transition-all group",
                activeTab === tab.id 
                  ? "bg-white shadow-xl shadow-gray-100 text-gray-900 border border-gray-50" 
                  : "text-gray-500 hover:bg-gray-50 mb-1"
              )}
            >
              <div className="flex items-center gap-3">
                <tab.icon size={20} className={cn("transition-transform", activeTab === tab.id && "scale-110")} />
                <span className="font-bold text-sm tracking-tight">{tab.label}</span>
              </div>
              <ChevronRight size={16} className={cn("transition-transform opacity-0 group-hover:opacity-100", activeTab === tab.id && "translate-x-1 opacity-100")} />
            </button>
          ))}
          {/* Logout Button (Mobile Only) */}
          <button
            onClick={logout}
            className="md:hidden w-full flex items-center justify-between px-4 py-4 rounded-[22px] transition-all bg-red-50 text-red-600 border border-red-100"
          >
            <div className="flex items-center gap-3">
              <LogOut size={20} />
              <span className="font-bold text-sm tracking-tight text-red-600">Logout Session</span>
            </div>
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1">
          {activeTab === "profile" && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-[40px] border border-gray-100 shadow-sm p-8 md:p-10"
            >
              <div className="flex flex-col items-center mb-10">
                <div className="relative group">
                  <img 
                    src={user?.avatar} 
                    className="w-32 h-32 rounded-[40px] object-cover ring-8 ring-orange-50 shadow-2xl shadow-orange-100/50" 
                    alt={user?.name} 
                  />
                  <button 
                    onClick={() => {
                      const url = prompt("Enter new avatar URL:", avatar);
                      if (url) setAvatar(url);
                    }}
                    className="absolute -bottom-2 -right-2 bg-orange-600 text-white p-3 rounded-[18px] shadow-lg shadow-orange-200 hover:bg-orange-700 transition-all active:scale-90"
                  >
                    <Camera size={20} />
                  </button>
                </div>
                <div className="mt-6 text-center w-full max-w-xs">
                  <input 
                    type="text" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="text-2xl font-black text-gray-900 tracking-tighter bg-transparent border-none focus:ring-0 text-center w-full"
                    placeholder="Enter your name"
                  />
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 text-orange-600 text-[10px] font-black uppercase tracking-wider mt-2 border border-orange-100">
                    <Shield size={12} />
                    {user?.role}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 rounded-[28px] bg-gray-50 flex items-center gap-4">
                  <div className="p-3 bg-white text-orange-600 rounded-2xl shadow-sm">
                    <Mail size={20} />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-0.5">Email Address</label>
                    <p className="font-bold text-gray-900 text-sm">{user?.email}</p>
                  </div>
                </div>

                <div className="p-6 rounded-[28px] bg-gray-50 flex items-center gap-4">
                  <div className="p-3 bg-white text-orange-600 rounded-2xl shadow-sm">
                    <Hash size={20} />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-0.5">Student Roll</label>
                    <p className="font-bold text-gray-900 text-sm">#24001</p>
                  </div>
                </div>

                <div className="p-6 rounded-[28px] bg-gray-50 flex items-center gap-4">
                  <div className="p-3 bg-white text-orange-600 rounded-2xl shadow-sm">
                    <Calendar size={20} />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-0.5">Member Since</label>
                    <p className="font-bold text-gray-900 text-sm">May 18, 2026</p>
                  </div>
                </div>

                <div className="p-6 rounded-[28px] bg-gray-50 flex items-center gap-4">
                  <div className="p-3 bg-white text-orange-600 rounded-2xl shadow-sm">
                    <Settings size={20} />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-0.5">App Status</label>
                    <p className="font-bold text-gray-900 text-sm">Verified Profile</p>
                  </div>
                </div>
              </div>

              <button 
                onClick={handleSave}
                disabled={isSaving}
                className="w-full mt-10 py-5 bg-orange-600 hover:bg-orange-700 text-white rounded-[24px] font-black text-sm uppercase tracking-widest shadow-xl shadow-orange-100 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
              >
                {isSaving && <Loader2 className="animate-spin" size={20} />}
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
            </motion.div>
          )}

          {activeTab === 'notifications' && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-[40px] border border-gray-100 shadow-sm p-8"
            >
              <h3 className="text-xl font-bold mb-6">Notification Settings</h3>
              <div className="space-y-4">
                {['Push Notifications', 'Email Alerts', 'New Post Mentions', 'Message Tones'].map((item) => (
                  <div key={item} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                    <span className="font-bold text-gray-700">{item}</span>
                    <div className="w-12 h-6 bg-orange-600 rounded-full relative p-1 cursor-pointer">
                      <div className="w-4 h-4 bg-white rounded-full ml-auto shadow-sm"></div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
