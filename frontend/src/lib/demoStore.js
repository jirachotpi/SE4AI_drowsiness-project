const STORAGE_KEYS = {
  LOGS: "se4ai_demo_logs_v1",
  USERS: "se4ai_demo_users_v1",
  CONFIG: "se4ai_demo_config_v1",
};

const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_TH = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

function buildInitialUsers() {
  return [
    {
      id: "demo-u1",
      username: "demo_driver",
      email: "driver.demo@fleet-ai.io",
      role: "user",
      is_suspended: false,
      age: 28,
      gender: "Male",
      phone: "081-492-7104",
      department: "North Highway Logistics",
    },
    {
      id: "demo-u2",
      username: "nattapong_k",
      email: "nattapong.k@fleet-ai.io",
      role: "user",
      is_suspended: false,
      age: 34,
      gender: "Male",
      phone: "089-215-8830",
      department: "Central Cold-Chain Fleet",
    },
    {
      id: "demo-u3",
      username: "pimchanok_s",
      email: "pimchanok.s@fleet-ai.io",
      role: "user",
      is_suspended: false,
      age: 26,
      gender: "Female",
      phone: "086-774-1920",
      department: "Eastern Corridor Freight",
    },
    {
      id: "demo-u4",
      username: "sarawut_t",
      email: "sarawut.t@fleet-ai.io",
      role: "user",
      is_suspended: true,
      age: 41,
      gender: "Male",
      phone: "082-603-4519",
      department: "Metro Express Transit",
    },
    {
      id: "demo-admin",
      username: "fleet_admin",
      email: "admin@fleet-ai.io",
      role: "admin",
      is_suspended: false,
      age: 31,
      gender: "Male",
      phone: "080-900-1122",
      department: "Fleet Safety Operations",
    },
  ];
}

function buildInitialLogs() {
  const now = new Date();
  const makeIso = (daysAgo, hour, minute, second = 18) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, minute, second, 0);
    // Avoid future timestamp on day 0
    if (daysAgo === 0 && d > now) {
      d.setTime(now.getTime() - (minute + 5) * 60 * 1000);
    }
    return d.toISOString();
  };

  return [
    { id: "log-101", user_id: "demo_driver", event_type: "drowsy", ear_value: 0.17, duration_ms: 1800, timestamp: makeIso(0, 9, 12, 14) },
    { id: "log-102", user_id: "nattapong_k", event_type: "deep_sleep", ear_value: 0.13, duration_ms: 3400, timestamp: makeIso(0, 8, 45, 9) },
    { id: "log-103", user_id: "demo_driver", event_type: "staring", ear_value: 0.28, duration_ms: 8600, timestamp: makeIso(0, 7, 30, 42) },
    { id: "log-104", user_id: "pimchanok_s", event_type: "drowsy", ear_value: 0.18, duration_ms: 1600, timestamp: makeIso(0, 6, 52, 31) },
    { id: "log-105", user_id: "demo_driver", event_type: "drowsy", ear_value: 0.16, duration_ms: 2100, timestamp: makeIso(1, 22, 18, 5) },
    { id: "log-106", user_id: "demo_driver", event_type: "deep_sleep", ear_value: 0.12, duration_ms: 3200, timestamp: makeIso(1, 23, 41, 50) },
    { id: "log-107", user_id: "sarawut_t", event_type: "deep_sleep", ear_value: 0.11, duration_ms: 4100, timestamp: makeIso(1, 3, 15, 22) },
    { id: "log-108", user_id: "nattapong_k", event_type: "drowsy", ear_value: 0.18, duration_ms: 1700, timestamp: makeIso(2, 14, 24, 11) },
    { id: "log-109", user_id: "demo_driver", event_type: "drowsy", ear_value: 0.19, duration_ms: 1500, timestamp: makeIso(2, 16, 10, 39) },
    { id: "log-110", user_id: "pimchanok_s", event_type: "staring", ear_value: 0.29, duration_ms: 8900, timestamp: makeIso(2, 20, 5, 44) },
    { id: "log-111", user_id: "demo_driver", event_type: "staring", ear_value: 0.27, duration_ms: 8400, timestamp: makeIso(3, 11, 48, 17) },
    { id: "log-112", user_id: "nattapong_k", event_type: "drowsy", ear_value: 0.17, duration_ms: 1900, timestamp: makeIso(3, 19, 32, 8) },
    { id: "log-113", user_id: "demo_driver", event_type: "drowsy", ear_value: 0.16, duration_ms: 2200, timestamp: makeIso(4, 21, 14, 53) },
    { id: "log-114", user_id: "sarawut_t", event_type: "deep_sleep", ear_value: 0.12, duration_ms: 3700, timestamp: makeIso(4, 2, 50, 29) },
    { id: "log-115", user_id: "demo_driver", event_type: "drowsy", ear_value: 0.18, duration_ms: 1600, timestamp: makeIso(5, 15, 20, 12) },
    { id: "log-116", user_id: "pimchanok_s", event_type: "drowsy", ear_value: 0.19, duration_ms: 1500, timestamp: makeIso(5, 18, 9, 47) },
    { id: "log-117", user_id: "demo_driver", event_type: "deep_sleep", ear_value: 0.14, duration_ms: 3100, timestamp: makeIso(6, 23, 12, 33) },
    { id: "log-118", user_id: "nattapong_k", event_type: "staring", ear_value: 0.28, duration_ms: 9200, timestamp: makeIso(6, 13, 40, 20) },
  ];
}

