import React, { useEffect, useState } from "react";
import api from "../api";
import { motion } from "framer-motion";
import AdminSidebar from "../components/AdminSidebar";
import { useLanguage } from "../i18n/LanguageContext";

function UserManagement({ user, onLogout, onSwitchDemoRole }) {
  const { t, localizeGender, localizeDept } = useLanguage();
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const res = await api.get("/admin/users");
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching users:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleSuspend = async (userId, currentStatus) => {
    const promptText = currentStatus
      ? t.adminUsers.confirmUnsuspend
      : t.adminUsers.confirmSuspend;
    if (!window.confirm(promptText)) return;
    try {
      await api.put(`/admin/users/${userId}/suspend`, {
        is_suspended: !currentStatus,
      });
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.detail || "Action failed");
    }
  };

  const handleDelete = async (userId) => {
    if (!window.confirm(t.adminUsers.confirmDelete)) return;
    try {
      await api.delete(`/admin/users/${userId}`);
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.detail || "Delete failed");
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = searchTerm.toLowerCase();
    return (
      u.username.toLowerCase().includes(q) ||
      (u.email && u.email.toLowerCase().includes(q)) ||
      (u.department && u.department.toLowerCase().includes(q)) ||
      (u.phone && u.phone.includes(searchTerm))
    );
  });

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
            {t.adminUsers.heading}
          </h2>
        </header>

        <div className="flex-1 overflow-y-auto p-6 sm:p-8">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="max-w-7xl mx-auto"
          >
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="relative w-full sm:w-96">
                  <input
                    type="text"
                    placeholder={t.adminUsers.searchPlaceholder}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm font-medium text-slate-800"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                      <th className="px-6 py-4 font-bold">{t.adminUsers.colUser}</th>
                      <th className="px-6 py-4 font-bold">{t.adminUsers.colDept}</th>
                      <th className="px-6 py-4 font-bold">{t.adminUsers.colContact}</th>
                      <th className="px-6 py-4 font-bold text-center">{t.adminUsers.colStatus}</th>
                      <th className="px-6 py-4 font-bold text-right">{t.adminUsers.colActions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isLoading ? (
                      <tr>
                        <td colSpan="5" className="px-6 py-16 text-center text-slate-500 text-sm">
                          {t.adminUsers.loadingUsers}
                        </td>
                      </tr>
                    ) : filteredUsers.length > 0 ? (
                      filteredUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-blue-50/40 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3 mb-1">
                              <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-sm font-black text-blue-600">
                                {u.username.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <span className="font-bold text-slate-800">{u.username}</span>
                                {u.role === "admin" && (
                                  <span className="ml-2 px-2 py-0.5 text-[10px] font-bold rounded bg-slate-800 text-white uppercase">
                                    Admin
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="text-xs text-slate-500 flex gap-2 pl-12">
                              <span>
                                {t.profilePage.ageLabel}: {u.age || "-"}{" "}
                                {u.age ? t.profilePage.ageUnit : ""}
                              </span>
                              <span>•</span>
                              <span>
                                {t.profilePage.genderLabel}: {localizeGender(u.gender)}
                              </span>
                            </div>
                          </td>

                          <td className="px-6 py-4 text-sm font-medium text-slate-700">
                            {localizeDept(u.department)}
                          </td>

                          <td className="px-6 py-4">
                            <div className="text-sm font-medium text-slate-700">
                              {u.phone || t.adminUsers.noPhone}
                            </div>
                            <div className="text-xs text-slate-400">{u.email || "-"}</div>
                          </td>

                          <td className="px-6 py-4 text-center">
                            {!u.is_suspended ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                {t.adminUsers.activeBadge}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                                {t.adminUsers.suspendedBadge}
                              </span>
                            )}
                          </td>

                          <td className="px-6 py-4 text-right">
                            {u.role !== "admin" && (
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => handleToggleSuspend(u.id, u.is_suspended)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                                    !u.is_suspended
                                      ? "text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200"
                                      : "text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200"
                                  }`}
                                >
                                  {!u.is_suspended
                                    ? t.adminUsers.suspendBtn
                                    : t.adminUsers.unsuspendBtn}
                                </button>
                                <button
                                  onClick={() => handleDelete(u.id)}
                                  className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 rounded-lg cursor-pointer"
                                  aria-label="Delete user"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                  </svg>
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="5" className="px-6 py-16 text-center text-slate-500 text-sm">
                          {t.adminUsers.emptySearch}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 text-xs font-semibold text-slate-500">
                {t.adminUsers.showingCount.replace("{count}", filteredUsers.length)}
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}

export default UserManagement;
