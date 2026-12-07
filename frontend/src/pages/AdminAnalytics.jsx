import React, { useEffect, useMemo, useState } from "react";
import api from "../api";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import AdminSidebar from "../components/AdminSidebar";
import { useLanguage } from "../i18n/LanguageContext";

function AdminAnalytics({ user, onLogout, onSwitchDemoRole }) {
  const { lang, t } = useLanguage();
  const [rawData, setRawData] = useState([]);
  const [period, setPeriod] = useState("7days");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchChartData = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/admin/chart-data?period=${period}&lang=${lang}`);
        setRawData(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error("Error fetching analytics:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchChartData();
  }, [period, lang]);

  const chartData = useMemo(() => {
    return rawData.map((item, idx) => {
      const mIdx = item.month_index || idx + 1;
      const localizedName =
        period === "year" && mIdx >= 1 && mIdx <= 12
          ? t.monthsShort[mIdx - 1]
          : item.name;
      return {
        name: localizedName,
        drowsy: item.drowsy ?? item["ง่วง/วูบ"] ?? 0,
        deep_sleep: item.deep_sleep ?? item["หลับใน"] ?? 0,
        staring: item.staring ?? item["ตาค้าง"] ?? 0,
      };
    });
  }, [rawData, period, t.monthsShort]);

  const totalDrowsy = chartData.reduce((acc, c) => acc + c.drowsy, 0);
  const totalSleep = chartData.reduce((acc, c) => acc + c.deep_sleep, 0);
  const totalStaring = chartData.reduce((acc, c) => acc + c.staring, 0);
  const totalIncidents = totalDrowsy + totalSleep + totalStaring;

  const chartTitle =
    period === "7days"
      ? t.adminAnalytics.chartHeading7d
      : period === "month"
      ? t.adminAnalytics.chartHeadingMonth
      : t.adminAnalytics.chartHeadingYear;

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
            {t.adminAnalytics.heading}
          </h2>
        </header>

        <div className="flex-1 overflow-y-auto p-6 sm:p-8">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="max-w-7xl mx-auto space-y-6"
          >
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm">
              <div>
                <h3 className="text-lg font-bold text-slate-800">
                  {t.adminAnalytics.summaryTitle}
                </h3>
                <p className="text-sm text-slate-500">{t.adminAnalytics.summaryDesc}</p>
              </div>

              <div className="flex gap-2 p-1.5 bg-slate-100 rounded-xl">
                <button
                  onClick={() => setPeriod("7days")}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    period === "7days"
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t.adminAnalytics.period7d}
                </button>
                <button
                  onClick={() => setPeriod("month")}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    period === "month"
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t.adminAnalytics.periodMonth}
                </button>
                <button
                  onClick={() => setPeriod("year")}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    period === "year"
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t.adminAnalytics.periodYear}
                </button>
              </div>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-500">
                <div className="animate-spin rounded-full h-10 w-10 border-4 border-slate-200 border-t-blue-600 mb-4"></div>
                <p className="font-medium text-sm">{t.adminAnalytics.calculating}</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm border-b-4 border-b-slate-800">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                      {t.adminAnalytics.allIncidents}
                    </p>
                    <h3 className="text-3xl font-black text-slate-800">
                      {totalIncidents}{" "}
                      <span className="text-xs font-medium text-slate-400">
                        {t.events.timesUnit}
                      </span>
                    </h3>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm border-b-4 border-b-amber-500">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                      {t.events.drowsy}
                    </p>
                    <h3 className="text-3xl font-black text-amber-500">
                      {totalDrowsy}{" "}
                      <span className="text-xs font-medium text-slate-400">
                        {t.events.timesUnit}
                      </span>
                    </h3>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm border-b-4 border-b-rose-500">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                      {t.events.deep_sleep}
                    </p>
                    <h3 className="text-3xl font-black text-rose-600">
                      {totalSleep}{" "}
                      <span className="text-xs font-medium text-slate-400">
                        {t.events.timesUnit}
                      </span>
                    </h3>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm border-b-4 border-b-purple-500">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                      {t.events.staring}
                    </p>
                    <h3 className="text-3xl font-black text-purple-600">
                      {totalStaring}{" "}
                      <span className="text-xs font-medium text-slate-400">
                        {t.events.timesUnit}
                      </span>
                    </h3>
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
                  <h3 className="text-base font-bold text-slate-700 mb-6 text-center">
                    {chartTitle}
                  </h3>
                  <div className="h-[390px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 16, right: 20, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 12 }} tickMargin={10} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                        <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0" }} cursor={{ fill: "#f8fafc" }} />
                        <Legend wrapperStyle={{ paddingTop: "16px", fontSize: "13px" }} />

                        <Bar dataKey="drowsy" name={t.events.drowsy} stackId="a" fill="#f59e0b" maxBarSize={38} isAnimationActive={false} />
                        <Bar dataKey="deep_sleep" name={t.events.deep_sleep} stackId="a" fill="#e11d48" maxBarSize={38} isAnimationActive={false} />
                        <Bar dataKey="staring" name={t.events.staring} stackId="a" fill="#9333ea" radius={[4, 4, 0, 0]} maxBarSize={38} isAnimationActive={false} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </div>
      </main>
    </div>
  );
}

export default AdminAnalytics;
