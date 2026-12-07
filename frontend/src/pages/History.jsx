import React, { useState, useEffect, useMemo } from "react";
import api from "../api";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { useLanguage } from "../i18n/LanguageContext";

function History({ user }) {
  const { t, formatDateTime, formatShortDate } = useLanguage();
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const itemsPerPage = 10;

  useEffect(() => {
    if (!user || !user.username) {
      setIsLoading(false);
      return;
    }

    const fetchHistory = async () => {
      try {
        setIsLoading(true);
        const res = await api.get(`/logs?user_id=${user.username}`);
        setLogs(Array.isArray(res.data) ? res.data : []);
        setError(false);
      } catch {
        setError(true);
        setLogs([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchHistory();
  }, [user]);

  useEffect(() => {
    setCurrentPage(1);
  }, [startDate, endDate]);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (!log.timestamp) return false;
      const logDate = new Date(log.timestamp);
      logDate.setHours(0, 0, 0, 0);

      if (startDate) {
        const sDate = new Date(startDate);
        sDate.setHours(0, 0, 0, 0);
        if (logDate < sDate) return false;
      }
      if (endDate) {
        const eDate = new Date(endDate);
        eDate.setHours(0, 0, 0, 0);
        if (logDate > eDate) return false;
      }
      return true;
    });
  }, [logs, startDate, endDate]);

  const chartData = useMemo(() => {
    const sortedForChart = [...filteredLogs].sort(
      (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
    );

    return sortedForChart.reduce((acc, log) => {
      if (!log.timestamp) return acc;
      const dateStr = formatShortDate(log.timestamp);
      const existing = acc.find((item) => item.date === dateStr);
      if (existing) {
        if (log.event_type === "deep_sleep") existing.deep_sleep += 1;
        else if (log.event_type === "staring") existing.staring += 1;
        else existing.drowsy += 1;
      } else {
        acc.push({
          date: dateStr,
          drowsy: log.event_type === "drowsy" ? 1 : 0,
          deep_sleep: log.event_type === "deep_sleep" ? 1 : 0,
          staring: log.event_type === "staring" ? 1 : 0,
        });
      }
      return acc;
    }, []);
  }, [filteredLogs, formatShortDate]);

  const sortedLogs = [...filteredLogs].sort(
    (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  );
  const totalPages = Math.ceil(sortedLogs.length / itemsPerPage) || 1;
  const currentTableData = sortedLogs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const EventBadge = ({ type }) => {
    if (type === "deep_sleep") {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-700 border border-rose-200">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mr-1.5 animate-pulse"></span>
          {t.events.deep_sleep}
        </span>
      );
    }
    if (type === "staring") {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-700 border border-purple-200">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-500 mr-1.5"></span>
          {t.events.staring}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mr-1.5"></span>
        {t.events.drowsy}
      </span>
    );
  };

  return (
    <div className="w-full max-w-7xl mx-auto p-2 sm:p-4 font-sans">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
          {t.historyPage.heading}
        </h1>
        <p className="text-slate-500 font-medium text-sm">
          {t.historyPage.subheading}{" "}
          <span className="font-bold text-slate-800">{user?.username || "demo_driver"}</span>
        </p>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-11 w-11 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="space-y-8"
        >
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl text-sm font-semibold">
              {t.historyPage.fetchError}
            </div>
          )}

          {/* Date Filter */}
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200/80 flex flex-col sm:flex-row gap-4 items-end">
            <div className="flex flex-col w-full sm:w-auto">
              <label className="text-xs font-bold text-slate-600 mb-1">
                {t.historyPage.fromDate}
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="border border-slate-300 rounded-xl px-4 py-2 text-sm text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div className="flex flex-col w-full sm:w-auto">
              <label className="text-xs font-bold text-slate-600 mb-1">
                {t.historyPage.toDate}
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="border border-slate-300 rounded-xl px-4 py-2 text-sm text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <button
              onClick={() => {
                setStartDate("");
                setEndDate("");
              }}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              {t.historyPage.clearFilter}
            </button>
          </div>

          {/* Summary + Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-4">
              <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                    {t.historyPage.totalEvents}
                  </p>
                  <h3 className="text-3xl font-black text-slate-800">{filteredLogs.length}</h3>
                </div>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                    {t.events.deep_sleep}
                  </p>
                  <h3 className="text-3xl font-black text-rose-600">
                    {filteredLogs.filter((l) => l.event_type === "deep_sleep").length}
                  </h3>
                </div>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                    {t.events.staring}
                  </p>
                  <h3 className="text-3xl font-black text-purple-600">
                    {filteredLogs.filter((l) => l.event_type === "staring").length}
                  </h3>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm">
              <h3 className="text-base font-bold text-slate-800 mb-5">
                {t.historyPage.chartTitle}
              </h3>
              <div className="w-full h-64">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 12 }} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 12 }} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{ borderRadius: "14px", border: "1px solid #e2e8f0" }}
                        cursor={{ fill: "#f8fafc" }}
                      />
                      <Legend iconType="circle" wrapperStyle={{ paddingTop: "16px", fontSize: "13px" }} />
                      <Bar dataKey="drowsy" name={t.events.drowsy} fill="#f59e0b" stackId="a" maxBarSize={30} isAnimationActive={false} />
                      <Bar dataKey="deep_sleep" name={t.events.deep_sleep} fill="#e11d48" stackId="a" maxBarSize={30} isAnimationActive={false} />
                      <Bar dataKey="staring" name={t.events.staring} fill="#9333ea" stackId="a" radius={[4, 4, 0, 0]} maxBarSize={30} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                    {t.userDashboard.noData}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Incidents Table */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
              <h3 className="text-base font-bold text-slate-800">{t.historyPage.tableTitle}</h3>
              <span className="text-xs font-semibold text-slate-500">
                {t.historyPage.totalCount.replace("{count}", filteredLogs.length)}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                    <th className="px-6 py-4 font-bold">{t.historyPage.colIndex}</th>
                    <th className="px-6 py-4 font-bold">{t.historyPage.colTimestamp}</th>
                    <th className="px-6 py-4 font-bold">{t.historyPage.colType}</th>
                    <th className="px-6 py-4 font-bold text-center">{t.historyPage.colDuration}</th>
                    <th className="px-6 py-4 font-bold text-center">{t.historyPage.colEar}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {currentTableData.map((log, index) => {
                    const realIndex =
                      filteredLogs.length - ((currentPage - 1) * itemsPerPage + index);
                    return (
                      <tr key={log.id || index} className="hover:bg-blue-50/40 transition-colors">
                        <td className="px-6 py-4 text-sm font-medium text-slate-500">#{realIndex}</td>
                        <td className="px-6 py-4 text-sm font-semibold text-slate-700">
                          {formatDateTime(log.timestamp)}
                        </td>
                        <td className="px-6 py-4">
                          <EventBadge type={log.event_type} />
                        </td>
                        <td className="px-6 py-4 text-sm font-mono text-slate-600 text-center">
                          {log.duration_ms ? `${(log.duration_ms / 1000).toFixed(1)}s` : "-"}
                        </td>
                        <td className="px-6 py-4 text-sm font-mono text-center">
                          {log.ear_value !== undefined ? (
                            <span
                              className={`px-2.5 py-1 rounded-md border font-semibold ${
                                parseFloat(log.ear_value) < 0.21
                                  ? "bg-amber-50 border-amber-200 text-amber-700"
                                  : "bg-emerald-50 border-emerald-200 text-emerald-700"
                              }`}
                            >
                              {parseFloat(log.ear_value).toFixed(2)}
                            </span>
                          ) : (
                            "-"
                          )}
                        </td>
                      </tr>
                    );
                  })}

                  {filteredLogs.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-6 py-14 text-center text-slate-500">
                        <p className="text-base font-bold text-slate-700 mb-1">
                          {t.historyPage.emptyTitle}
                        </p>
                        <p className="text-sm">{t.historyPage.emptyDesc}</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">
                  {t.historyPage.pageOf
                    .replace("{current}", currentPage)
                    .replace("{total}", totalPages)}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="px-4 py-1.5 border border-slate-300 rounded-lg text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                  >
                    {t.historyPage.prev}
                  </button>
                  <button
                    onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="px-4 py-1.5 border border-slate-300 rounded-lg text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                  >
                    {t.historyPage.next}
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}

export default History;
