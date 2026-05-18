import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Folder, Image as ImageIcon, Video, MoreVertical, Plus, ChevronRight, Upload, Loader2, Search } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../lib/utils";
import { toast } from "react-hot-toast";

interface ArchiveItem {
  id: string;
  name: string;
  type: "folder" | "image" | "video";
  url?: string;
  items?: ArchiveItem[];
  createdAt?: string;
}

export default function Archive() {
  const { user } = useAuth();
  const [items, setItems] = useState<ArchiveItem[]>([]);
  const [currentPath, setCurrentPath] = useState<ArchiveItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    fetchArchive();
  }, []);

  const fetchArchive = async () => {
    try {
      const res = await fetch("/api/archive", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      const data = await res.json();
      setItems(data);
    } catch (err) {
      toast.error("Failed to load archive");
    } finally {
      setIsLoading(false);
    }
  };

  const activeItems = currentPath.length > 0 
    ? currentPath[currentPath.length - 1].items || [] 
    : items;

  const navigateToFolder = (folder: ArchiveItem) => {
    setCurrentPath([...currentPath, folder]);
  };

  const navigateBack = (index: number) => {
    if (index === -1) {
      setCurrentPath([]);
    } else {
      setCurrentPath(currentPath.slice(0, index + 1));
    }
  };

  const handleCreateFolder = async () => {
    const name = prompt("Enter folder name:");
    if (!name) return;

    try {
      const res = await fetch("/api/archive/folder", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}` 
        },
        body: JSON.stringify({ 
          name, 
          parentId: currentPath.length > 0 ? currentPath[currentPath.length - 1].id : null 
        })
      });
      if (res.ok) {
        toast.success("Folder created");
        fetchArchive();
      }
    } catch (err) {
      toast.error("Failed to create folder");
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    if (currentPath.length > 0) {
      formData.append("folderId", currentPath[currentPath.length - 1].id);
    }

    try {
      const res = await fetch("/api/archive/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        body: formData
      });
      if (res.ok) {
        toast.success("File uploaded successfully");
        fetchArchive();
      } else {
        toast.error("Upload failed");
      }
    } catch (err) {
      toast.error("Error uploading file");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-10">
      <header className="mb-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div>
            <h1 className="text-4xl font-black text-gray-900 tracking-tighter mb-2">Memory Archive</h1>
            <p className="text-gray-500 font-medium tracking-tight">Our coaching, SSC, tours, and farewell memories.</p>
          </div>
          <div className="flex gap-2">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Search archive..." 
                className="pl-12 pr-4 py-4 bg-white border border-gray-100 rounded-[22px] focus:ring-2 focus:ring-orange-600 transition-all text-sm font-semibold w-full md:w-64 shadow-sm"
              />
            </div>
            {user?.role === "superadmin" && (
              <div className="flex gap-2">
                <button 
                  onClick={handleCreateFolder}
                  className="bg-white text-orange-600 p-4 rounded-[22px] border border-orange-100 shadow-sm hover:bg-orange-50 transition-all flex items-center justify-center"
                  title="New Folder"
                >
                  <Plus size={24} />
                </button>
                <label className="bg-orange-600 text-white p-4 rounded-[22px] shadow-lg shadow-orange-100 cursor-pointer hover:bg-orange-700 transition-all flex items-center justify-center">
                  {isUploading ? <Loader2 className="animate-spin" size={24} /> : <Upload size={24} />}
                  <input type="file" hidden onChange={handleUpload} />
                </label>
              </div>
            )}
          </div>
        </div>

        {/* Breadcrumbs */}
        <nav className="flex items-center gap-2 bg-white p-3 md:p-4 rounded-2xl md:rounded-[24px] border border-gray-100 shadow-sm overflow-x-auto whitespace-nowrap">
          <button 
            onClick={() => navigateBack(-1)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-sm font-bold transition-colors",
              currentPath.length === 0 ? "text-orange-600 bg-orange-50" : "text-gray-500 hover:bg-gray-50"
            )}
          >
            Archive
          </button>
          {currentPath.map((folder, i) => (
            <div key={folder.id} className="flex items-center gap-2">
              <ChevronRight size={16} className="text-gray-300" />
              <button 
                onClick={() => navigateBack(i)}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-sm font-bold transition-colors",
                  i === currentPath.length - 1 ? "text-orange-600 bg-orange-50" : "text-gray-500 hover:bg-gray-50"
                )}
              >
                {folder.name}
              </button>
            </div>
          ))}
        </nav>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-8">
        <AnimatePresence mode="popLayout">
          {activeItems.map((item) => (
            <motion.div
              layout
              key={item.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="group cursor-pointer"
              onClick={() => item.type === 'folder' ? navigateToFolder(item) : null}
            >
              <div className="relative aspect-square rounded-[32px] md:rounded-[40px] bg-white border border-gray-100 p-6 md:p-8 flex flex-col items-center justify-center transition-all group-hover:shadow-2xl group-hover:shadow-gray-200 group-hover:-translate-y-2 group-active:scale-95 shadow-sm">
                {item.type === 'folder' && <Folder size={48} className="text-orange-500 md:size-64" />}
                {item.type === 'image' && <img src={item.url} className="absolute inset-0 w-full h-full object-cover rounded-[32px] md:rounded-[40px]" />}
                {item.type === 'video' && (
                  <div className="absolute inset-0 bg-gray-900 rounded-[32px] md:rounded-[40px] flex items-center justify-center overflow-hidden">
                    <video src={item.url} className="w-full h-full object-cover opacity-50" />
                    <Video size={40} className="text-white relative z-10" />
                  </div>
                )}
                
                {item.type === 'folder' && (
                  <div className="mt-4 text-center">
                    <p className="font-bold text-gray-900 truncate max-w-[120px] text-sm md:text-base leading-tight">{item.name}</p>
                    <p className="text-[10px] md:text-xs font-bold text-gray-400 mt-1 uppercase tracking-wider">{item.items?.length || 0} items</p>
                  </div>
                )}

                <button className="absolute top-4 right-4 p-2 text-gray-400 opacity-0 group-hover:opacity-100 hover:bg-gray-100 rounded-xl transition-all">
                  <MoreVertical size={18} />
                </button>
              </div>
              {item.type !== 'folder' && (
                <div className="mt-3 px-2">
                  <p className="font-bold text-gray-900 text-sm truncate">{item.name}</p>
                  <p className="text-[10px] font-bold text-gray-400 uppercase mt-0.5 tracking-tight">{item.createdAt && new Date(item.createdAt).toLocaleDateString()}</p>
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {!isLoading && activeItems.length === 0 && (
          <div className="col-span-full py-20 flex flex-col items-center opacity-40">
            <Folder size={64} className="text-gray-200 mb-4" />
            <p className="font-bold text-gray-400">This folder is empty</p>
          </div>
        )}
      </div>

      {isLoading && (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-orange-600" size={32} />
        </div>
      )}
    </div>
  );
}
