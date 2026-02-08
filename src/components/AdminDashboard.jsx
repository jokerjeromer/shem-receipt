import { useState, useEffect } from "react";
import { collection, getDocs, updateDoc } from "firebase/firestore";
import { createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { db, auth } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { downloadReceiptPdf } from "../lib/receiptUtils";
import "./AdminDashboard.css";

const TABS = { receipts: "Receipts", users: "Manage users" };

export default function AdminDashboard() {
  const { userProfile, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("receipts");
  const [receipts, setReceipts] = useState([]);
  const [filterAgent, setFilterAgent] = useState("");
  const [loading, setLoading] = useState(true);
  const [createAgentOpen, setCreateAgentOpen] = useState(false);
  const [newAgentEmail, setNewAgentEmail] = useState("");
  const [newAgentPassword, setNewAgentPassword] = useState("");
  const [newAgentName, setNewAgentName] = useState("");
  const [createError, setCreateError] = useState("");
  const [createSuccess, setCreateSuccess] = useState("");
  const [loadError, setLoadError] = useState(null);
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [editUserOpen, setEditUserOpen] = useState(false);
  const [editUserId, setEditUserId] = useState("");
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState("agent");
  const [editError, setEditError] = useState("");
  const [editSuccess, setEditSuccess] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const snap = await getDocs(collection(db, "receipts"));
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const toSortKey = (v) => {
          if (v == null) return "";
          if (typeof v === "string") return v;
          if (typeof v?.toDate === "function") return v.toDate().toISOString();
          if (v?.seconds != null) return new Date(v.seconds * 1000).toISOString();
          return String(v);
        };
        list.sort((a, b) => toSortKey(b.date).localeCompare(toSortKey(a.date)));
        setReceipts(list);
      } catch (err) {
        setLoadError(err.message || "Failed to load receipts.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  useEffect(() => {
    async function loadUsers() {
      setUsersLoading(true);
      try {
        const snap = await getDocs(collection(db, "users"));
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
        setUsers(list);
      } catch (err) {
        console.error("Failed to load users", err);
      } finally {
        setUsersLoading(false);
      }
    }
    loadUsers();
  }, []);

  const agents = [...new Set(receipts.map((r) => r.agentName).filter(Boolean))].sort();
  const filtered = filterAgent
    ? receipts.filter((r) => r.agentName === filterAgent)
    : receipts;

  function formatDate(v) {
    if (v == null) return "—";
    if (typeof v === "string") return v;
    if (typeof v?.toDate === "function") return v.toDate().toISOString().slice(0, 10);
    if (v?.seconds != null) return new Date(v.seconds * 1000).toISOString().slice(0, 10);
    return String(v);
  }

  function openEditUser(u) {
    setEditUserId(u.id);
    setEditName(u.name || "");
    setEditRole(u.role || "agent");
    setEditError("");
    setEditSuccess("");
    setEditUserOpen(true);
  }

  async function handleSaveUser(e) {
    e.preventDefault();
    setEditError("");
    setEditSuccess("");
    if (!editUserId || !editName.trim()) {
      setEditError("Name is required.");
      return;
    }
    try {
      await updateDoc(doc(db, "users", editUserId), {
        name: editName.trim(),
        role: editRole === "admin" ? "admin" : "agent",
      });
      setEditSuccess("Saved.");
      setUsers((prev) =>
        prev.map((u) =>
          u.id === editUserId
            ? { ...u, name: editName.trim(), role: editRole === "admin" ? "admin" : "agent" }
            : u
        )
      );
    } catch (err) {
      setEditError(err.message || "Failed to save.");
    }
  }

  function exportCsv() {
    const headers = ["Receipt #", "Date", "Agent", "Customer Name", "Phone", "ID Number", "Brand", "Model", "IMEI", "Price (KES)"];
    const rows = filtered.map((r) => [
      r.receiptNumber || "",
      formatDate(r.date),
      r.agentName || "",
      r.customer?.name || "",
      r.customer?.phone || "",
      r.customer?.idNumber || "",
      r.device?.brand || "",
      r.device?.model || "",
      r.device?.imei || "",
      r.payment?.price != null ? String(r.payment.price) : "",
    ]);
    const csvContent = [headers.join(","), ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `receipts-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function handleCreateAgent(e) {
    e.preventDefault();
    setCreateError("");
    setCreateSuccess("");
    if (!newAgentEmail.trim() || !newAgentPassword.trim() || !newAgentName.trim()) {
      setCreateError("Fill all fields.");
      return;
    }
    try {
      const cred = await createUserWithEmailAndPassword(auth, newAgentEmail.trim(), newAgentPassword);
      await setDoc(doc(db, "users", cred.user.uid), {
        name: newAgentName.trim(),
        role: "agent",
      });
      setCreateSuccess("Agent created. Signing you out so they can use the account.");
      setNewAgentEmail("");
      setNewAgentPassword("");
      setNewAgentName("");
      setTimeout(() => {
        signOut(auth);
        window.location.href = "/";
      }, 2500);
    } catch (err) {
      setCreateError(err.message || "Failed to create agent.");
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-header">
        <h1>Admin Dashboard</h1>
        <div className="admin-header-actions">
          <span className="admin-role">Admin: {userProfile?.name}</span>
          <button type="button" onClick={() => setCreateAgentOpen(true)} className="btn-create-agent">
            Create Agent
          </button>
          <button type="button" onClick={logout} className="btn-logout">
            Log out
          </button>
        </div>
      </header>

      <div className="admin-tabs">
        {Object.entries(TABS).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`admin-tab ${activeTab === key ? "active" : ""}`}
            onClick={() => setActiveTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "receipts" && (
        <>
          <div className="admin-filters">
            <label>
              Filter by agent
              <select
                value={filterAgent}
                onChange={(e) => setFilterAgent(e.target.value)}
              >
                <option value="">All agents</option>
                {agents.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </label>
            <button type="button" onClick={exportCsv} className="btn-export-csv" disabled={filtered.length === 0}>
              Export CSV
            </button>
          </div>
          {loadError && (
            <p className="admin-loading admin-error">{loadError}</p>
          )}
          {loading ? (
            <p className="admin-loading">Loading receipts…</p>
          ) : !loadError ? (
            <div className="receipts-table-wrap">
              <table className="receipts-table">
                <thead>
                  <tr>
                    <th>Receipt #</th>
                    <th>Date</th>
                    <th>Agent</th>
                    <th>Customer</th>
                    <th>Device</th>
                    <th>Price (KES)</th>
                    <th>Download</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id}>
                      <td>{r.receiptNumber}</td>
                      <td>{formatDate(r.date)}</td>
                      <td>{r.agentName}</td>
                      <td>{r.customer?.name} — {r.customer?.phone}</td>
                      <td>{r.device?.brand} {r.device?.model} ({r.device?.imei})</td>
                      <td>{r.payment?.price != null ? Number(r.payment.price).toLocaleString() : "—"}</td>
                      <td>
                        <button type="button" onClick={() => downloadReceiptPdf(r)} className="btn-download">
                          PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <p className="admin-empty">No receipts found.</p>
              )}
            </div>
          ) : null}
        </>
      )}

      {activeTab === "users" && (
        <section className="admin-section">
          <h2>Manage users</h2>
          <p className="admin-section-hint">Edit name or role for any user. Changes apply when they next load the app.</p>
          {usersLoading ? (
            <p className="admin-loading">Loading users…</p>
          ) : (
            <div className="users-table-wrap">
              <table className="receipts-table users-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>{u.name || "—"}</td>
                      <td>{u.role || "—"}</td>
                      <td>
                        <button type="button" onClick={() => openEditUser(u)} className="btn-edit">
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {users.length === 0 && <p className="admin-empty">No users in Firestore.</p>}
            </div>
          )}
        </section>
      )}

      {editUserOpen && (
        <div className="modal-overlay" onClick={() => setEditUserOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Edit user</h2>
            <form onSubmit={handleSaveUser}>
              <label>
                Name
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Display name"
                />
              </label>
              <label>
                Role
                <select value={editRole} onChange={(e) => setEditRole(e.target.value)}>
                  <option value="agent">Agent</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              {editError && <p className="modal-error">{editError}</p>}
              {editSuccess && <p className="modal-success">{editSuccess}</p>}
              <div className="modal-actions">
                <button type="button" onClick={() => setEditUserOpen(false)}>Cancel</button>
                <button type="submit">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {createAgentOpen && (
        <div className="modal-overlay" onClick={() => setCreateAgentOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Create Agent</h2>
            <form onSubmit={handleCreateAgent}>
              <label>
                Email
                <input
                  type="email"
                  value={newAgentEmail}
                  onChange={(e) => setNewAgentEmail(e.target.value)}
                  placeholder="agent@example.com"
                />
              </label>
              <label>
                Temporary password
                <input
                  type="password"
                  value={newAgentPassword}
                  onChange={(e) => setNewAgentPassword(e.target.value)}
                  placeholder="Min 6 characters"
                />
              </label>
              <label>
                Display name
                <input
                  value={newAgentName}
                  onChange={(e) => setNewAgentName(e.target.value)}
                  placeholder="John Doe"
                />
              </label>
              {createError && <p className="modal-error">{createError}</p>}
              {createSuccess && <p className="modal-success">{createSuccess}</p>}
              <div className="modal-actions">
                <button type="button" onClick={() => setCreateAgentOpen(false)}>Cancel</button>
                <button type="submit">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
