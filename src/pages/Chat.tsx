import { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { Search, Send, Plus, MoreVertical, Phone, Video, Loader2, MessageCircle, Smile, Reply, Trash2, Pin, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../lib/utils";
import { io, Socket } from "socket.io-client";
import { format, isSameDay } from "date-fns";
import { toast } from "react-hot-toast";

interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  isGroup: boolean;
  seen: boolean;
  replyTo?: string;
  reactions?: Record<string, string[]>;
  createdAt: string;
}

interface ChatUser {
  id: string;
  name: string;
  avatar: string;
  online?: boolean;
  lastMessage?: string;
  lastMessageAt?: string;
  isUnread?: boolean;
  isGroup?: boolean;
}

export default function Chat() {
  const { user } = useAuth();
  const [activeChat, setActiveChat] = useState<ChatUser | null>(null);
  const [messageInput, setMessageInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [chats, setChats] = useState<ChatUser[]>([]);
  const [allUsers, setAllUsers] = useState<ChatUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isShowingAllUsers, setIsShowingAllUsers] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const [showTimeFor, setShowTimeFor] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [reactionPopup, setReactionPopup] = useState<string | null>(null);

  useEffect(() => {
    socketRef.current = io();
    socketRef.current.emit("join_chat", user?.id);

    socketRef.current.on("receive_message", (msg: Message) => {
      setMessages(prev => {
        if (activeChat?.id === msg.senderId || activeChat?.id === msg.receiverId || (msg.isGroup && activeChat?.id === msg.receiverId)) {
          return [...prev, msg];
        }
        return prev;
      });
      
      if (activeChat?.id === msg.senderId) {
        socketRef.current?.emit("mark_seen", { messageIds: [msg.id], userId: user?.id });
      }

      updateChatListWithNewMessage(msg);
    });

    socketRef.current.on("messages_seen", ({ messageIds }: { messageIds: string[] }) => {
      setMessages(prev => prev.map(m => messageIds.includes(m.id) ? { ...m, seen: true } : m));
    });

    fetchInitialData();

    return () => {
      socketRef.current?.disconnect();
    };
  }, [user, activeChat]);

  const updateChatListWithNewMessage = (msg: Message) => {
    setChats(prev => {
      const partnerId = msg.isGroup ? msg.receiverId : (msg.senderId === user?.id ? msg.receiverId : msg.senderId);
      const chatIndex = prev.findIndex(c => c.id === partnerId);
      
      if (chatIndex === -1) {
        // We only add new people if a message was actually sent
        // But for the recipient, we need to show it.
        const partner = allUsers.find(u => u.id === partnerId);
        if (partner) {
          const newChat = { ...partner, lastMessage: msg.content, lastMessageAt: msg.createdAt, isUnread: msg.senderId !== user?.id };
          return [newChat, ...prev];
        }
        return prev;
      }

      const updatedChat = { ...prev[chatIndex], lastMessage: msg.content, lastMessageAt: msg.createdAt, isUnread: msg.senderId !== user?.id };
      const others = prev.filter((_, i) => i !== chatIndex);
      return [updatedChat, ...others];
    });
  };

  useEffect(() => {
    if (activeChat && messages.length > 0) {
      const unseenIds = messages
        .filter(m => m.senderId === activeChat.id && !m.seen)
        .map(m => m.id);
      
      if (unseenIds.length > 0) {
        socketRef.current?.emit("mark_seen", { messageIds: unseenIds, userId: user?.id });
        setChats(prev => prev.map(c => c.id === activeChat.id ? { ...c, isUnread: false } : c));
      }
    }
  }, [activeChat, messages]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (activeChat) {
      fetchHistory();
      setReplyingTo(null);
    }
  }, [activeChat]);

  const fetchInitialData = async () => {
    try {
      const usersRes = await fetch("/api/users", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      const allUsersData: ChatUser[] = await usersRes.json();
      setAllUsers(allUsersData);

      const msgsRes = await fetch("/api/messages/all", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      const allMsgs: Message[] = await msgsRes.json();

      const batchGroup = allUsersData.find(u => u.id === "legendary-batch-24");
      const activeChatsMap = new Map<string, ChatUser>();
      
      if (batchGroup) {
        const groupMsgs = allMsgs.filter(m => m.receiverId === batchGroup.id);
        const lastMsg = groupMsgs[groupMsgs.length - 1];
        activeChatsMap.set(batchGroup.id, {
          ...batchGroup,
          lastMessage: lastMsg?.content,
          lastMessageAt: lastMsg?.createdAt,
          isUnread: groupMsgs.some(m => !m.seen && m.senderId !== user?.id)
        });
      }

      allMsgs.forEach(msg => {
        if (msg.isGroup) return;
        const partnerId = msg.senderId === user?.id ? msg.receiverId : msg.senderId;
        const partner = allUsersData.find(u => u.id === partnerId);
        
        if (partner) {
          const existing = activeChatsMap.get(partnerId);
          if (!existing || new Date(msg.createdAt) > new Date(existing.lastMessageAt || 0)) {
             activeChatsMap.set(partnerId, {
               ...partner,
               lastMessage: msg.content,
               lastMessageAt: msg.createdAt,
               isUnread: existing?.isUnread || (!msg.seen && msg.senderId !== user?.id)
             });
          }
        }
      });

      setChats(Array.from(activeChatsMap.values()));
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchHistory = async () => {
    if (!activeChat) return;
    try {
      const res = await fetch(`/api/messages/${activeChat.id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      const history = await res.json();
      setMessages(history);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !activeChat) return;

    const msgData = {
      senderId: user?.id,
      receiverId: activeChat.id,
      content: messageInput,
      isGroup: activeChat.isGroup || false,
      replyTo: replyingTo?.id
    };

    socketRef.current?.emit("send_message", msgData);
    setMessageInput("");
    setReplyingTo(null);
  };

  const deleteChat = async (id: string) => {
    if (!confirm("Delete this conversation?")) return;
    try {
      await fetch(`/api/chats/${id}`, { 
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      setChats(prev => prev.filter(c => c.id !== id));
      if (activeChat?.id === id) setActiveChat(null);
      toast.success("Conversation removed");
    } catch (err) {
      toast.error("Failed to delete chat");
    }
  };

  const startNewChat = (u: ChatUser) => {
    if (!chats.find(c => c.id === u.id)) {
      setChats(prev => [u, ...prev]);
    }
    setActiveChat(u);
    setIsShowingAllUsers(false);
  };

  return (
    <div className="flex h-full bg-white overflow-hidden relative">
      <aside className={cn(
        "w-full md:w-[360px] h-full flex flex-col border-r border-gray-100 bg-white z-30 transition-transform duration-300",
        activeChat ? "-translate-x-full md:translate-x-0 absolute md:relative" : "translate-x-0 md:relative"
      )}>
        <div className="p-5 md:p-6 pb-2">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-black text-gray-900 tracking-tighter">Chats</h1>
            <div className="flex gap-2">
              <button onClick={() => setIsShowingAllUsers(true)} className="w-9 h-9 flex items-center justify-center bg-gray-50 rounded-full text-gray-900 hover:bg-gray-100 transition-colors">
                <Plus size={18} />
              </button>
              <button className="w-9 h-9 flex items-center justify-center bg-gray-50 rounded-full text-gray-900 hover:bg-gray-100 transition-colors">
                <Video size={18} />
              </button>
            </div>
          </div>
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-orange-600 transition-colors" size={18} />
            <input placeholder="Search Messenger" className="w-full bg-gray-100 border-none rounded-full py-3 pl-12 pr-4 text-sm font-medium placeholder:text-gray-500 focus:ring-2 focus:ring-orange-600/20 transition-all" />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto px-3 py-2 scrollbar-hide pb-20 md:pb-4">
          {isLoading ? (
            <div className="flex justify-center py-10"><Loader2 className="animate-spin text-orange-600" /></div>
          ) : (
            chats.sort((a,b) => {
              if (a.id === "legendary-batch-24") return -1;
              if (b.id === "legendary-batch-24") return 1;
              return new Date(b.lastMessageAt || 0).getTime() - new Date(a.lastMessageAt || 0).getTime();
            }).map((chat) => (
              <div key={chat.id} className="relative group mb-1">
                <button 
                  onClick={() => setActiveChat(chat)}
                  className={cn(
                    "w-full flex items-center gap-3 p-3 rounded-2xl transition-all group",
                    activeChat?.id === chat.id ? "bg-orange-50/50" : "hover:bg-gray-50"
                  )}
                >
                  <div className="relative shrink-0">
                    <img src={chat.avatar} className={cn("w-14 h-14 object-cover ring-2 ring-white", chat.isGroup ? "rounded-2xl" : "rounded-full")} alt="" />
                    {!chat.isGroup && <div className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full"></div>}
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <div className="flex justify-between items-center mb-0.5">
                      <h3 className={cn(
                        "text-[15px] tracking-tight truncate",
                        chat.isUnread ? "font-black text-gray-900" : "font-semibold text-gray-900"
                      )}>
                        {chat.id === "legendary-batch-24" && <Pin size={12} className="inline mr-1 text-orange-600 rotate-45" />}
                        {chat.name}
                      </h3>
                      <span className="text-[11px] text-gray-400 font-bold whitespace-nowrap ml-2">
                        {chat.lastMessageAt ? format(new Date(chat.lastMessageAt), 'h:mm a') : ''}
                      </span>
                    </div>
                    <p className={cn(
                      "text-xs truncate max-w-[180px]",
                      chat.isUnread ? "font-bold text-gray-900" : "text-gray-500 font-medium"
                    )}>
                      {chat.lastMessage || (chat.isGroup ? "Welcome to the batch group!" : "Say hi!")}
                    </p>
                  </div>
                  {chat.isUnread && (
                    <div className="w-2.5 h-2.5 bg-orange-600 rounded-full shrink-0 ml-1"></div>
                  )}
                </button>
                {!chat.isGroup && (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 flex gap-2 transition-all">
                    <button onClick={(e) => { e.stopPropagation(); deleteChat(chat.id); }} className="w-8 h-8 bg-white shadow-xl rounded-full flex items-center justify-center text-red-500 hover:bg-red-50 border border-gray-100">
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </aside>

      <AnimatePresence>
        {isShowingAllUsers && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white w-full max-w-md rounded-[32px] shadow-2xl p-6 overflow-hidden flex flex-col max-h-[80vh]">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-black text-gray-900 tracking-tighter">New Message</h2>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Select a student to chat</p>
                </div>
                <button onClick={() => setIsShowingAllUsers(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><X size={20} /></button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-1 scrollbar-hide">
                {allUsers.filter(u => u.id !== user?.id && !u.isGroup).map(u => (
                  <button key={u.id} onClick={() => startNewChat(u)} className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 rounded-2xl transition-all">
                    <img src={u.avatar} className="w-10 h-10 rounded-full object-cover" />
                    <div className="text-left"><p className="text-sm font-bold text-gray-900">{u.name}</p><p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Active Batch</p></div>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className={cn(
        "flex-1 flex flex-col h-full bg-white z-20 transition-transform duration-300",
        activeChat ? "translate-x-0" : "translate-x-full md:translate-x-0 absolute md:relative w-full"
      )}>
        {activeChat ? (
          <>
            <header className="w-full p-4 md:p-6 border-b border-gray-50 flex items-center justify-between sticky top-0 bg-white/80 backdrop-blur-xl z-20">
              <div className="flex items-center gap-3 md:gap-4 overflow-hidden">
                <button onClick={() => setActiveChat(null)} className="md:hidden p-2 text-gray-500 hover:bg-gray-50 rounded-xl transition-all"><Plus size={20} className="rotate-45" /></button>
                <img src={activeChat.avatar} className={cn("w-9 h-9 md:w-12 md:h-12 object-cover shrink-0", activeChat.isGroup ? "rounded-2xl" : "rounded-full")} alt="" />
                <div className="min-w-0">
                  <h2 className="font-bold text-gray-900 text-sm md:text-base leading-tight truncate">{activeChat.name}</h2>
                  <span className="flex items-center gap-1.5 text-[10px] md:text-xs font-bold text-green-500">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span> {activeChat.isGroup ? "Everyone Online" : "Active Now"}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 md:gap-2">
                <button className="p-2 md:p-2.5 text-orange-600 bg-orange-50 hover:bg-orange-100 rounded-xl transition-all"><Phone size={18} /></button>
                <button className="hidden sm:block p-2 md:p-2.5 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-xl transition-all"><Video size={18} /></button>
                <button className="p-2 md:p-2.5 text-gray-400 hover:bg-gray-50 rounded-xl"><MoreVertical size={18} /></button>
              </div>
            </header>

            <div className="flex-1 w-full overflow-y-auto p-4 space-y-1 scrollbar-hide">
              {messages.map((msg, i) => {
                const isMine = msg.senderId === user?.id;
                const nextMsg = messages[i+1];
                const prevMsg = messages[i-1];
                const isSameSenderAsNext = nextMsg?.senderId === msg.senderId;
                const isSameSenderAsPrev = prevMsg?.senderId === msg.senderId;
                const replyTarget = messages.find(m => m.id === msg.replyTo);
                return (
                  <div key={msg.id} className="flex flex-col">
                    {(!prevMsg || !isSameDay(new Date(msg.createdAt), new Date(prevMsg.createdAt))) && (
                      <div className="text-center py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">{format(new Date(msg.createdAt), 'MMMM d, yyyy')}</div>
                    )}
                    <div className={cn("flex items-end gap-2 group relative", isMine ? "flex-row-reverse" : "flex-row")}>
                      {!isMine && (
                        <div className="w-8 h-8 rounded-full overflow-hidden shrink-0">
                          {(!isSameSenderAsNext || activeChat.isGroup) ? (
                             activeChat.isGroup ? <div className="w-full h-full bg-orange-100 flex items-center justify-center text-[10px] font-bold text-orange-600">{msg.senderId.substring(0,2).toUpperCase()}</div>
                             : <img src={activeChat.avatar} className="w-full h-full object-cover" />
                          ) : <div className="w-full h-full" />}
                        </div>
                      )}
                      <div className={cn("flex flex-col max-w-[75%] relative", isMine ? "items-end" : "items-start")}>
                        {replyTarget && <div className={cn("bg-gray-100 px-3 py-2 rounded-t-[18px] text-[11px] text-gray-500 mb-[-10px] pb-4 truncate max-w-[200px] border-b border-white/20", isMine ? "mr-2" : "ml-2")}><Reply size={10} className="inline mr-1" />{replyTarget.content}</div>}
                        <motion.div onClick={() => setShowTimeFor(showTimeFor === msg.id ? null : msg.id)} whileTap={{ scale: 0.98 }} className={cn("p-3 rounded-[18px] text-sm font-medium relative z-10 shadow-sm", isMine ? "bg-[#0084FF] text-white" : "bg-[#F0F0F0] text-gray-900")}>
                          {msg.content}
                        </motion.div>
                        <div className={cn("absolute top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 flex gap-1 transition-opacity", isMine ? "right-full mr-2" : "left-full ml-2")}>
                          <button onClick={() => setReplyingTo(msg)} className="p-1.5 hover:bg-gray-100 rounded-full text-gray-400"><Reply size={16} /></button>
                        </div>
                      </div>
                    </div>
                    {showTimeFor === msg.id && <div className={cn("text-[10px] font-bold text-gray-400 my-1", isMine ? "text-right pr-2" : "pl-11")}>{format(new Date(msg.createdAt), 'hh:mm a')}</div>}
                  </div>
                );
              })}
              <div ref={scrollRef} className="h-4" />
            </div>

            <footer className="w-full p-2 md:p-4 border-t border-gray-50 bg-white z-20 pb-20 md:pb-4">
              {replyingTo && (
                <div className="flex items-center justify-between bg-gray-50 px-4 py-2 rounded-t-2xl border-b border-gray-100 mb-[-1px]">
                  <div className="flex items-center gap-2 overflow-hidden"><Reply size={14} className="text-gray-400" /><span className="text-xs text-gray-500 truncate italic">Replying to: {replyingTo.content}</span></div>
                  <button onClick={() => setReplyingTo(null)} className="p-1 hover:bg-gray-200 rounded-full"><Plus size={14} className="rotate-45" /></button>
                </div>
              )}
              <form onSubmit={handleSendMessage} className={cn("flex items-center gap-2 md:gap-3 bg-[#F0F2F5] p-1.5 md:p-2 rounded-[28px] focus-within:ring-2 focus-within:ring-[#0084FF] transition-all", replyingTo ? "rounded-t-none" : "")}>
                <Plus size={20} className="ml-2 text-gray-400" />
                <input type="text" value={messageInput} onChange={(e) => setMessageInput(e.target.value)} placeholder="Aa" className="flex-1 bg-transparent border-none focus:ring-0 text-gray-900 font-bold text-sm md:text-base px-2 py-2" />
                <button type="submit" disabled={!messageInput.trim()} className="p-2 md:p-2.5 bg-transparent text-[#0084FF] hover:bg-[#E7F3FF] rounded-full transition-all active:scale-95 disabled:opacity-50"><Send size={24} strokeWidth={2.5} /></button>
              </form>
            </footer>
          </>
        ) : (
          <div className="hidden md:flex flex-col items-center justify-center p-10 text-center">
            <div className="w-24 h-24 bg-orange-50 rounded-[40px] flex items-center justify-center text-orange-600 mb-6"><MessageCircle size={48} /></div>
            <h2 className="text-2xl font-black text-gray-900 tracking-tighter">Your Hub for Batch Discussions</h2>
            <p className="text-sm font-medium text-gray-500 mt-2 max-w-xs">Select a chat to start connecting with your fellow students.</p>
            <button onClick={() => setIsShowingAllUsers(true)} className="mt-8 px-8 py-4 bg-orange-600 text-white rounded-[24px] font-black text-xs uppercase tracking-widest hover:bg-orange-700 transition-all shadow-xl shadow-orange-100">Start New Message</button>
          </div>
        )}
      </div>
    </div>
  );
}
