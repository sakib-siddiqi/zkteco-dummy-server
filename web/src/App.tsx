import { NavLink, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "./api";
import SetupPage from "./pages/Setup";
import LoginPage from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Employees from "./pages/Employees";
import Attendance from "./pages/Attendance";
import Devices from "./pages/Devices";
import Settings from "./pages/Settings";
import Logs from "./pages/Logs";
import ImportExport from "./pages/ImportExport";
import Account from "./pages/Account";

type User = { id: number; username: string };

function Shell({
  user,
  onLogout,
}: {
  user: User;
  onLogout: () => void;
}) {
  const navigate = useNavigate();
  async function logout() {
    await api("/api/logout", { method: "POST" });
    onLogout();
    navigate("/login");
  }

  const links = [
    ["/", "Dashboard"],
    ["/employees", "Employees"],
    ["/attendance", "Attendance"],
    ["/devices", "Devices"],
    ["/import-export", "Import / Export"],
    ["/logs", "Activity Logs"],
    ["/settings", "Settings"],
    ["/account", "Account"],
  ] as const;

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          ZKTeco Mock
          <span>signed in as {user.username}</span>
        </div>
        <nav className="nav">
          {links.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) => (isActive ? "active" : undefined)}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div style={{ marginTop: "auto", padding: "0.65rem" }}>
          <button className="secondary" style={{ width: "100%" }} onClick={logout}>
            Log out
          </button>
        </div>
      </aside>
      <main className="main">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/employees" element={<Employees />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/devices" element={<Devices />} />
          <Route path="/import-export" element={<ImportExport />} />
          <Route path="/logs" element={<Logs />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/account" element={<Account />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  async function refresh() {
    const status = await api<{ configured: boolean }>("/api/setup/status");
    setConfigured(status.configured);
    if (status.configured) {
      try {
        const me = await api<{ user: User }>("/api/me");
        setUser(me.user);
      } catch {
        setUser(null);
      }
    } else {
      setUser(null);
    }
    setLoading(false);
  }

  useEffect(() => {
    refresh().catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="auth-page">
        <p className="muted">Loading…</p>
      </div>
    );
  }

  if (!configured) {
    return (
      <Routes>
        <Route
          path="*"
          element={
            <SetupPage
              onDone={(u) => {
                setConfigured(true);
                setUser(u);
              }}
            />
          }
        />
      </Routes>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route
          path="/login"
          element={<LoginPage onDone={(u) => setUser(u)} />}
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return <Shell user={user} onLogout={() => setUser(null)} />;
}
