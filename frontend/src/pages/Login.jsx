import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";
import { useLanguage } from "../i18n/LanguageContext";
import { clearDemoSession } from "../lib/demoStore";

function Login({ onLoginSuccess, onStartDemo }) {
  const { t } = useLanguage();
  const [formData, setFormData] = useState({ username: "", password: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errorMsg) setErrorMsg("");
  };

  const handleDemoClick = (role) => {
    const demoUser = onStartDemo(role);
    navigate(demoUser.role === "admin" ? "/dashboard" : "/camera");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg("");
    clearDemoSession();
    try {
      const response = await api.post("/login", formData);
      if (response.data.status === "success") {
        localStorage.setItem("token", response.data.access_token);
        const userData = {
          username: response.data.username,
          role: response.data.role,
        };
        localStorage.setItem("user", JSON.stringify(userData));
        onLoginSuccess(userData);
        navigate(response.data.role === "admin" ? "/dashboard" : "/camera");
      }
    } catch (error) {
      setErrorMsg(error.response?.data?.detail || t.login.defaultError);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="relative flex items-center justify-center px-4 sm:px-6 lg:px-8 py-14 bg-cover bg-center bg-no-repeat overflow-hidden"
      style={{
        backgroundImage: "url('/os-x-mountain-lion-3840x2160-24076.jpg')",
        width: "100vw",
        minHeight: "calc(100vh - 64px)",
        marginLeft: "calc(-50vw + 50%)",
        marginTop: "-2rem",
        marginBottom: "-2rem",
      }}
    >
      <div className="absolute inset-0 bg-slate-900/65 backdrop-blur-sm z-0"></div>

      <div className="w-full max-w-5xl bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2 relative z-10">
        {/* Left Visual */}
        <div className="hidden md:block relative">
          <img
            src="/Facial-recognition-technology1-2-1.jpg"
            alt="FaceMesh AI"
            className="w-full h-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/60 to-transparent"></div>
          <div className="absolute bottom-12 left-10 text-white pr-8">
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center mb-5 shadow-lg">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
              </svg>
            </div>
            <h3 className="text-3xl font-bold mb-2.5 drop-shadow-md">{t.login.sideTitle}</h3>
            <p className="text-slate-200 leading-relaxed text-sm">{t.login.sideDesc}</p>
          </div>
        </div>

        {/* Right Form */}
        <div className="p-8 md:p-12 bg-white flex flex-col justify-center relative">
          <div className="mb-6">
            <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 mb-1.5">
              {t.login.heading}
            </h2>
            <p className="text-slate-500 text-sm font-medium">{t.login.subheading}</p>
          </div>

          {/* 1-Click Recruiter Demo Card */}
          <div className="mb-6 p-4 rounded-2xl bg-blue-50/80 border border-blue-200">
            <p className="text-xs font-bold text-blue-800 uppercase tracking-wide mb-2.5">
              {t.login.quickDemoLabel}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleDemoClick("user")}
                className="py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors shadow-sm cursor-pointer"
              >
                {t.login.demoDriverBtn}
              </button>
              <button
                type="button"
                onClick={() => handleDemoClick("admin")}
                className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors shadow-sm cursor-pointer"
              >
                {t.login.demoAdminBtn}
              </button>
            </div>
          </div>

          <div className="relative flex py-1 items-center mb-5">
            <div className="flex-grow border-t border-slate-200"></div>
            <span className="flex-shrink mx-3 text-xs font-semibold text-slate-400 uppercase">
              {t.login.orAccount}
            </span>
            <div className="flex-grow border-t border-slate-200"></div>
          </div>

          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                {t.login.usernameLabel}
              </label>
              <input
                name="username"
                type="text"
                required
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                placeholder={t.login.usernamePlaceholder}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                {t.login.passwordLabel}
              </label>
              <input
                name="password"
                type="password"
                required
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                placeholder={t.login.passwordPlaceholder}
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 py-3 text-white font-bold text-base shadow-md transition-all disabled:opacity-70 cursor-pointer"
            >
              {isLoading ? t.login.submitting : t.login.submitBtn}
            </button>
          </form>

          <p className="text-slate-500 mt-6 text-center text-sm font-medium">
            {t.login.noAccount}{" "}
            <Link to="/register" className="text-blue-600 font-bold hover:underline">
              {t.login.registerLink}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
