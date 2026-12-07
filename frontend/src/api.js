import axios from "axios";
import { clearDemoSession, handleDemoRequest, isDemoSessionActive } from "./lib/demoStore";

const DEFAULT_API_URL = "https://se4ai-drowsiness-project.onrender.com/api";
export const API_URL = (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, "");

const api = axios.create({
  baseURL: API_URL,
  timeout: 45000,
});

const defaultAdapter = axios.getAdapter(axios.defaults.adapter);

api.defaults.adapter = async (config) => {
  if (isDemoSessionActive()) {
    const mockRes = handleDemoRequest(config);
    if (mockRes) {
      return {
        data: mockRes.data,
        status: mockRes.status,
        statusText: "OK",
        headers: {},
        config,
        request: {},
      };
    }
  }
  return defaultAdapter(config);
};

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    const lang = localStorage.getItem("lang") || "en";
    config.headers["Accept-Language"] = lang;
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!isDemoSessionActive() && error.response && error.response.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      clearDemoSession();
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;
