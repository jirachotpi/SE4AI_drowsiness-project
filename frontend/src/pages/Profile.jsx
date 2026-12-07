import React, { useState, useEffect } from "react";
import api from "../api";
import { motion } from "framer-motion";
import { useLanguage } from "../i18n/LanguageContext";

function Profile({ user }) {
  const { t, localizeGender, localizeDept } = useLanguage();

  const [profileData, setProfileData] = useState({
    username: "",
    email: "",
    role: "",
    age: "",
    gender: "",
    phone: "",
    department: "",
  });

  const [formData, setFormData] = useState({
    email: "",
    age: "",
    gender: "",
    phone: "",
    department: "",
    currentPassword: "",
    newPassword: "",
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  const [settings, setSettings] = useState({
    soundAlerts: true,
    emailNotifications: false,
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get(`/users/me?username=${user.username}`);
        setProfileData(res.data);
        setFormData({
          email: res.data.email || "",
          age: res.data.age || "",
          gender: res.data.gender || "",
          phone: res.data.phone || "",
          department: res.data.department || "",
          currentPassword: "",
          newPassword: "",
        });
      } catch {
        setMessage({ text: t.profilePage.loadErr, type: "error" });
      } finally {
        setIsLoading(false);
      }
    };

    if (user && user.username) {
      fetchProfile();
    } else {
      setIsLoading(false);
    }
  }, [user, t.profilePage.loadErr]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (message.text) setMessage({ text: "", type: "" });
  };

  const handleToggle = (key) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage({ text: "", type: "" });

    try {
      const payload = {
        username: user.username,
        email: formData.email,
        age: formData.age ? Number(formData.age) : null,
        gender: formData.gender,
        phone: formData.phone,
        department: formData.department,
        current_password: formData.currentPassword || null,
        new_password: formData.newPassword || null,
      };

      const res = await api.put("/users/me", payload);
      setMessage({ text: res.data.message || t.profilePage.savedMsg, type: "success" });
      setFormData((prev) => ({ ...prev, currentPassword: "", newPassword: "" }));

      const updatedRes = await api.get(`/users/me?username=${user.username}`);
      setProfileData(updatedRes.data);
      setTimeout(() => setMessage({ text: "", type: "" }), 3000);
    } catch (err) {
      setMessage({
        text: err.response?.data?.detail || t.profilePage.saveErr,
        type: "error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center h-[60vh] text-slate-500">
        <div className="w-11 h-11 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
        <p className="font-medium text-sm">{t.profilePage.loading}</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto p-2 sm:p-4 font-sans">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-1.5">
          {t.profilePage.heading}
        </h1>
        <p className="text-slate-500 font-medium text-sm">{t.profilePage.subheading}</p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="grid grid-cols-1 lg:grid-cols-3 gap-8"
      >
        {/* Left Summary Card */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-sm flex flex-col items-center text-center">
            <div className="w-28 h-28 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center text-4xl font-black text-blue-600 shadow-inner border-4 border-white mb-5">
              {(profileData.username || user?.username || "U").charAt(0).toUpperCase()}
            </div>

            <h2 className="text-2xl font-extrabold text-slate-900 mb-1">
              {profileData.username || user?.username}
            </h2>
            <p className="text-slate-500 text-sm mb-5">
              {profileData.email || t.profilePage.noEmail}
            </p>

            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
              {profileData.role === "admin"
                ? t.profilePage.roleAdmin
                : t.profilePage.roleDriver}
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
              {t.profilePage.accountInfo}
            </h3>
            <ul className="space-y-3 text-sm">
              <li className="flex justify-between items-center">
                <span className="text-slate-500">{t.profilePage.statusLabel}</span>
                <span className="font-semibold text-emerald-600 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  {t.profilePage.statusActive}
                </span>
              </li>
              <li className="flex justify-between items-center">
                <span className="text-slate-500">{t.profilePage.ageLabel}</span>
                <span className="font-semibold text-slate-800">
                  {profileData.age ? `${profileData.age} ${t.profilePage.ageUnit}` : "-"}
                </span>
              </li>
              <li className="flex justify-between items-center">
                <span className="text-slate-500">{t.profilePage.genderLabel}</span>
                <span className="font-semibold text-slate-800">
                  {localizeGender(profileData.gender)}
                </span>
              </li>
              <li className="flex justify-between items-center">
                <span className="text-slate-500">{t.profilePage.deptLabel}</span>
                <span className="font-semibold text-slate-800 text-right">
                  {localizeDept(profileData.department)}
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right Edit Form */}
        <div className="lg:col-span-2">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-sm"
          >
            <h2 className="text-xl font-bold text-slate-900 mb-6 border-b border-slate-100 pb-4">
              {t.profilePage.personalSection}
            </h2>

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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  {t.profilePage.usernameLabel}
                </label>
                <input
                  type="text"
                  value={user?.username || ""}
                  disabled
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 text-slate-500 px-4 py-2.5 text-sm cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  {t.profilePage.emailLabel}
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  {t.profilePage.ageInputLabel}
                </label>
                <input
                  type="number"
                  name="age"
                  value={formData.age}
                  onChange={handleChange}
                  min={15}
                  max={100}
                  placeholder={t.profilePage.agePlaceholder}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  {t.profilePage.genderInputLabel}
                </label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-blue-500 outline-none"
                >
                  <option value="">{t.register.genderPlaceholder}</option>
                  <option value="Male">{t.register.genderMale}</option>
                  <option value="Female">{t.register.genderFemale}</option>
                  <option value="Other">{t.register.genderOther}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  {t.profilePage.phoneLabel}
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  {t.profilePage.deptInputLabel}
                </label>
                <input
                  type="text"
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  placeholder={t.profilePage.deptPlaceholder}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between mb-3 pt-4 border-t border-slate-100">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                {t.profilePage.passwordSection}
              </h3>
              <span className="text-xs text-slate-400">{t.profilePage.passwordHint}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  {t.profilePage.currentPass}
                </label>
                <input
                  type="password"
                  name="currentPassword"
                  value={formData.currentPassword}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  {t.profilePage.newPass}
                </label>
                <input
                  type="password"
                  name="newPassword"
                  value={formData.newPassword}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-blue-500 outline-none"
                />
              </div>
            </div>

            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 pt-4 border-t border-slate-100">
              {t.profilePage.prefSection}
            </h3>
            <div className="mb-8 bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-3">
              {[
                {
                  key: "soundAlerts",
                  label: t.profilePage.soundPref,
                  desc: t.profilePage.soundPrefDesc,
                },
                {
                  key: "emailNotifications",
                  label: t.profilePage.emailPref,
                  desc: t.profilePage.emailPrefDesc,
                },
              ].map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between py-2 border-b border-slate-200/60 last:border-0"
                >
                  <div className="pr-4">
                    <p className="text-sm font-bold text-slate-800">{item.label}</p>
                    <p className="text-xs text-slate-500">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggle(item.key)}
                    className={`relative inline-flex h-6 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                      settings[item.key] ? "bg-blue-600" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                        settings[item.key] ? "translate-x-6" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-xl shadow-md transition-all disabled:opacity-70 text-sm cursor-pointer"
              >
                {isSaving ? t.profilePage.saving : t.profilePage.saveBtn}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

export default Profile;
