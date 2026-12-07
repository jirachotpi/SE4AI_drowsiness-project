import { useState, useEffect, useCallback } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import api, { API_URL } from "./api";
import { useLanguage } from "./i18n/LanguageContext";
import { activateDemoSession, clearDemoSession, isDemoSessionActive } from "./lib/demoStore";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Welcome from "./pages/Welcome";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminDashboard from "./pages/AdminDashboard";
import WebcamCapture from "./pages/WebcamCapture";
import UserManagement from "./pages/UserManagement";
import SystemConfig from "./pages/SystemConfig";
import Profile from "./pages/Profile";
import History from "./pages/History";
import Dashboard from "./pages/Dashboard";
import AdminAnalytics from "./pages/AdminAnalytics";

function DemoModeBanner({ user, onSwitchDemoRole, onExitDemo }) {
  const { t } = useLanguage();
  const navigate = useNavigate();

  if (!user || (!user.isDemo && !isDemoSessionActive())) return null;
  const isAdmin = user.role === "admin";

  const handleSwitch = () => {
    const nextRole = isAdmin ? "user" : "admin";
    onSwitchDemoRole(nextRole);
    navigate(nextRole === "admin" ? "/dashboard" : "/camera");
  };

  const handleExitToRealLogin = () => {
    onExitDemo();
    navigate("/login");
  };

  return (
    <div className="bg-slate-900 text-slate-200 border-b border-slate-800 px-4 py-2 text-xs z-50">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-extrabold tracking-wider text-[10px]">
            {t.demoBanner.badge}
          </span>
          <span className="text-slate-300 font-medium">
            {isAdmin ? t.demoBanner.adminText : t.demoBanner.driverText}
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleSwitch}
            className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-blue-300 font-semibold border border-slate-700 transition-colors cursor-pointer"
          >
            {isAdmin ? t.demoBanner.switchToDriver : t.demoBanner.switchToAdmin}
          </button>
          <button
            onClick={handleExitToRealLogin}
            className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-bold transition-colors cursor-pointer"
          >
            {t.demoBanner.exitToLogin}
          </button>
          <a
            href="https://github.com/jirachotpi"
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline text-slate-300 hover:text-white font-semibold underline-offset-2 hover:underline ml-1"
          >
            {t.demoBanner.allProjects}
          </a>
        </div>
      </div>
    </div>
  );
}

