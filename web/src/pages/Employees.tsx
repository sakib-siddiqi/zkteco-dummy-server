import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/Button";
import { Field, Input, Select } from "../components/Field";
import { Badge } from "../components/Badge";
import { DataTable, EmptyState } from "../components/DataTable";
import { Modal } from "../components/Modal";
import { Alert } from "../components/Alert";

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
  const navigate = useNavigate();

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
    setError("");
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
    setError("");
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
    <div className="page-enter">
      <PageHeader
        title="Employees"
        description="Device user profiles shared across ADMS and Pull."
        actions={
          <>
            <Input
              style={{ width: 180 }}
              placeholder="Search PIN, name, card…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && load()}
            />
            <Button variant="secondary" onClick={() => load()}>
              Search
            </Button>
            <Button onClick={openCreate}>Add employee</Button>
            <Button
              variant="danger"
              disabled={!selected.length}
              onClick={bulkDelete}
            >
              Delete selected
            </Button>
          </>
        }
      />
      {error && !modal && <Alert>{error}</Alert>}
      <DataTable
        empty={
          items.length === 0 ? (
            <EmptyState
              title="No employees yet"
              description="Add one manually or import a CSV."
            />
          ) : null
        }
      >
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
                <Badge tone={e.active ? "ok" : "off"}>
                  {e.active ? "yes" : "no"}
                </Badge>
              </td>
              <td>
                <div className="toolbar">
                  <Button variant="secondary" size="sm" onClick={() => openEdit(e)}>
                    Edit
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      navigate(`/attendance/submit?pin=${encodeURIComponent(e.pin)}`)
                    }
                  >
                    Punch
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => remove(e.id)}>
                    Delete
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </DataTable>

      {modal && (
        <Modal
          title={modal === "create" ? "Add employee" : "Edit employee"}
          onClose={() => setModal(null)}
        >
          <form onSubmit={save}>
            <div className="form-grid">
              <Field label="PIN">
                <Input
                  required
                  value={form.pin}
                  onChange={(e) => setForm({ ...form, pin: e.target.value })}
                />
              </Field>
              <Field label="Name">
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </Field>
              <Field label="Card">
                <Input
                  value={form.card}
                  onChange={(e) => setForm({ ...form, card: e.target.value })}
                />
              </Field>
              <Field label="Password">
                <Input
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </Field>
              <Field label="Privilege">
                <Input
                  type="number"
                  value={form.privilege}
                  onChange={(e) =>
                    setForm({ ...form, privilege: Number(e.target.value) })
                  }
                />
              </Field>
              <Field label="Group">
                <Input
                  type="number"
                  value={form.group_id}
                  onChange={(e) =>
                    setForm({ ...form, group_id: Number(e.target.value) })
                  }
                />
              </Field>
              <Field label="Active">
                <Select
                  value={form.active}
                  onChange={(e) =>
                    setForm({ ...form, active: Number(e.target.value) })
                  }
                >
                  <option value={1}>Yes</option>
                  <option value={0}>No</option>
                </Select>
              </Field>
            </div>
            {error && <Alert>{error}</Alert>}
            <div className="modal-actions">
              <Button type="button" variant="secondary" onClick={() => setModal(null)}>
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
