import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Users, Shield, Trash2, CheckCircle, XCircle, Search, MoreVertical, Loader2 } from "lucide-react";
import { toast } from "react-hot-toast";
import { cn } from "../lib/utils";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: "pending" | "approved" | "blocked";
  studentId: string;
  createdAt: string;
}

export default function Admin() {
  const { user } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch("/api/admin/users", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      toast.error("Failed to load users");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateUser = async (userId: string, updates: Partial<AdminUser>) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}` 
        },
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        toast.success("User updated");
        fetchUsers();
      }
    } catch (err) {
      toast.error("Update failed");
    }
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(search.toLowerCase()) || 
    u.studentId.includes(search)
  );

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tighter">Super Admin Panel</h1>
          <p className="text-gray-500 font-medium tracking-tight mt-1">Manage batch members and platform security.</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white p-6 rounded-[32px] border border-gray-100 shadow-sm flex flex-col items-center">
            <h3 className="text-2xl font-black text-orange-600">{users.length}</h3>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Total Members</p>
          </div>
          <div className="bg-white p-6 rounded-[32px] border border-gray-100 shadow-sm flex flex-col items-center">
            <h3 className="text-2xl font-black text-blue-600">{users.filter(u => u.role === 'superadmin').length}</h3>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Admins</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[40px] border border-gray-100 shadow-sm overflow-hidden mb-10">
        <div className="p-6 border-b border-gray-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1">
            <Users className="text-gray-400" size={24} />
            <h2 className="font-bold text-gray-900 text-lg">Batch Members</h2>
          </div>
          <div className="relative max-w-xs w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search by name or ID..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-orange-600 transition-all text-sm font-semibold"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-8 py-4 text-left text-[11px] font-black text-gray-400 uppercase tracking-widest">Student Info</th>
                <th className="px-8 py-4 text-left text-[11px] font-black text-gray-400 uppercase tracking-widest">Roll/ID</th>
                <th className="px-8 py-4 text-left text-[11px] font-black text-gray-400 uppercase tracking-widest">Status</th>
                <th className="px-8 py-4 text-left text-[11px] font-black text-gray-400 uppercase tracking-widest">Role</th>
                <th className="px-8 py-4 text-right text-[11px] font-black text-gray-400 uppercase tracking-widest">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-20 text-center">
                    <Loader2 className="animate-spin text-orange-600 mx-auto" />
                  </td>
                </tr>
              ) : filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50/30 transition-colors">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-orange-50 text-orange-600 rounded-xl flex items-center justify-center font-bold">
                        {u.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-gray-900 leading-tight">{u.name}</p>
                        <p className="text-xs font-semibold text-gray-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className="font-mono font-bold text-gray-500">{u.studentId}</span>
                  </td>
                  <td className="px-8 py-6">
                    <div className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider",
                      u.status === 'approved' ? 'bg-green-50 text-green-600' : 
                      u.status === 'pending' ? 'bg-yellow-50 text-yellow-600' : 'bg-red-50 text-red-600'
                    )}>
                      {u.status === 'approved' ? <CheckCircle size={12} /> : 
                       u.status === 'pending' ? <Loader2 size={12} className="animate-spin" /> : <XCircle size={12} />}
                      {u.status}
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider",
                      u.role === 'superadmin' ? 'bg-blue-50 text-blue-600' : 'bg-gray-100 text-gray-500'
                    )}>
                      <Shield size={12} />
                      {u.role}
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {u.status === 'pending' && (
                        <button 
                          onClick={() => handleUpdateUser(u.id, { status: 'approved' })}
                          className="p-2.5 text-green-600 bg-green-50 hover:bg-green-100 rounded-xl transition-all"
                          title="Approve Member"
                        >
                          <CheckCircle size={20} />
                        </button>
                      )}
                      {u.status === 'approved' && (
                        <button 
                          onClick={() => handleUpdateUser(u.id, { status: 'blocked' })}
                          className="p-2.5 text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-all"
                          title="Block Member"
                        >
                          <XCircle size={20} />
                        </button>
                      )}
                      {u.status === 'blocked' && (
                        <button 
                          onClick={() => handleUpdateUser(u.id, { status: 'approved' })}
                          className="p-2.5 text-green-600 bg-green-50 hover:bg-green-100 rounded-xl transition-all"
                          title="Unblock Member"
                        >
                          <CheckCircle size={20} />
                        </button>
                      )}
                      <button 
                        onClick={() => handleUpdateUser(u.id, { role: u.role === 'superadmin' ? 'student' : 'superadmin' })}
                        className="p-2.5 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-xl transition-all"
                        title="Toggle Admin Privilege"
                      >
                        <Shield size={20} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
