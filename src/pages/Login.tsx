import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-hot-toast";
import { LogIn, Mail, Lock, Loader2 } from "lucide-react";
import { motion } from "motion/react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.ok) {
        login(data.token, data.user);
        toast.success("Welcome back!");
        navigate("/");
      } else {
        toast.error(data.error || "Login failed");
      }
    } catch (err) {
      toast.error("Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8F9FA]">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-[32px] p-8 md:p-10 shadow-xl shadow-gray-200/50"
      >
        <div className="flex flex-col items-center mb-10">
          <div className="w-16 h-16 bg-orange-600 rounded-3xl flex items-center justify-center text-white font-bold text-3xl shadow-xl shadow-orange-200 mb-6">
            L
          </div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight text-center">Welcome Back</h1>
          <p className="text-gray-500 mt-2 text-center text-sm md:text-base">Login to access the private batch portal.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-orange-50/50 p-4 rounded-2xl border border-orange-100 mb-2">
            <p className="text-[10px] font-black text-orange-600 uppercase tracking-widest mb-2">Review Credentials</p>
            <div className="grid grid-cols-2 gap-4 text-[11px] font-bold text-gray-600">
              <div>
                <p className="text-gray-400 uppercase text-[9px]">Admin</p>
                <p>legendarybatch24@gmail.com</p>
                <p>admin123</p>
              </div>
              <div>
                <p className="text-gray-400 uppercase text-[9px]">Student</p>
                <p>student@l24.com</p>
                <p>student123</p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700 ml-1">Email Address</label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-orange-600 transition-colors">
                <Mail size={20} />
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-orange-600 transition-all font-medium text-gray-900"
                placeholder="yours@email.com"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700 ml-1">Password</label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-orange-600 transition-colors">
                <Lock size={20} />
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-orange-600 transition-all font-medium text-gray-900"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-14 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-bold text-lg shadow-lg shadow-orange-200 transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {isLoading ? <Loader2 className="animate-spin" /> : <LogIn size={22} />}
            {isLoading ? "Logging in..." : "Login Now"}
          </button>
        </form>

        <p className="text-center mt-8 text-sm md:text-base text-gray-600">
          New student?{" "}
          <Link to="/register" className="text-orange-600 font-bold hover:underline">
            Join the batch
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