function App() {
  const { t } = useLanguage();

  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [engineHealth, setEngineHealth] = useState("checking"); // 'checking' | 'cloud' | 'edge'
  const [isVerifying, setIsVerifying] = useState(true);

  const handleStartDemo = useCallback((role = "user") => {
    const demoUser = activateDemoSession(role);
    setUser(demoUser);
    return demoUser;
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const demoParam = params.get("demo");
    if (demoParam === "driver" || demoParam === "admin") {
      const u = activateDemoSession(demoParam === "admin" ? "admin" : "user");
      setUser(u);
      setIsVerifying(false);
      return;
    }

    const verifyToken = async () => {
      const token = localStorage.getItem("token");
      if (token) {
        if (isDemoSessionActive()) {
          try {
            const res = await api.get("/users/me");
            const demoU = {
              username: res.data.username,
              role: res.data.role,
              isDemo: true,
            };
            setUser(demoU);
          } catch {
            setUser(null);
          }
          setIsVerifying(false);
          return;
        }

        try {
          const res = await api.get("/users/me");
          const verifiedUser = { username: res.data.username, role: res.data.role };
          setUser(verifiedUser);
          localStorage.setItem("user", JSON.stringify(verifiedUser));
        } catch {
          setUser(null);
          localStorage.removeItem("token");
          localStorage.removeItem("user");
        }
      } else if (import.meta.env.VITE_DEMO_MODE === "true") {
        // Optional auto-ready demo state
        setUser(null);
      } else {
        setUser(null);
      }
      setIsVerifying(false);
    };

    verifyToken();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const fallbackTimer = setTimeout(() => {
      if (!cancelled) setEngineHealth((prev) => (prev === "checking" ? "edge" : prev));
    }, 3500);

    // Keep background wake-up request open up to 45s so Render Free Tier cold start completes cleanly
    const hardTimeout = setTimeout(() => controller.abort(), 45000);

    fetch(`${API_URL}/health`, { signal: controller.signal })
      .then((res) => {
        if (!cancelled && res.ok) setEngineHealth("cloud");
        else if (!cancelled) setEngineHealth("edge");
      })
      .catch(() => {
        if (!cancelled) setEngineHealth("edge");
      })
      .finally(() => {
        clearTimeout(fallbackTimer);
        clearTimeout(hardTimeout);
      });

    return () => {
      cancelled = true;
      clearTimeout(fallbackTimer);
      clearTimeout(hardTimeout);
      controller.abort();
    };
  }, []);

  const handleExitDemo = useCallback(() => {
    setUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    clearDemoSession();
  }, []);
  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    clearDemoSession();
    window.location.href = "/login";
  };

  if (isVerifying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-11 w-11 border-b-2 border-blue-600"></div>
          <p className="text-slate-500 font-medium text-sm">{t.status.verifying}</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="flex flex-col min-h-screen bg-slate-50 font-sans text-slate-900">
        <DemoModeBanner
          user={user}
          onSwitchDemoRole={handleStartDemo}
          onExitDemo={handleExitDemo}
        />

        <Navbar
          user={user}
          onLogout={handleLogout}
          engineHealth={engineHealth}
          onStartDemo={handleStartDemo}
        />

        <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
          <Routes>
            <Route
              path="/"
              element={<Welcome user={user} onStartDemo={handleStartDemo} />}
            />

            <Route
              path="/login"
              element={
                user && !user.isDemo ? (
                  <Navigate to={user.role === "admin" ? "/dashboard" : "/camera"} />
                ) : (
                  <Login onLoginSuccess={setUser} onStartDemo={handleStartDemo} />
                )
              }
            />

            <Route
              path="/register"
              element={
                user && !user.isDemo ? (
                  <Navigate to={user.role === "admin" ? "/dashboard" : "/camera"} />
                ) : (
                  <Register />
                )
              }
            />

            <Route
              path="/dashboard"
              element={
                !user ? (
                  <Navigate to="/login" />
                ) : user.role === "admin" ? (
                  <AdminDashboard
                    user={user}
                    onLogout={handleLogout}
                    onSwitchDemoRole={handleStartDemo}
                  />
                ) : (
                  <Dashboard user={user} />
                )
              }
            />

            <Route
              path="/camera"
              element={
                !user ? (
                  <Navigate to="/login" />
                ) : (
                  <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200/80 text-center w-full max-w-6xl mx-auto">
                    <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight mb-1.5">
                      {t.cameraPage.heading}
                    </h2>
                    <p className="text-slate-500 text-sm mb-6">
                      {t.cameraPage.operator}{" "}
                      <span className="font-bold text-slate-800">{user.username}</span>
                    </p>
                    <WebcamCapture user={user} />
                  </div>
                )
              }
            />

            <Route
              path="/history"
              element={!user ? <Navigate to="/login" /> : <History user={user} />}
            />

            <Route
              path="/profile"
              element={!user ? <Navigate to="/login" /> : <Profile user={user} />}
            />

            <Route
              path="/admin/users"
              element={
                !user ? (
                  <Navigate to="/login" />
                ) : user.role === "admin" ? (
                  <UserManagement
                    user={user}
                    onLogout={handleLogout}
                    onSwitchDemoRole={handleStartDemo}
                  />
                ) : (
                  <Navigate to="/dashboard" />
                )
              }
            />

            <Route
              path="/admin/config"
              element={
                !user ? (
                  <Navigate to="/login" />
                ) : user.role === "admin" ? (
                  <SystemConfig
                    user={user}
                    onLogout={handleLogout}
                    onSwitchDemoRole={handleStartDemo}
                  />
                ) : (
                  <Navigate to="/dashboard" />
                )
              }
            />

            <Route
              path="/admin/analytics"
              element={
                !user ? (
                  <Navigate to="/login" />
                ) : user.role === "admin" ? (
                  <AdminAnalytics
                    user={user}
                    onLogout={handleLogout}
                    onSwitchDemoRole={handleStartDemo}
                  />
                ) : (
                  <Navigate to="/dashboard" />
                )
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <Footer hidden={Boolean(user && user.role === "admin")} />
      </div>
    </Router>
  );
}

export default App;
