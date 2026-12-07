import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";
import { useLanguage } from "../i18n/LanguageContext";
import { clearDemoSession } from "../lib/demoStore";

function Register() {
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    department: "",
    phone: "",
    age: "",
    gender: "",
  });

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errorMsg) setErrorMsg("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg("");
    clearDemoSession();
    try {
      const payload = {
        ...formData,
        age: formData.age ? Number(formData.age) : null,
      };
      const response = await api.post("/register", payload);
      alert(response.data.message || t.register.successAlert);
      navigate("/login");
    } catch (error) {
      setErrorMsg(error.response?.data?.detail || t.register.defaultError);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="relative flex items-center justify-center px-4 sm:px-6 lg:px-8 py-10 bg-cover bg-center bg-no-repeat overflow-hidden"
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
            src="/Gemini_Generated_Image_.png"
            alt="Driver Monitoring"
            className="w-full h-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/60 to-transparent"></div>
          <div className="absolute bottom-12 left-10 text-white pr-8">
            <h3 className="text-3xl font-bold mb-3 drop-shadow-md">{t.register.sideTitle}</h3>
            <p className="text-slate-200 leading-relaxed text-sm">{t.register.sideDesc}</p>
          </div>
        </div>

        {/* Right Form */}
        <div className="p-8 md:p-12 bg-white flex flex-col justify-center relative">
          <div className="mb-6">
            <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 mb-1.5">
              {t.register.heading}
            </h2>
            <p className="text-slate-500 text-sm font-medium">{t.register.subheading}</p>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  {t.register.usernameLabel}
                </label>
                <input
                  name="username"
                  type="text"
                  required
                  minLength={3}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-blue-500 outline-none transition-all"
                  placeholder={t.register.usernamePlaceholder}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  {t.register.emailLabel}
                </label>
                <input
                  name="email"
                  type="email"
                  required
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-blue-500 outline-none transition-all"
                  placeholder={t.register.emailPlaceholder}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  {t.register.deptLabel}
                </label>
                <input
                  name="department"
                  type="text"
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-blue-500 outline-none transition-all"
                  placeholder={t.register.deptPlaceholder}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  {t.register.phoneLabel}
                </label>
                <input
                  name="phone"
                  type="tel"
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-blue-500 outline-none transition-all"
                  placeholder={t.register.phonePlaceholder}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  {t.register.ageLabel}
                </label>
                <input
                  name="age"
                  type="number"
                  min={15}
                  max={100}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-blue-500 outline-none transition-all"
                  placeholder={t.register.agePlaceholder}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  {t.register.genderLabel}
                </label>
                <select
                  name="gender"
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-blue-500 outline-none transition-all"
                >
                  <option value="">{t.register.genderPlaceholder}</option>
                  <option value="Male">{t.register.genderMale}</option>
                  <option value="Female">{t.register.genderFemale}</option>
                  <option value="Other">{t.register.genderOther}</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                {t.register.passwordLabel}
              </label>
              <input
                name="password"
                type="password"
                required
                minLength={6}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-blue-500 outline-none transition-all"
                placeholder={t.register.passwordPlaceholder}
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 py-3 text-white font-bold text-base shadow-lg transition-all disabled:opacity-70 mt-2 cursor-pointer"
            >
              {isLoading ? t.register.submitting : t.register.submitBtn}
            </button>
          </form>

          <p className="text-slate-500 mt-6 text-center text-sm font-medium">
            {t.register.hasAccount}{" "}
            <Link to="/login" className="text-blue-600 font-bold hover:underline">
              {t.register.signInLink}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;
