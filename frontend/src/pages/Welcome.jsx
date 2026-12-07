import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext";

function Welcome({ user, onStartDemo }) {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const handleLaunchDemo = (role) => {
    onStartDemo(role);
    navigate(role === "admin" ? "/dashboard" : "/camera");
  };

  return (
    <div
      className="relative flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 py-16 md:py-20 bg-cover bg-center bg-no-repeat overflow-hidden"
      style={{
        backgroundImage: "url('/windows-11-stock-official-light-3840x2160-5664.jpg')",
        width: "100vw",
        minHeight: "calc(100vh - 64px)",
        marginLeft: "calc(-50vw + 50%)",
        marginTop: "-2rem",
        marginBottom: "-2rem",
      }}
    >
      <div className="absolute inset-0 bg-slate-950/70 z-0"></div>

      <div className="relative z-10 w-full flex flex-col items-center">
        {/* Hero */}
        <div className="text-center max-w-3xl mx-auto mb-12 mt-4">
          <div className="inline-flex items-center px-4 py-1.5 rounded-full border border-blue-400/30 bg-slate-900/70 backdrop-blur-sm text-blue-200 text-xs sm:text-sm font-semibold mb-6 shadow-sm">
            <span className="flex w-2 h-2 rounded-full bg-blue-400 mr-2.5 animate-pulse"></span>
            {t.welcome.badge}
          </div>

          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-tight mb-6 drop-shadow-lg">
            {t.welcome.titleLine1} <br className="hidden md:block" />
            <span className="text-blue-400">{t.welcome.titleAccent}</span>
          </h1>

          <p className="text-base md:text-lg text-slate-200 leading-relaxed max-w-2xl mx-auto">
            {t.welcome.subtitle}
          </p>
        </div>

        {/* Primary Interactive Demo CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 w-full max-w-xl mb-5">
          <button
            onClick={() => handleLaunchDemo("user")}
            className="w-full sm:w-auto px-7 py-3.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-base transition-all shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
              <path fillRule="evenodd" d="M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653Z" clipRule="evenodd" />
            </svg>
            {t.welcome.tryDriverDemo}
          </button>

          <button
            onClick={() => handleLaunchDemo("admin")}
            className="w-full sm:w-auto px-7 py-3.5 bg-slate-900/85 hover:bg-slate-800 text-white border border-slate-500/70 rounded-xl font-bold text-base transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 text-blue-400">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
            </svg>
            {t.welcome.tryAdminDemo}
          </button>
        </div>

        {/* Secondary Account Links */}
        {!user && (
          <div className="flex items-center gap-4 text-sm text-slate-300 mb-14">
            <Link to="/login" className="hover:text-white font-semibold underline-offset-4 hover:underline">
              {t.welcome.signInBtn}
            </Link>
            <span className="text-slate-500">•</span>
            <Link to="/register" className="hover:text-white font-semibold underline-offset-4 hover:underline">
              {t.welcome.registerBtn}
            </Link>
          </div>
        )}

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl w-full">
          <div className="bg-slate-900/75 backdrop-blur-md p-7 rounded-2xl border border-slate-700/80 shadow-xl hover:-translate-y-1 transition-all duration-300">
            <div className="w-11 h-11 bg-blue-500/20 text-blue-400 rounded-xl flex items-center justify-center mb-5">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-white mb-2.5">{t.welcome.feat1Title}</h3>
            <p className="text-slate-300 leading-relaxed text-sm">{t.welcome.feat1Desc}</p>
          </div>

          <div className="bg-slate-900/75 backdrop-blur-md p-7 rounded-2xl border border-slate-700/80 shadow-xl hover:-translate-y-1 transition-all duration-300">
            <div className="w-11 h-11 bg-rose-500/20 text-rose-400 rounded-xl flex items-center justify-center mb-5">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-white mb-2.5">{t.welcome.feat2Title}</h3>
            <p className="text-slate-300 leading-relaxed text-sm">{t.welcome.feat2Desc}</p>
          </div>

          <div className="bg-slate-900/75 backdrop-blur-md p-7 rounded-2xl border border-slate-700/80 shadow-xl hover:-translate-y-1 transition-all duration-300">
            <div className="w-11 h-11 bg-emerald-500/20 text-emerald-400 rounded-xl flex items-center justify-center mb-5">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-white mb-2.5">{t.welcome.feat3Title}</h3>
            <p className="text-slate-300 leading-relaxed text-sm">{t.welcome.feat3Desc}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Welcome;
