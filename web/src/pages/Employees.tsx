import { FormEvent, useEffect, useState } from "react";
import { api } from "../api";

type Emp = {
  id: number;
  pin: string;
  name: string;
  password: string;
  card: string;
  group_id: number;
  privilege: number;
  active: number;
};

const empty = {
  pin: "",
  name: "",
  password: "",
  card: "",
  group_id: 1,
  privilege: 0,
  active: 1,
};

export default function Employees() {
  const [items, setItems] = useState<Emp[]>([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const [modal, setModal] = useState<"create" | "edit" | null>(null);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState<number | null>(null);
  const [selected, setSelected] = useState<number[]>([]);

  async function load(search = q) {
    const res = await api<{ items: Emp[] }>(
      `/api/employees${search ? `?q=${encodeURIComponent(search)}` : ""}`
    );
    setItems(res.items);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);

  function openCreate() {
    setForm(empty);
    setEditId(null);
    setModal("create");
  }

  function openEdit(e: Emp) {
    setForm({
      pin: e.pin,
      name: e.name,
      password: e.password,
      card: e.card,
      group_id: e.group_id,
      privilege: e.privilege,
      active: e.active,
    });
    setEditId(e.id);
    setModal("edit");
  }

  async function save(ev: FormEvent) {
    ev.preventDefault();
    setError("");
    try {
      if (modal === "create") {
        await api("/api/employees", {
          method: "POST",
          body: JSON.stringify(form),
        });
      } else if (editId != null) {
        await api(`/api/employees/${editId}`, {
          method: "PUT",
          body: JSON.stringify(form),
        });
      }
      setModal(null);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function remove(id: number) {
    if (!confirm("Delete this employee?")) return;
    await api(`/api/employees/${id}`, { method: "DELETE" });
    await load();
  }

  async function bulkDelete() {
    if (!selected.length) return;
    if (!confirm(`Delete ${selected.length} employees?`)) return;
    await api("/api/employees/bulk-delete", {
      method: "POST",
      body: JSON.stringify({ ids: selected }),
    });
    setSelected([]);
    await load();
  }

  return (
    <>
      <div className="page-header">
        <h2>Employees</h2>
        <div className="toolbar">
          <input
            style={{ width: 180 }}
            placeholder="Search…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
          />
          <button className="secondary" onClick={() => load()}>
            Search
          </button>
          <button onClick={openCreate}>Add employee</button>
          <button className="danger" disabled={!selected.length} onClick={bulkDelete}>
            Delete selected
          </button>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="panel">
        <table>
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  checked={selected.length === items.length && items.length > 0}
                  onChange={(e) =>
                    setSelected(e.target.checked ? items.map((i) => i.id) : [])
                  }
                />
              </th>
              <th>PIN</th>
              <th>Name</th>
              <th>Card</th>
              <th>Privilege</th>
              <th>Group</th>
              <th>Active</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((e) => (
              <tr key={e.id}>
                <td>
                  <input
                    type="checkbox"
                    checked={selected.includes(e.id)}
                    onChange={(ev) =>
                      setSelected((s) =>
                        ev.target.checked
                          ? [...s, e.id]
                          : s.filter((id) => id !== e.id)
                      )
                    }
                  />
                </td>
                <td className="mono">{e.pin}</td>
                <td>{e.name || "—"}</td>
                <td className="mono">{e.card || "—"}</td>
                <td>{e.privilege}</td>
                <td>{e.group_id}</td>
                <td>
                  <span className={`badge ${e.active ? "ok" : "off"}`}>
                    {e.active ? "yes" : "no"}
                  </span>
                </td>
                <td>
                  <div className="toolbar">
                    <button className="secondary" onClick={() => openEdit(e)}>
                      Edit
                    </button>
                    <button className="danger" onClick={() => remove(e.id)}>
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={8} className="muted">
                  No employees yet
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <form
            className="modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={save}
          >
            <h3>{modal === "create" ? "Add employee" : "Edit employee"}</h3>
            <div className="form-grid">
              <div className="field">
                <label>PIN</label>
                <input
                  required
                  value={form.pin}
                  onChange={(e) => setForm({ ...form, pin: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Name</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Card</label>
                <input
                  value={form.card}
                  onChange={(e) => setForm({ ...form, card: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Password</label>
                <input
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Privilege</label>
                <input
                  type="number"
                  value={form.privilege}
                  onChange={(e) =>
                    setForm({ ...form, privilege: Number(e.target.value) })
                  }
                />
              </div>
              <div className="field">
                <label>Group</label>
                <input
                  type="number"
                  value={form.group_id}
                  onChange={(e) =>
                    setForm({ ...form, group_id: Number(e.target.value) })
                  }
                />
              </div>
              <div className="field">
                <label>Active</label>
                <select
                  value={form.active}
                  onChange={(e) =>
                    setForm({ ...form, active: Number(e.target.value) })
                  }
                >
                  <option value={1}>Yes</option>
                  <option value={0}>No</option>
                </select>
              </div>
            </div>
            {error && <p className="error">{error}</p>}
            <div className="modal-actions">
              <button type="button" className="secondary" onClick={() => setModal(null)}>
                Cancel
              </button>
              <button type="submit">Save</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
