import { Navigate, Route, Routes } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "./api";
import SetupPage from "./pages/Setup";
import LoginPage from "./pages/Login";
import Shell from "./components/Shell";
import { Spinner } from "./components/Alert";

type User = { id: number; username: string };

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
      <div className="loading-screen">
        <Spinner />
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
        <Route path="/login" element={<LoginPage onDone={(u) => setUser(u)} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return <Shell user={user} onLogout={() => setUser(null)} />;
}
