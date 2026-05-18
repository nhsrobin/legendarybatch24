import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Bell, Heart, MessageSquare, Shield, UserPlus, Trash2, CheckCircle, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { format } from "date-fns";
import { cn } from "../lib/utils";
import { toast } from "react-hot-toast";

interface Notification {
  id: string;
  type: "mention" | "comment" | "like" | "message" | "system" | "admin";
  content: string;
  postId?: string;
  seen: boolean;
  createdAt: string;
}

export default function Notifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
    markAsSeen();
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      const data = await res.json();
      setNotifications(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const markAsSeen = async () => {
    try {
      await fetch("/api/notifications/mark-seen", {
        method: "PATCH",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
    } catch (err) {
      console.error(err);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "like": return <Heart size={18} className="text-red-500 fill-current" />;
      case "comment": return <MessageSquare size={18} className="text-blue-500" />;
      case "mention": return <UserPlus size={18} className="text-orange-500" />;
      case "admin": return <Shield size={18} className="text-purple-500" />;
      case "message": return <MessageSquare size={18} className="text-green-500" />;
      default: return <Bell size={18} className="text-gray-500" />;
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-6 px-4 md:py-10 pb-24 md:pb-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tighter">Notifications</h1>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Stay updated with latest activity</p>
        </div>
      </div>

      <div className="space-y-3">
        {isLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="animate-spin text-orange-600" /></div>
        ) : notifications.length === 0 ? (
          <div className="bg-white rounded-[32px] p-12 text-center border border-gray-100 border-dashed">
            <div className="w-16 h-16 bg-gray-50 rounded-[24px] flex items-center justify-center text-gray-300 mx-auto mb-4">
              <Bell size={32} />
            </div>
            <h3 className="text-lg font-bold text-gray-900">Quiet for now</h3>
            <p className="text-sm font-medium text-gray-500 mt-1">When someone interacts with you, it'll show up here.</p>
          </div>
        ) : (
          <AnimatePresence>
            {notifications.map((n, i) => (
              <motion.div
                key={n.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className={cn(
                  "bg-white rounded-[24px] p-5 shadow-sm border transition-all flex gap-4 items-start relative group",
                  n.seen ? "border-gray-100" : "border-orange-100 bg-orange-50/10 ring-1 ring-orange-100/50"
                )}
              >
                <div className={cn(
                  "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0",
                  n.seen ? "bg-gray-50" : "bg-white shadow-sm"
                )}>
                  {getIcon(n.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={cn(
                    "text-sm leading-snug",
                    n.seen ? "text-gray-600 font-medium" : "text-gray-900 font-bold"
                  )}>
                    {n.content}
                  </p>
                  <span className="text-[10px] font-bold text-gray-400 mt-1.5 block uppercase tracking-widest">
                    {format(new Date(n.createdAt), 'MMM d, p')}
                  </span>
                </div>
                {!n.seen && (
                  <div className="w-2.5 h-2.5 bg-orange-600 rounded-full shadow-lg shadow-orange-200"></div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
