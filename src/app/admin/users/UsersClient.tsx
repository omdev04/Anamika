"use client";

import { useState, type FormEvent } from "react";
import { Archive, Pencil, UserPlus } from "lucide-react";
import { AdminModal } from "@/components/admin/AdminModal";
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
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StaffUserRow | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleCode, setRoleCode] = useState<RoleCode>("ORDER_OPERATOR");
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE" | "SUSPENDED">("ACTIVE");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function openCreateModal() {
    setEditing(null);
    setName("");
    setEmail("");
    setPassword("");
    setRoleCode("ORDER_OPERATOR");
    setStatus("ACTIVE");
    setModalOpen(true);
  }

  function openEditModal(row: StaffUserRow) {
    setEditing(row);
    setName(row.name);
    setEmail(row.email);
    setPassword("");
    setRoleCode((row.roles[0] as RoleCode) || "ORDER_OPERATOR");
    setStatus((row.status as "ACTIVE" | "INACTIVE" | "SUSPENDED") || "ACTIVE");
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      if (editing) {
        const res = await fetch("/api/admin/users", {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id: editing.id, roleCode, status }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setMessage(json.error || "Failed to update staff user");
          return;
        }
        setUsers((prev) =>
          prev.map((u) =>
            u.id === editing.id
              ? {
                  ...u,
                  status,
                  roles: [roleCode],
                  archivedAt: status === "ACTIVE" ? null : u.archivedAt,
                }
              : u
          )
        );
        setModalOpen(false);
        setMessage(`Updated ${editing.email}.`);
      } else {
        const res = await fetch("/api/admin/users", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name, email, password, roleCode }),
        });
        const json = await res.json().catch(() => ({}));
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
        setModalOpen(false);
        setMessage(`Staff user ${json.user.email} created.`);
      }
    } finally {
      setSaving(false);
    }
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
      label: "Actions",
      align: "right",
      render: (r) =>
        canWrite ? (
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              disabled={dbOffline}
              onClick={() => openEditModal(r)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3 text-xs font-semibold text-brand-primary hover:bg-brand-mint disabled:opacity-50"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </button>
            {!r.archivedAt && (
              <button
                type="button"
                disabled={dbOffline}
                onClick={() => handleArchive(r.id)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-brand-border bg-white px-3 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                Archive
              </button>
            )}
          </div>
        ) : (
          <span className="text-xs text-brand-muted">{r.archivedAt ? "Archived" : "—"}</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      {message && (
        <div className="rounded-xl border border-brand-border bg-white px-4 py-3 text-sm font-medium text-brand-primary">
          {message}
        </div>
      )}

      {canWrite && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-border bg-white px-5 py-4">
          <p className="text-sm text-brand-muted">
            Create staff accounts, assign RBAC roles, or deactivate inactive users.
          </p>
          <button
            type="button"
            disabled={dbOffline}
            onClick={openCreateModal}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-primary-button px-5 text-sm font-semibold text-brand-button-text shadow-sm transition hover:opacity-90 disabled:opacity-50"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Invite Staff User
          </button>
        </div>
      )}

      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Staff: ${editing.name}` : "Invite Staff User"}
        subtitle={
          editing
            ? "Update this staff member's access role or account status."
            : "Create a new staff login with role-based permissions."
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {!editing && (
            <>
              <div>
                <label htmlFor="staff-name" className="block text-sm font-semibold text-brand-primary">
                  Full Name *
                </label>
                <input
                  id="staff-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rajesh Sharma"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="staff-email" className="block text-sm font-semibold text-brand-primary">
                  Work Email *
                </label>
                <input
                  id="staff-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staff@anamikagarments.in"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="staff-pass" className="block text-sm font-semibold text-brand-primary">
                  Temporary Password *
                </label>
                <input
                  id="staff-pass"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="staff-role" className="block text-sm font-semibold text-brand-primary">
              Staff Role *
            </label>
            <select
              id="staff-role"
              value={roleCode}
              onChange={(e) => setRoleCode(e.target.value as RoleCode)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
            >
              {ALL_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>

          {editing && (
            <div>
              <label htmlFor="staff-status" className="block text-sm font-semibold text-brand-primary">
                Account Status
              </label>
              <select
                id="staff-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as "ACTIVE" | "INACTIVE" | "SUSPENDED")}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
                <option value="SUSPENDED">SUSPENDED</option>
              </select>
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-brand-border bg-white px-5 text-sm font-semibold text-brand-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || dbOffline}
              className="min-h-[44px] rounded-xl bg-brand-primary-button px-6 text-sm font-semibold text-brand-button-text disabled:opacity-50"
            >
              {saving ? "Saving..." : editing ? "Save Changes" : "Create Staff User"}
            </button>
          </div>
        </form>
      </AdminModal>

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
