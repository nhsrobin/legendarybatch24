import { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-hot-toast";
import { Image, Video, Send, Loader2, Heart, MessageCircle, MoreVertical, Share2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "../lib/utils";
import { io, Socket } from "socket.io-client";

interface Post {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  content: string;
  media: { url: string; type: "image" | "video" }[];
  likes: string[];
  comments: any[];
  createdAt: string;
}

interface User {
  id: string;
  name: string;
  avatar: string;
}

export default function Home() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [content, setContent] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [isPosting, setIsPosting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [mentionSearch, setMentionSearch] = useState("");
  const [showMentions, setShowMentions] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    fetchPosts();
    fetchUsers();
    
    socketRef.current = io();
    socketRef.current.on("new_post", (newPost: Post) => {
      setPosts(prev => [newPost, ...prev]);
    });
    socketRef.current.on("post_updated", (updatedPost: Post) => {
      setPosts(prev => prev.map(p => p.id === updatedPost.id ? updatedPost : p));
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch("/api/users", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      const data = await res.json();
      setAllUsers(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPosts = async () => {
    try {
      const res = await fetch("/api/posts", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      const data = await res.json();
      setPosts(data);
    } catch (err) {
      toast.error("Failed to load posts");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && files.length === 0) return;

    setIsPosting(true);
    const formData = new FormData();
    formData.append("content", content);
    files.forEach(file => formData.append("media", file));

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { 
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: formData
      });
      if (res.ok) {
        setContent("");
        setFiles([]);
        toast.success("Posted successfully!");
      } else {
        toast.error("Failed to post");
      }
    } catch (err) {
      toast.error("Error creating post");
    } finally {
      setIsPosting(false);
    }
  };

  const [showComments, setShowComments] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState("");
  const [isCommenting, setIsCommenting] = useState(false);

  const handleLike = async (postId: string) => {
    try {
      await fetch(`/api/posts/${postId}/like`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
    } catch (err) {
      toast.error("Action failed");
    }
  };

  const handleComment = async (postId: string) => {
    if (!commentInput.trim()) return;
    setIsCommenting(true);
    try {
      const res = await fetch(`/api/posts/${postId}/comment`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}` 
        },
        body: JSON.stringify({ content: commentInput })
      });
      if (res.ok) {
        setCommentInput("");
        toast.success("Comment added");
      }
    } catch (err) {
      toast.error("Failed to add comment");
    } finally {
      setIsCommenting(false);
    }
  };

  const renderContent = (text: string) => {
    const parts = text.split(/(@\w+)/g);
    return parts.map((part, i) => {
      if (part.startsWith("@")) {
        return <span key={i} className="text-orange-600 font-bold hover:underline cursor-pointer">{part}</span>;
      }
      return part;
    });
  };

  const handleContentChange = (val: string) => {
    setContent(val);
    const lastWord = val.split(" ").pop();
    if (lastWord?.startsWith("@")) {
      setMentionSearch(lastWord.slice(1));
      setShowMentions(true);
    } else {
      setShowMentions(false);
    }
  };

  const insertMention = (name: string) => {
    const words = content.split(" ");
    words.pop();
    setContent(words.join(" ") + (words.length > 0 ? " " : "") + "@" + name.replace(/\s+/g, "") + " ");
    setShowMentions(false);
  };

  return (
    <div className="max-w-2xl mx-auto py-6 px-4 md:py-10">
      {/* Create Post */}
      <div className="bg-white rounded-[32px] p-6 shadow-sm border border-gray-100 mb-8">
        <div className="flex gap-4">
          <img src={user?.avatar} alt={user?.name} className="w-10 h-10 md:w-12 md:h-12 rounded-2xl object-cover ring-2 ring-orange-50 shrink-0" />
          <div className="flex-1 relative">
            <textarea
              placeholder={`What's on your mind, ${user?.name?.split(' ')[0]}?`}
              value={content}
              onChange={(e) => handleContentChange(e.target.value)}
              className="w-full bg-gray-50 border-none rounded-2xl p-4 min-h-[100px] focus:ring-2 focus:ring-orange-600 transition-all font-medium text-gray-900 resize-none text-sm md:text-base px-5 py-4"
            />
            <AnimatePresence>
              {showMentions && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="absolute left-0 right-0 bottom-full mb-2 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-20"
                >
                  <div className="p-2 max-h-48 overflow-y-auto">
                    {allUsers.filter(u => u.name.toLowerCase().includes(mentionSearch.toLowerCase())).map(u => (
                      <button 
                        key={u.id}
                        onClick={() => insertMention(u.name)}
                        className="w-full flex items-center gap-3 p-2 hover:bg-orange-50 rounded-xl transition-all"
                      >
                        <img src={u.avatar} className="w-8 h-8 rounded-lg object-cover" />
                        <span className="font-bold text-sm text-gray-900">{u.name}</span>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        
        {files.length > 0 && (
          <div className="flex gap-2 mt-4 px-2 md:px-16 overflow-x-auto pb-2 scrollbar-hide pt-2">
            {files.map((file, i) => (
              <div key={i} className="relative group flex-shrink-0">
                <img 
                  src={URL.createObjectURL(file)} 
                  className="w-20 h-20 rounded-xl object-cover ring-2 ring-white shadow-sm" 
                  alt="preview" 
                />
                <button 
                  onClick={() => setFiles(prev => prev.filter((_, idx) => idx !== i))}
                  className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Loader2 size={12} /> {/* Placeholder for remove icon */}
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-between mt-4 gap-4 sm:pl-16">
          <div className="flex gap-1 md:gap-2 w-full sm:w-auto">
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 sm:flex-none px-3 md:px-4 py-2 hover:bg-orange-50 text-gray-600 hover:text-orange-600 rounded-xl transition-all flex items-center justify-center gap-2 text-xs md:text-sm font-bold bg-gray-50/50"
            >
              <Image size={18} className="text-blue-500" />
              <span>Image</span>
            </button>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 sm:flex-none px-3 md:px-4 py-2 hover:bg-orange-50 text-gray-600 hover:text-orange-600 rounded-xl transition-all flex items-center justify-center gap-2 text-xs md:text-sm font-bold bg-gray-50/50"
            >
              <Video size={18} className="text-red-500" />
              <span>Video</span>
            </button>
          </div>
          <input 
            type="file" 
            multiple 
            hidden 
            ref={fileInputRef} 
            onChange={(e) => setFiles(Array.from(e.target.files || []))}
            accept="image/*,video/*"
          />
          <button
            onClick={handleCreatePost}
            disabled={isPosting || (!content.trim() && files.length === 0)}
            className="w-full sm:w-auto bg-orange-600 text-white px-8 py-3 rounded-2xl font-bold hover:bg-orange-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-orange-100 flex items-center justify-center gap-2 text-sm"
          >
            {isPosting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
            Post
          </button>
        </div>
      </div>

      {/* Feed */}
      <div className="space-y-6 pb-20">
        <AnimatePresence>
          {posts.map((post) => (
            <motion.div
              layout
              key={post.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-[32px] p-6 shadow-sm border border-gray-100 overflow-hidden"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex gap-4">
                  <img src={post.userAvatar} className="w-12 h-12 rounded-2xl object-cover ring-2 ring-orange-50" />
                  <div>
                    <h3 className="font-bold text-gray-900">{post.userName}</h3>
                    <p className="text-xs font-semibold text-gray-400">
                      {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                </div>
                <button className="p-2 text-gray-400 hover:bg-gray-50 rounded-xl transition-all">
                  <MoreVertical size={20} />
                </button>
              </div>

              <div className="mb-4">
                <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">{renderContent(post.content)}</p>
              </div>

              {post.media.length > 0 && (
                <div className={cn(
                  "grid gap-2 mb-6 rounded-3xl overflow-hidden",
                  post.media.length === 1 ? "grid-cols-1" : "grid-cols-2"
                )}>
                  {post.media.map((m, i) => (
                    m.type === 'image' ? (
                      <img key={i} src={m.url} className="w-full h-auto object-cover max-h-[400px]" alt="post-media" />
                    ) : (
                      <video key={i} src={m.url} controls className="w-full h-auto object-cover max-h-[400px]" />
                    )
                  ))}
                </div>
              )}

              <div className="flex items-center gap-6 pt-4 border-t border-gray-50">
                <button 
                  onClick={() => handleLike(post.id)}
                  className={cn(
                    "flex items-center gap-2 transition-all p-2 rounded-xl group",
                    post.likes.includes(user?.id || '') ? "text-pink-600 bg-pink-50" : "text-gray-500 hover:bg-gray-50"
                  )}
                >
                  <Heart size={20} className={cn("transition-transform group-active:scale-150", post.likes.includes(user?.id || '') && "fill-current")} />
                  <span className="text-sm font-bold">{post.likes.length}</span>
                </button>
                <button 
                  onClick={() => setShowComments(showComments === post.id ? null : post.id)}
                  className={cn(
                    "flex items-center gap-2 transition-all p-2 rounded-xl",
                    showComments === post.id ? "text-orange-600 bg-orange-50" : "text-gray-500 hover:bg-gray-50 mb-0"
                  )}
                >
                  <MessageCircle size={20} />
                  <span className="text-sm font-bold">{post.comments.length}</span>
                </button>
                <div className="flex items-center gap-2 text-gray-500 p-2 rounded-xl hover:bg-gray-50 transition-all cursor-pointer ml-auto">
                  <Share2 size={20} />
                </div>
              </div>

              {/* Comments Section */}
              <AnimatePresence>
                {showComments === post.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="mt-4 pt-4 border-t border-gray-50 overflow-hidden"
                  >
                    <div className="space-y-4 mb-4 max-h-60 overflow-y-auto scrollbar-hide">
                      {post.comments.length === 0 ? (
                        <p className="text-center text-gray-400 py-4 text-sm font-medium">No comments yet. Be the first to comment!</p>
                      ) : (
                        post.comments.map((comment) => (
                          <div key={comment.id} className="flex gap-3 items-start">
                            <img src={comment.userAvatar} className="w-8 h-8 rounded-xl object-cover" />
                            <div className="bg-gray-50 p-3 rounded-2xl flex-1">
                              <div className="flex justify-between items-center mb-1">
                                <h4 className="font-bold text-xs text-gray-900">{comment.userName}</h4>
                                <span className="text-[10px] font-bold text-gray-400">
                                  {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                                </span>
                              </div>
                              <p className="text-sm text-gray-700 leading-snug">{renderContent(comment.content)}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <form 
                      onSubmit={(e) => { e.preventDefault(); handleComment(post.id); }}
                      className="flex gap-2"
                    >
                      <input 
                        type="text" 
                        value={commentInput}
                        onChange={(e) => setCommentInput(e.target.value)}
                        placeholder="Write a comment..."
                        className="flex-1 bg-gray-50 border-none rounded-xl px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-orange-600 transition-all"
                      />
                      <button 
                        type="submit"
                        disabled={!commentInput.trim() || isCommenting}
                        className="p-2.5 bg-orange-600 text-white rounded-xl shadow-lg shadow-orange-100 disabled:opacity-50"
                      >
                        {isCommenting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                      </button>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </AnimatePresence>
        
        {isLoading && (
          <div className="flex flex-col items-center py-10">
            <Loader2 className="animate-spin text-orange-600 mb-2" size={32} />
            <p className="text-gray-500 font-medium">Fetching batch updates...</p>
          </div>
        )}
      </div>
    </div>
  );
}
