import React, { useEffect, useState } from "react";
import api from "../api";
import { motion } from "framer-motion";
import AdminSidebar from "../components/AdminSidebar";
import { useLanguage } from "../i18n/LanguageContext";

function AdminDashboard({ user, onLogout, onSwitchDemoRole }) {
  const { t, formatDateTime } = useLanguage();
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({
    total_users: 0,
    total_logs: 0,
    today_alerts: 0,
    deep_sleep_today: 0,
    staring_today: 0,
  });
  const [loading, setLoading] = useState(true);

  const [selectedDate, setSelectedDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [logsRes, statsRes] = await Promise.all([
          api.get("/logs"),
          api.get("/admin/stats"),
        ]);
        setLogs(Array.isArray(logsRes.data) ? logsRes.data : []);
        setStats(statsRes.data || {});
      } catch (err) {
        console.error("Error fetching admin data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 6000);
    return () => clearInterval(interval);
  }, []);

  const filteredLogs = selectedDate
    ? logs.filter(
        (log) => new Date(log.timestamp).toLocaleDateString("en-CA") === selectedDate
      )
    : logs;

  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage) || 1;
  const currentLogs = filteredLogs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const drowsyToday = Math.max(
    0,
    (stats.today_alerts || 0) - (stats.deep_sleep_today || 0) - (stats.staring_today || 0)
  );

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
            {t.adminDashboard.heading}
          </h2>
          {loading && (
            <span className="text-xs font-semibold text-slate-400">
              {t.adminDashboard.updating}
            </span>
          )}
        </header>

        <div className="flex-1 overflow-y-auto p-6 sm:p-8">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-8 max-w-7xl mx-auto"
          >
            {/* 5 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-slate-200/70 shadow-sm">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  {t.adminDashboard.totalUsers}
                </p>
                <h3 className="text-2xl font-black text-slate-800">
                  {stats.total_users}{" "}
                  <span className="text-xs font-medium text-slate-400">
                    {t.adminDashboard.usersUnit}
                  </span>
                </h3>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200/70 shadow-sm border-l-4 border-l-blue-500">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  {t.adminDashboard.totalLogs}
                </p>
                <h3 className="text-2xl font-black text-slate-800">
                  {stats.total_logs}{" "}
                  <span className="text-xs font-medium text-slate-400">
                    {t.adminDashboard.logsUnit}
                  </span>
                </h3>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200/70 shadow-sm border-l-4 border-l-amber-500">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  {t.adminDashboard.drowsyToday}
                </p>
                <h3 className="text-2xl font-black text-amber-600">
                  {drowsyToday}{" "}
                  <span className="text-xs font-medium text-slate-400">
                    {t.events.timesUnit}
                  </span>
                </h3>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200/70 shadow-sm border-l-4 border-l-rose-500">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  {t.adminDashboard.sleepToday}
                </p>
                <h3 className="text-2xl font-black text-rose-600">
                  {stats.deep_sleep_today || 0}{" "}
                  <span className="text-xs font-medium text-slate-400">
                    {t.events.timesUnit}
                  </span>
                </h3>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200/70 shadow-sm border-l-4 border-l-purple-500">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  {t.adminDashboard.staringToday}
                </p>
                <h3 className="text-2xl font-black text-purple-600">
                  {stats.staring_today || 0}{" "}
                  <span className="text-xs font-medium text-slate-400">
                    {t.events.timesUnit}
                  </span>
                </h3>
              </div>
            </div>

            {/* Incident Table */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="px-6 py-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center flex-wrap gap-4">
                <h3 className="text-base font-bold text-slate-800">
                  {t.adminDashboard.tableTitle}
                </h3>

                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-slate-500">
                    {t.adminDashboard.selectDate}
                  </label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      setSelectedDate(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  {selectedDate && (
                    <button
                      onClick={() => {
                        setSelectedDate("");
                        setCurrentPage(1);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-200/70 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      {t.adminDashboard.showAllDates}
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200">
                      <th className="px-6 py-4 font-bold">{t.adminDashboard.colTime}</th>
                      <th className="px-6 py-4 font-bold">{t.adminDashboard.colUser}</th>
                      <th className="px-6 py-4 font-bold">{t.adminDashboard.colEvent}</th>
                      <th className="px-6 py-4 font-bold text-center">{t.adminDashboard.colDuration}</th>
                      <th className="px-6 py-4 font-bold text-center">{t.adminDashboard.colEar}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading && logs.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="px-6 py-12 text-center text-slate-500 text-sm">
                          {t.adminDashboard.loadingLogs}
                        </td>
                      </tr>
                    ) : currentLogs.length > 0 ? (
                      currentLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-4 text-sm font-medium text-slate-600">
                            {formatDateTime(log.timestamp)}
                          </td>
                          <td className="px-6 py-4 text-sm font-bold text-slate-800 flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">
                              {(log.user_id || "U").charAt(0).toUpperCase()}
                            </div>
                            {log.user_id}
                          </td>
                          <td className="px-6 py-4">
                            {log.event_type === "deep_sleep" ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-700">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
                                {t.events.deep_sleep}
                              </span>
                            ) : log.event_type === "staring" ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-700">
                                <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                                {t.events.staring}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                {t.events.drowsy}
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm font-mono text-center text-slate-600">
                            {log.duration_ms ? `${(log.duration_ms / 1000).toFixed(1)}s` : "-"}
                          </td>
                          <td className="px-6 py-4 text-sm font-mono text-center">
                            <span
                              className={`px-2 py-0.5 rounded border font-semibold ${
                                parseFloat(log.ear_value) < 0.21
                                  ? "bg-amber-50 text-amber-700 border-amber-200"
                                  : "bg-emerald-50 text-emerald-700 border-emerald-200"
                              }`}
                            >
                              {log.ear_value !== undefined
                                ? Number(log.ear_value).toFixed(2)
                                : "-"}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="5" className="px-6 py-12 text-center text-slate-500 text-sm">
                          {t.adminDashboard.emptyLogs}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>
                  {t.adminDashboard.paginationInfo
                    .replace("{current}", currentPage)
                    .replace("{total}", totalPages)
                    .replace("{count}", filteredLogs.length)}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                  >
                    {t.historyPage.prev}
                  </button>
                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                  >
                    {t.historyPage.next}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}

export default AdminDashboard;
