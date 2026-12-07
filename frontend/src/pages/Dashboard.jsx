import React, { useState, useEffect, useMemo } from "react";
import api from "../api";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { useLanguage } from "../i18n/LanguageContext";

function Dashboard({ user }) {
  const { lang, t } = useLanguage();
  const [rawData, setRawData] = useState([]);
  const [loading, setLoading] = useState(true);

  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  const [period, setPeriod] = useState("7d");
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  useEffect(() => {
    const fetchStats = async () => {
      if (!user || !user.username) return;
      try {
        setLoading(true);
        const res = await api.get(
          `/logs/stats?user_id=${user.username}&period=${period}&m=${selectedMonth}&y=${currentYear}&lang=${lang}`
        );
        setRawData(res.data || []);
      } catch (err) {
        console.error("Failed to fetch stats:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [user, period, selectedMonth, currentYear, lang]);

  const chartData = useMemo(() => {
    return rawData.map((item, idx) => {
      const monthIdx = item.month_index || idx + 1;
      const localizedDate =
        period === "year" && monthIdx >= 1 && monthIdx <= 12
          ? t.monthsShort[monthIdx - 1]
          : item.date;
      return {
        ...item,
        date: localizedDate,
      };
    });
  }, [rawData, period, t.monthsShort]);

  const totals = useMemo(() => {
    return chartData.reduce(
      (acc, curr) => ({
        drowsy: acc.drowsy + (curr.drowsy || 0),
        deep_sleep: acc.deep_sleep + (curr.deep_sleep || 0),
        staring: acc.staring + (curr.staring || 0),
      }),
      { drowsy: 0, deep_sleep: 0, staring: 0 }
    );
  }, [chartData]);

  const getButtonClass = (currentPeriod) => {
    const base = "px-5 py-2 rounded-full font-semibold text-sm transition-all duration-200 cursor-pointer ";
    if (period === currentPeriod) {
      return base + "bg-blue-600 text-white shadow-md shadow-blue-500/25 border border-blue-600";
    }
    return base + "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50";
  };

  return (
    <div className="w-full max-w-7xl mx-auto p-2 sm:p-4 font-sans">
      <div className="mb-8 text-center">
        <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
          {t.userDashboard.heading}
        </h2>
        <p className="text-slate-500 font-medium text-sm">
          {t.userDashboard.subheading}{" "}
          <span className="font-bold text-slate-800">{user?.username || "demo_driver"}</span>
        </p>
      </div>

      {/* Period Switcher */}
      <div className="flex justify-center mb-6 flex-wrap gap-3">
        <button className={getButtonClass("7d")} onClick={() => setPeriod("7d")}>
          {t.userDashboard.period7d}
        </button>
        <button className={getButtonClass("month")} onClick={() => setPeriod("month")}>
          {t.userDashboard.periodMonth}
        </button>
        <button className={getButtonClass("year")} onClick={() => setPeriod("year")}>
          {t.userDashboard.periodYear}
        </button>
      </div>

      {period === "month" && (
        <div className="flex justify-center mb-8 items-center gap-3">
          <span className="font-bold text-sm text-slate-600">{t.userDashboard.selectMonth}</span>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(parseInt(e.target.value, 10))}
            className="border border-slate-300 rounded-xl px-4 py-2 text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none bg-white shadow-sm"
          >
            {t.monthsFull.map((mName, i) => (
              <option key={i + 1} value={i + 1}>
                {mName}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* KPI Cards */}
      {!loading && chartData.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                {t.userDashboard.cumDrowsyCard}
              </p>
              <h3 className="text-3xl font-black text-amber-500">
                {totals.drowsy}{" "}
                <span className="text-sm font-medium text-slate-500">{t.events.timesUnit}</span>
              </h3>
            </div>
            <div className="w-12 h-12 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
              </svg>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                {t.userDashboard.cumSleepCard}
              </p>
              <h3 className="text-3xl font-black text-rose-600">
                {totals.deep_sleep}{" "}
                <span className="text-sm font-medium text-slate-500">{t.events.timesUnit}</span>
              </h3>
            </div>
            <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3Z" />
              </svg>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                {t.userDashboard.cumStaringCard}
              </p>
              <h3 className="text-3xl font-black text-purple-600">
                {totals.staring}{" "}
                <span className="text-sm font-medium text-slate-500">{t.events.timesUnit}</span>
              </h3>
            </div>
            <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
              </svg>
            </div>
          </div>
        </div>
      )}

      {/* Bar Chart */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm h-[430px]">
        {loading ? (
          <div className="w-full h-full flex items-center justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
          </div>
        ) : chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12, fill: "#64748b" }}
                angle={period === "month" ? -45 : 0}
                textAnchor={period === "month" ? "end" : "middle"}
                axisLine={false}
                tickLine={false}
                dy={period === "month" ? 14 : 10}
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: "14px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.08)",
                  padding: "12px",
                }}
                cursor={{ fill: "#f8fafc" }}
              />
              <Legend wrapperStyle={{ paddingTop: "18px", fontSize: "13px" }} />

              <Bar dataKey="drowsy" name={t.events.drowsy} fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
              <Bar dataKey="deep_sleep" name={t.events.deep_sleep} fill="#e11d48" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
              <Bar dataKey="staring" name={t.events.staring} fill="#9333ea" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
            <p>{t.userDashboard.noData}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
