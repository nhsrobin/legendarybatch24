import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Home from "./pages/Home";
import Chat from "./pages/Chat";
import Archive from "./pages/Archive";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";
import Notifications from "./pages/Notifications";
import Navbar from "./components/common/Navbar";
import { Toaster } from "react-hot-toast";

const PrivateRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="h-screen w-screen flex items-center justify-center">Loading...</div>;
  return user ? <>{children}</> : <Navigate to="/login" />;
};

const AdminRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  return user?.role === "superadmin" ? <>{children}</> : <Navigate to="/" />;
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="h-[100dvh] bg-[#F8F9FA] text-[#1A1A1A] font-sans selection:bg-orange-100 flex flex-col md:flex-row overflow-hidden">
          <Toaster position="top-right" />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            <Route path="/" element={
              <PrivateRoute>
                <div className="flex flex-col md:flex-row h-full w-full overflow-hidden">
                  <Navbar />
                  <main className="flex-1 overflow-y-auto">
                    <Home />
                  </main>
                </div>
              </PrivateRoute>
            } />

            <Route path="/chat" element={
              <PrivateRoute>
                <div className="flex flex-col md:flex-row h-full w-full overflow-hidden">
                  <Navbar />
                  <main className="flex-1 h-full overflow-hidden">
                    <Chat />
                  </main>
                </div>
              </PrivateRoute>
            } />

            <Route path="/archive" element={
              <PrivateRoute>
                <div className="flex flex-col md:flex-row h-full w-full overflow-hidden">
                  <Navbar />
                  <main className="flex-1 overflow-y-auto">
                    <Archive />
                  </main>
                </div>
              </PrivateRoute>
            } />

            <Route path="/notifications" element={
              <PrivateRoute>
                <div className="flex flex-col md:flex-row h-full w-full overflow-hidden">
                  <Navbar />
                  <main className="flex-1 overflow-y-auto">
                    <Notifications />
                  </main>
                </div>
              </PrivateRoute>
            } />

            <Route path="/profile" element={
              <PrivateRoute>
                <div className="flex flex-col md:flex-row h-full w-full overflow-hidden">
                  <Navbar />
                  <main className="flex-1 overflow-y-auto">
                    <Profile />
                  </main>
                </div>
              </PrivateRoute>
            } />

            <Route path="/admin" element={
              <AdminRoute>
                <div className="flex flex-col md:flex-row h-full w-full overflow-hidden">
                  <Navbar />
                  <main className="flex-1 overflow-y-auto">
                    <Admin />
                  </main>
                </div>
              </AdminRoute>
            } />

          </Routes>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
