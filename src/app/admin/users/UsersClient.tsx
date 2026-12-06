"use client";

import { useState, type FormEvent } from "react";
import { Archive, UserPlus } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";
import { ALL_ROLES, type RoleCode } from "@/modules/auth/rbac";

export interface StaffUserRow {
  id: string;
  name: string;
  email: string;
  status: string;
  roles: string[];
  archivedAt: string | null;
}

export function UsersClient({
  initialUsers,
  canWrite,
  dbOffline,
}: {
  initialUsers: StaffUserRow[];
  canWrite: boolean;
  dbOffline: boolean;
}) {
  const [users, setUsers] = useState(initialUsers);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleCode, setRoleCode] = useState<RoleCode>("ORDER_OPERATOR");
  const [message, setMessage] = useState<string | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, email, password, roleCode }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMessage(json.error || "Failed to create staff user");
      return;
    }
    setUsers((prev) => [
      {
        id: json.user.id,
        name: json.user.name,
        email: json.user.email,
        status: json.user.status,
        roles: [roleCode],
        archivedAt: null,
      },
      ...prev,
    ]);
    setName("");
    setEmail("");
    setPassword("");
    setMessage(`Staff user ${json.user.email} created.`);
  }

  async function handleArchive(id: string) {
    setMessage(null);
    const res = await fetch(`/api/admin/users?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMessage(json.error || "Failed to archive user");
      return;
    }
    setUsers((prev) =>
      prev.map((u) =>
        u.id === id ? { ...u, status: "INACTIVE", archivedAt: new Date().toISOString() } : u
      )
    );
    setMessage("Staff user archived and active sessions revoked.");
  }

  const columns: DataTableColumn<StaffUserRow>[] = [
    {
      key: "name",
      label: "Staff Member",
      render: (r) => (
        <div>
          <p className="font-semibold text-brand-primary">{r.name}</p>
          <p className="text-xs text-brand-muted">{r.email}</p>
        </div>
      ),
    },
    { key: "roles", label: "Roles", render: (r) => <span className="font-mono text-xs">{r.roles.join(", ")}</span> },
    { key: "status", label: "Status", render: (r) => <span>{r.status}</span> },
    {
      key: "action",
      label: "Action",
      align: "right",
      render: (r) =>
        canWrite && !r.archivedAt ? (
          <button
            type="button"
            disabled={dbOffline}
            onClick={() => handleArchive(r.id)}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-brand-border px-3 text-xs font-semibold text-brand-primary"
          >
            <Archive className="h-3.5 w-3.5" />
            Archive
          </button>
        ) : (
          <span className="text-xs text-brand-muted">{r.archivedAt ? "Archived" : "—"}</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      {message && (
        <div className="rounded-xl border border-brand-border bg-white px-4 py-3 text-sm text-brand-primary">
          {message}
        </div>
      )}

      {canWrite && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-brand-border bg-white p-5"
        >
          <h2 className="font-heading text-base font-bold text-brand-primary">
            Invite Staff User
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name"
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@anamikagarments.in"
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8-char password"
              className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
            />
            <select
              value={roleCode}
              onChange={(e) => setRoleCode(e.target.value as RoleCode)}
              className="min-h-[44px] rounded-xl border border-brand-border bg-white px-3 text-sm"
            >
              {ALL_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
          <div className="mt-4">
            <button
              type="submit"
              disabled={dbOffline}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text disabled:opacity-50"
            >
              <UserPlus className="h-4 w-4" />
              Create Staff User
            </button>
          </div>
        </form>
      )}

      <DataTable
        rows={users}
        columns={columns}
        getRowKey={(r) => r.id}
        searchPlaceholder="Search staff name or email..."
        searchMatcher={(r, q) =>
          r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q)
        }
        emptyMessage="No staff users found."
      />
    </div>
  );
}
