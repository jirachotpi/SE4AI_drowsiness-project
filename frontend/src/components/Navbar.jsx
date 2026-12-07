import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext";
import { isDemoSessionActive } from "../lib/demoStore";

function Navbar({ user, onLogout, engineHealth, onStartDemo }) {
  const { lang, toggleLang, t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (user && user.role === "admin") {
    return null;
  }

  const inDemo = Boolean(user?.isDemo || isDemoSessionActive());
  const isChecking = engineHealth === "checking" && !inDemo;
  const statusText = inDemo
    ? t.status.demoActive
    : isChecking
    ? t.status.checking
    : engineHealth === "cloud"
    ? t.status.cloudOnline
    : t.status.edgeReady;

  const statusBg = isChecking
    ? "bg-amber-50 text-amber-700 border-amber-200"
    : "bg-emerald-50 text-emerald-700 border-emerald-200";

  const dotColor = isChecking
    ? "bg-amber-500 animate-pulse"
    : "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]";

  const navLinkClass = (path) =>
    `text-sm font-semibold transition-colors ${
      location.pathname === path
        ? "text-blue-600"
        : "text-slate-600 hover:text-slate-900"
    }`;

  const handleQuickDemo = () => {
    onStartDemo("user");
    setMobileOpen(false);
    navigate("/camera");
  };

  return (
    <nav className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Brand + Engine Status */}
          <div className="flex items-center gap-3">
            <Link
              to={user ? "/camera" : "/"}
              className="text-xl font-extrabold text-slate-900 tracking-tight"
            >
              Drowsiness<span className="text-blue-600">AI</span>
            </Link>

            <div
              className={`hidden sm:flex items-center gap-2 text-xs px-3 py-1 rounded-full font-semibold border transition-colors ${statusBg}`}
            >
              <span className={`w-2 h-2 rounded-full ${dotColor}`}></span>
              <span className="truncate max-w-[230px]">{statusText}</span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-5">
            {!user ? (
              <>
                <a
                  href="https://github.com/jirachotpi"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-slate-500 hover:text-blue-600 transition-colors"
                >
                  {t.nav.portfolio}
                </a>
                <button
                  onClick={toggleLang}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                  aria-label="Toggle language"
                >
                  {lang === "en" ? "TH ไทย" : "EN"}
                </button>
                <button
                  onClick={handleQuickDemo}
                  className="text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  {lang === "en" ? "Live Demo" : "ทดลอง Demo"}
                </button>
                <Link to="/login" className={navLinkClass("/login")}>
                  {t.nav.signIn}
                </Link>
                <Link
                  to="/register"
                  className="text-sm font-bold bg-slate-900 text-white px-4 py-2 rounded-xl hover:bg-slate-800 transition-colors shadow-sm"
                >
                  {t.nav.getStarted}
                </Link>
              </>
            ) : (
              <>
                <Link to="/camera" className={navLinkClass("/camera")}>
                  {t.nav.camera}
                </Link>
                <Link to="/dashboard" className={navLinkClass("/dashboard")}>
                  {t.nav.analytics}
                </Link>
                <Link to="/history" className={navLinkClass("/history")}>
                  {t.nav.history}
                </Link>
                <Link to="/profile" className={navLinkClass("/profile")}>
                  {t.nav.profile}
                </Link>

                <span className="h-4 w-px bg-slate-200" />

                <button
                  onClick={toggleLang}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                >
                  {lang === "en" ? "TH" : "EN"}
                </button>

                <span className="text-xs font-semibold text-slate-500">
                  {t.nav.greeting}{" "}
                  <strong className="text-slate-800">{user.username}</strong>
                </span>

                <button
                  onClick={onLogout}
                  className="text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 px-3.5 py-2 rounded-xl hover:bg-rose-100 transition-colors cursor-pointer"
                >
                  {t.nav.signOut}
                </button>
              </>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={toggleLang}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700"
            >
              {lang === "en" ? "TH" : "EN"}
            </button>
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d={mobileOpen ? "M6 18L18 6M6 6l12 12" : "M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"} />
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden py-3 border-t border-slate-100 flex flex-col gap-2">
            {!user ? (
              <>
                <button
                  onClick={handleQuickDemo}
                  className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold"
                >
                  {t.welcome.tryDriverDemo}
                </button>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 rounded-lg"
                >
                  {t.nav.signIn}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 rounded-lg"
                >
                  {t.nav.getStarted}
                </Link>
              </>
            ) : (
              <>
                <Link to="/camera" onClick={() => setMobileOpen(false)} className="px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 rounded-lg">
                  {t.nav.camera}
                </Link>
                <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 rounded-lg">
                  {t.nav.analytics}
                </Link>
                <Link to="/history" onClick={() => setMobileOpen(false)} className="px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 rounded-lg">
                  {t.nav.history}
                </Link>
                <Link to="/profile" onClick={() => setMobileOpen(false)} className="px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 rounded-lg">
                  {t.nav.profile}
                </Link>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    onLogout();
                  }}
                  className="px-3 py-2 text-left text-sm font-bold text-rose-600 hover:bg-rose-50 rounded-lg"
                >
                  {t.nav.signOut}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
