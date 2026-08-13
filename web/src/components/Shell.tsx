import { NavLink, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "../api";
import { Button } from "./Button";
import Dashboard from "../pages/Dashboard";
import Employees from "../pages/Employees";
import Attendance from "../pages/Attendance";
import SubmitAttendance from "../pages/SubmitAttendance";
import Devices from "../pages/Devices";
import Settings from "../pages/Settings";
import Logs from "../pages/Logs";
import ImportExport from "../pages/ImportExport";
import Account from "../pages/Account";

type User = { id: number; username: string };

const NAV = [
  {
    title: "Monitor",
    items: [
      ["/", "Dashboard"],
      ["/logs", "Activity Logs"],
    ],
  },
  {
    title: "People",
    items: [
      ["/employees", "Employees"],
      ["/attendance/submit", "Submit punch"],
      ["/attendance", "Attendance"],
      ["/import-export", "Import / Export"],
    ],
  },
  {
    title: "Device",
    items: [
      ["/devices", "Devices"],
      ["/settings", "Settings"],
    ],
  },
  {
    title: "Account",
    items: [["/account", "Account"]],
  },
] as const;

export default function Shell({
  user,
  onLogout,
}: {
  user: User;
  onLogout: () => void;
}) {
  const navigate = useNavigate();
  const [ctx, setCtx] = useState<{ sn: string; http: string; pull: string } | null>(
    null
  );

  useEffect(() => {
    Promise.all([
      api<{ ok: boolean; http_port: number; pull_port: number }>("/api/health"),
      api<{ settings: Record<string, string> }>("/api/settings").catch(() => null),
    ]).then(([health, settings]) => {
      setCtx({
        sn: settings?.settings?.device_sn || "ZKMOCK001",
        http: String(health.http_port),
        pull: String(health.pull_port),
      });
    });
  }, []);

  async function logout() {
    await api("/api/logout", { method: "POST" });
    onLogout();
    navigate("/login");
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            ZKTeco <span>Mock</span>
          </div>
          <span className="brand-sub">signed in as {user.username}</span>
        </div>
        <nav className="nav">
          {NAV.map((section) => (
            <div className="nav-section" key={section.title}>
              <div className="nav-section-title">{section.title}</div>
              {section.items.map(([to, label]) => (
                <NavLink
                  key={to}
                  to={to}
                  end
                  className={({ isActive }) => (isActive ? "active" : undefined)}
                >
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <Button variant="secondary" block onClick={logout}>
            Log out
          </Button>
        </div>
      </aside>
      <div className="main-col">
        {ctx && (
          <div className="context-bar">
            <span>
              Virtual SN <span className="chip">{ctx.sn}</span>
            </span>
            <span>
              HTTP <span className="chip">:{ctx.http}</span>
            </span>
            <span>
              Pull TCP <span className="chip">:{ctx.pull}</span>
            </span>
          </div>
        )}
        <main className="main page-enter">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/employees" element={<Employees />} />
            <Route path="/attendance" element={<Attendance />} />
            <Route path="/attendance/submit" element={<SubmitAttendance />} />
            <Route path="/devices" element={<Devices />} />
            <Route path="/import-export" element={<ImportExport />} />
            <Route path="/logs" element={<Logs />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/account" element={<Account />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