function getStored(key, fallbackBuilder) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  const initial = fallbackBuilder();
  try {
    localStorage.setItem(key, JSON.stringify(initial));
  } catch {
    // ignore
  }
  return initial;
}

function setStored(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export function isDemoSessionActive() {
  return (
    localStorage.getItem("demo_mode") === "true" ||
    import.meta.env.VITE_DEMO_MODE === "true"
  );
}

export function activateDemoSession(role = "user") {
  const isAdmin = role === "admin";
  const demoUser = isAdmin
    ? { username: "fleet_admin", role: "admin", isDemo: true }
    : { username: "demo_driver", role: "user", isDemo: true };

  // Ensure initial demo store exists
  getStored(STORAGE_KEYS.USERS, buildInitialUsers);
  getStored(STORAGE_KEYS.LOGS, buildInitialLogs);
  getStored(STORAGE_KEYS.CONFIG, () => ({
    type: "ai_threshold",
    ear_threshold: 0.21,
    drowsy_time: 1.5,
    sleep_time: 3.0,
    staring_time: 8.0,
  }));

  localStorage.setItem("demo_mode", "true");
  localStorage.setItem("token", `demo-jwt-${demoUser.role}`);
  localStorage.setItem("user", JSON.stringify(demoUser));
  return demoUser;
}

export function clearDemoSession() {
  localStorage.removeItem("demo_mode");
}

function formatDayMonth(d) {
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}`;
}

export function handleDemoRequest(config) {
  const method = (config.method || "get").toLowerCase();
  const rawUrl = config.url || "";
  const [path, queryString] = rawUrl.split("?");
  const params = new URLSearchParams(queryString || "");
  const lang = localStorage.getItem("lang") === "th" ? "th" : "en";
  const body =
    typeof config.data === "string"
      ? JSON.parse(config.data || "{}")
      : config.data || {};

  const users = getStored(STORAGE_KEYS.USERS, buildInitialUsers);
  const logs = getStored(STORAGE_KEYS.LOGS, buildInitialLogs);
  const sysCfg = getStored(STORAGE_KEYS.CONFIG, () => ({
    type: "ai_threshold",
    ear_threshold: 0.21,
    drowsy_time: 1.5,
    sleep_time: 3.0,
    staring_time: 8.0,
  }));

  const currentUserRaw = localStorage.getItem("user");
  const currentUser = currentUserRaw
    ? JSON.parse(currentUserRaw)
    : { username: "demo_driver", role: "user" };

  // 1. GET / PUT /users/me
  if (path === "/users/me" && method === "get") {
    const found =
      users.find((u) => u.username === currentUser.username) || users[0];
    return { status: 200, data: found };
  }

  if (path === "/users/me" && method === "put") {
    const idx = users.findIndex((u) => u.username === currentUser.username);
    if (idx !== -1) {
      users[idx] = {
        ...users[idx],
        email: body.email ?? users[idx].email,
        age: body.age ?? users[idx].age,
        gender: body.gender ?? users[idx].gender,
        phone: body.phone ?? users[idx].phone,
        department: body.department ?? users[idx].department,
      };
      setStored(STORAGE_KEYS.USERS, users);
    }
    return {
      status: 200,
      data: {
        message:
          lang === "th"
            ? "อัปเดตข้อมูลโปรไฟล์สำเร็จ"
            : "Profile updated successfully",
      },
    };
  }

  // 2. GET / POST /logs
  if (path === "/logs" && method === "post") {
    const newEntry = {
      id: `log-${Date.now()}`,
      user_id: body.user_id || currentUser.username,
      event_type: body.event_type || "drowsy",
      ear_value: body.ear_value ?? 0.18,
      duration_ms: body.duration_ms ?? 1600,
      timestamp: new Date().toISOString(),
    };
    const nextLogs = [newEntry, ...logs];
    setStored(STORAGE_KEYS.LOGS, nextLogs);
    return { status: 200, data: { message: "Log saved", id: newEntry.id } };
  }

  if (path === "/logs" && method === "get") {
    const userId = params.get("user_id");
    const filtered = userId
      ? logs.filter((l) => l.user_id === userId)
      : logs;
    const sorted = [...filtered].sort(
      (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
    );
    return { status: 200, data: sorted };
  }

  // 3. GET /logs/stats
  if (path === "/logs/stats" && method === "get") {
    const userId = params.get("user_id") || currentUser.username;
    const period = params.get("period") || "7d";
    const now = new Date();
    const targetYear = Number(params.get("y")) || now.getFullYear();
    const targetMonth = Number(params.get("m")) || now.getMonth() + 1;
    const userLogs = logs.filter((l) => l.user_id === userId);
    const stats = {};

    if (period === "7d") {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = formatDayMonth(d);
        stats[key] = { date: key, drowsy: 0, deep_sleep: 0, staring: 0 };
      }
      userLogs.forEach((l) => {
        const key = formatDayMonth(new Date(l.timestamp));
        if (stats[key] && stats[key][l.event_type] !== undefined) {
          stats[key][l.event_type] += 1;
        }
      });
    } else if (period === "month") {
      const daysInMonth = new Date(targetYear, targetMonth, 0).getDate();
      for (let day = 1; day <= daysInMonth; day++) {
        const key = `${String(day).padStart(2, "0")}/${String(targetMonth).padStart(2, "0")}`;
        stats[key] = { date: key, drowsy: 0, deep_sleep: 0, staring: 0 };
      }
      userLogs.forEach((l) => {
        const d = new Date(l.timestamp);
        if (d.getFullYear() === targetYear && d.getMonth() + 1 === targetMonth) {
          const key = formatDayMonth(d);
          if (stats[key] && stats[key][l.event_type] !== undefined) {
            stats[key][l.event_type] += 1;
          }
        }
      });
    } else if (period === "year") {
      const monthNames = lang === "th" ? MONTHS_TH : MONTHS_EN;
      for (let m = 1; m <= 12; m++) {
        stats[m] = {
          date: monthNames[m - 1],
          month_index: m,
          drowsy: 0,
          deep_sleep: 0,
          staring: 0,
        };
      }
      userLogs.forEach((l) => {
        const d = new Date(l.timestamp);
        if (d.getFullYear() === targetYear) {
          const m = d.getMonth() + 1;
          if (stats[m] && stats[m][l.event_type] !== undefined) {
            stats[m][l.event_type] += 1;
          }
        }
      });
    }
    return { status: 200, data: Object.values(stats) };
  }

  // 4. Admin endpoints
  if (path === "/admin/stats" && method === "get") {
    const todayStr = new Date().toLocaleDateString("en-CA");
    const todayLogs = logs.filter(
      (l) => new Date(l.timestamp).toLocaleDateString("en-CA") === todayStr
    );
    return {
      status: 200,
      data: {
        total_users: users.filter((u) => u.role === "user").length,
        total_logs: logs.length,
        today_alerts: todayLogs.length,
        deep_sleep_today: todayLogs.filter((l) => l.event_type === "deep_sleep").length,
        staring_today: todayLogs.filter((l) => l.event_type === "staring").length,
      },
    };
  }

  if (path === "/admin/users" && method === "get") {
    return { status: 200, data: users };
  }

  if (path.startsWith("/admin/users/") && path.endsWith("/suspend") && method === "put") {
    const userId = path.split("/")[3];
    const nextUsers = users.map((u) =>
      u.id === userId ? { ...u, is_suspended: Boolean(body.is_suspended) } : u
    );
    setStored(STORAGE_KEYS.USERS, nextUsers);
    return { status: 200, data: { message: "Status updated" } };
  }

  if (path.startsWith("/admin/users/") && method === "delete") {
    const userId = path.split("/")[3];
    const target = users.find((u) => u.id === userId);
    const nextUsers = users.filter((u) => u.id !== userId);
    setStored(STORAGE_KEYS.USERS, nextUsers);
    if (target) {
      setStored(
        STORAGE_KEYS.LOGS,
        logs.filter((l) => l.user_id !== target.username)
      );
    }
    return { status: 200, data: { message: "User deleted" } };
  }

  if (path === "/admin/config" && method === "get") {
    return { status: 200, data: sysCfg };
  }

  if (path === "/admin/config" && method === "put") {
    const updated = { ...sysCfg, ...body, type: "ai_threshold" };
    setStored(STORAGE_KEYS.CONFIG, updated);
    return { status: 200, data: { message: "Saved", config: updated } };
  }

  if (path === "/admin/chart-data" && method === "get") {
    const period = params.get("period") || "7days";
    const now = new Date();
    const chart = {};

    if (period === "7days") {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = formatDayMonth(d);
        chart[key] = { name: key, drowsy: 0, deep_sleep: 0, staring: 0 };
      }
      logs.forEach((l) => {
        const key = formatDayMonth(new Date(l.timestamp));
        if (chart[key] && chart[key][l.event_type] !== undefined) {
          chart[key][l.event_type] += 1;
        }
      });
    } else if (period === "month") {
      const year = now.getFullYear();
      const month = now.getMonth() + 1;
      const numDays = new Date(year, month, 0).getDate();
      for (let day = 1; day <= numDays; day++) {
        const key = `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}`;
        chart[key] = { name: String(day), drowsy: 0, deep_sleep: 0, staring: 0 };
      }
      logs.forEach((l) => {
        const d = new Date(l.timestamp);
        if (d.getFullYear() === year && d.getMonth() + 1 === month) {
          const key = formatDayMonth(d);
          if (chart[key] && chart[key][l.event_type] !== undefined) {
            chart[key][l.event_type] += 1;
          }
        }
      });
    } else if (period === "year") {
      const year = now.getFullYear();
      const monthNames = lang === "th" ? MONTHS_TH : MONTHS_EN;
      for (let m = 1; m <= 12; m++) {
        chart[m] = {
          name: monthNames[m - 1],
          month_index: m,
          drowsy: 0,
          deep_sleep: 0,
          staring: 0,
        };
      }
      logs.forEach((l) => {
        const d = new Date(l.timestamp);
        if (d.getFullYear() === year) {
          const m = d.getMonth() + 1;
          if (chart[m] && chart[m][l.event_type] !== undefined) {
            chart[m][l.event_type] += 1;
          }
        }
      });
    }

    return { status: 200, data: Object.values(chart) };
  }

  return null;
}
