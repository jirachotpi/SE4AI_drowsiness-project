import React, { useEffect, useState } from "react";
import api from "../api";
import { motion } from "framer-motion";
import AdminSidebar from "../components/AdminSidebar";
import { useLanguage } from "../i18n/LanguageContext";

function SystemConfig({ user, onLogout, onSwitchDemoRole }) {
  const { t } = useLanguage();

  const [config, setConfig] = useState({
    ear_threshold: 0.21,
    drowsy_time: 1.5,
    sleep_time: 3.0,
    staring_time: 8.0,
  });

  const [isFetching, setIsFetching] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await api.get("/admin/config");
        setConfig({
          ear_threshold: res.data.ear_threshold ?? 0.21,
          drowsy_time: res.data.drowsy_time ?? 1.5,
          sleep_time: res.data.sleep_time ?? 3.0,
          staring_time: res.data.staring_time ?? 8.0,
        });
      } catch {
        setMessage({ text: t.adminConfig.loadErr, type: "error" });
      } finally {
        setIsFetching(false);
      }
    };
    fetchConfig();
  }, [t.adminConfig.loadErr]);

  const handleChange = (e) => {
    if (message.text) setMessage({ text: "", type: "" });
    setConfig({ ...config, [e.target.name]: parseFloat(e.target.value) });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage({ text: "", type: "" });

    try {
      await api.put("/admin/config", config);
      setMessage({ text: t.adminConfig.savedMsg, type: "success" });
      setTimeout(() => setMessage({ text: "", type: "" }), 3000);
    } catch {
      setMessage({ text: t.adminConfig.saveErr, type: "error" });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="min-h-[100vh] bg-slate-50 text-slate-800 font-sans flex flex-col md:flex-row overflow-hidden relative"
      style={{
        width: "100vw",
        marginLeft: "calc(-50vw + 50%)",
        marginTop: "-2rem",
        marginBottom: "-2rem",
      }}
    >
      <AdminSidebar
        user={user}
        onLogout={onLogout}
        onSwitchDemoRole={onSwitchDemoRole}
      />

      <main className="flex-1 flex flex-col h-full overflow-hidden bg-slate-50">
        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-6 sm:px-8 shrink-0 shadow-sm z-10">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800">
            {t.adminConfig.heading}
          </h2>
        </header>

        <div className="flex-1 overflow-y-auto p-6 sm:p-8">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="max-w-4xl mx-auto"
          >
            {message.text && (
              <div
                className={`mb-6 p-4 rounded-xl border font-semibold text-sm ${
                  message.type === "success"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : "bg-rose-50 border-rose-200 text-rose-700"
                }`}
              >
                {message.text}
              </div>
            )}

            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-8">
              <div className="mb-8 border-b border-slate-100 pb-5">
                <h3 className="text-lg font-bold text-slate-800 mb-1.5">
                  {t.adminConfig.sectionTitle}
                </h3>
                <p className="text-sm text-slate-500">{t.adminConfig.sectionDesc}</p>
              </div>

              {isFetching ? (
                <div className="flex flex-col items-center justify-center py-12 text-slate-500">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-slate-200 border-t-blue-600 mb-4"></div>
                  <p className="text-sm">{t.adminConfig.loadingConfig}</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* 1. EAR Threshold */}
                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200/60">
                    <div className="flex justify-between items-start gap-4 mb-4">
                      <div>
                        <label className="text-base font-bold text-slate-800 block mb-1">
                          {t.adminConfig.earLabel}
                        </label>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          {t.adminConfig.earDesc}
                        </p>
                      </div>
                      <div className="bg-white px-4 py-2 rounded-lg border border-slate-200 font-mono font-bold text-blue-600 text-lg shadow-sm w-24 text-center shrink-0">
                        {config.ear_threshold.toFixed(2)}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-bold text-slate-400">0.10</span>
                      <input
                        type="range"
                        name="ear_threshold"
                        min="0.10"
                        max="0.35"
                        step="0.01"
                        value={config.ear_threshold}
                        onChange={handleChange}
                        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                      />
                      <span className="text-xs font-bold text-slate-400">0.35</span>
                    </div>
                  </div>

                  {/* 2. Microsleep Time */}
                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200/60">
                    <div className="flex justify-between items-start gap-4 mb-4">
                      <div>
                        <label className="text-base font-bold text-slate-800 block mb-1">
                          {t.adminConfig.drowsyLabel}
                        </label>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          {t.adminConfig.drowsyDesc}
                        </p>
                      </div>
                      <div className="bg-white px-4 py-2 rounded-lg border border-slate-200 font-mono font-bold text-amber-600 text-lg shadow-sm w-24 text-center shrink-0">
                        {config.drowsy_time.toFixed(1)}s
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-bold text-slate-400">0.5s</span>
                      <input
                        type="range"
                        name="drowsy_time"
                        min="0.5"
                        max="5.0"
                        step="0.1"
                        value={config.drowsy_time}
                        onChange={handleChange}
                        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-amber-500"
                      />
                      <span className="text-xs font-bold text-slate-400">5.0s</span>
                    </div>
                  </div>

                  {/* 3. Deep Sleep Time */}
                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200/60">
                    <div className="flex justify-between items-start gap-4 mb-4">
                      <div>
                        <label className="text-base font-bold text-slate-800 block mb-1">
                          {t.adminConfig.sleepLabel}
                        </label>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          {t.adminConfig.sleepDesc}
                        </p>
                      </div>
                      <div className="bg-white px-4 py-2 rounded-lg border border-slate-200 font-mono font-bold text-rose-600 text-lg shadow-sm w-24 text-center shrink-0">
                        {config.sleep_time.toFixed(1)}s
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-bold text-slate-400">1.0s</span>
                      <input
                        type="range"
                        name="sleep_time"
                        min="1.0"
                        max="10.0"
                        step="0.1"
                        value={config.sleep_time}
                        onChange={handleChange}
                        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-rose-600"
                      />
                      <span className="text-xs font-bold text-slate-400">10.0s</span>
                    </div>
                  </div>

                  {/* 4. Staring Time */}
                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200/60">
                    <div className="flex justify-between items-start gap-4 mb-4">
                      <div>
                        <label className="text-base font-bold text-slate-800 block mb-1">
                          {t.adminConfig.staringLabel}
                        </label>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          {t.adminConfig.staringDesc}
                        </p>
                      </div>
                      <div className="bg-white px-4 py-2 rounded-lg border border-slate-200 font-mono font-bold text-purple-600 text-lg shadow-sm w-24 text-center shrink-0">
                        {config.staring_time.toFixed(1)}s
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-bold text-slate-400">3.0s</span>
                      <input
                        type="range"
                        name="staring_time"
                        min="3.0"
                        max="15.0"
                        step="0.5"
                        value={config.staring_time}
                        onChange={handleChange}
                        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
                      />
                      <span className="text-xs font-bold text-slate-400">15.0s</span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex justify-end">
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-xl shadow-md transition-all disabled:opacity-70 text-sm cursor-pointer"
                    >
                      {isSaving ? t.adminConfig.saving : t.adminConfig.saveBtn}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}

export default SystemConfig;
