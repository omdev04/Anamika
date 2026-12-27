"use client";

import { useState, type FormEvent } from "react";
import { EnquiryStatus } from "@prisma/client";
import {
  Building2,
  Calendar,
  Eye,
  Mail,
  MapPin,
  MessageSquarePlus,
  Package,
  Phone,
  User,
} from "lucide-react";
import { AdminModal } from "@/components/admin/AdminModal";
import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";

export interface BulkEnquiryInternalNote {
  id: string;
  note: string;
  createdAt: string;
  authorName: string;
}

export interface BulkEnquiryRow {
  id: string;
  organisationName: string;
  contactName: string;
  email: string;
  phone: string;
  city: string | null;
  estimatedQty: number;
  productInterest: string;
  notes: string | null;
  status: EnquiryStatus;
  createdAt: string;
  updatedAt?: string;
  enquiryNotes: BulkEnquiryInternalNote[];
}

const ENQUIRY_STATUSES: EnquiryStatus[] = ["NEW", "IN_REVIEW", "QUOTED", "WON", "CLOSED"];

const STATUS_BADGE_CLASS: Record<EnquiryStatus, string> = {
  NEW: "bg-sky-50 text-sky-700 border-sky-200",
  IN_REVIEW: "bg-amber-50 text-amber-800 border-amber-200",
  QUOTED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  WON: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CLOSED: "bg-slate-100 text-slate-600 border-slate-200",
};

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function BulkEnquiriesClient({
  initialRows,
  canWrite,
  dbOffline,
}: {
  initialRows: BulkEnquiryRow[];
  canWrite: boolean;
  dbOffline: boolean;
}) {
  const [rows, setRows] = useState(initialRows);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [noteInput, setNoteInput] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const selectedEnquiry = rows.find((r) => r.id === selectedId) ?? null;

  async function handleStatusChange(id: string, status: EnquiryStatus) {
    setMessage(null);
    setUpdatingStatusId(id);
    try {
      const res = await fetch("/api/admin/bulk-enquiries", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) {
        setMessage("Failed to update enquiry status");
        return;
      }
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      setMessage(`Enquiry updated to ${status}.`);
    } finally {
      setUpdatingStatusId(null);
    }
  }

  async function handleAddNote(e: FormEvent) {
    e.preventDefault();
    if (!selectedEnquiry || !noteInput.trim() || !canWrite || dbOffline) return;

    setSavingNote(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/bulk-enquiries", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: selectedEnquiry.id,
          note: noteInput.trim(),
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        enquiry?: {
          status: EnquiryStatus;
          updatedAt?: string;
          enquiryNotes?: Array<{
            id: string;
            note: string;
            createdAt: string;
            author?: { name: string } | null;
          }>;
        };
      };

      if (!res.ok || !json.enquiry) {
        setMessage(json.error ?? "Failed to save note");
        return;
      }

      const mappedNotes: BulkEnquiryInternalNote[] = (json.enquiry.enquiryNotes ?? []).map(
        (n) => ({
          id: n.id,
          note: n.note,
          createdAt: n.createdAt,
          authorName: n.author?.name ?? "Admin",
        })
      );

      setRows((prev) =>
        prev.map((r) =>
          r.id === selectedEnquiry.id
            ? {
                ...r,
                updatedAt: json.enquiry?.updatedAt ?? r.updatedAt,
                enquiryNotes: mappedNotes,
              }
            : r
        )
      );
      setNoteInput("");
      setMessage("Follow-up note added.");
    } finally {
      setSavingNote(false);
    }
  }

  const filteredRows =
    statusFilter === "ALL" ? rows : rows.filter((r) => r.status === statusFilter);

  const columns: DataTableColumn<BulkEnquiryRow>[] = [
    {
      key: "org",
      label: "Organisation",
      render: (r) => (
        <div>
          <button
            type="button"
            onClick={() => setSelectedId(r.id)}
            className="text-left font-semibold text-brand-primary hover:text-brand-secondary hover:underline"
          >
            {r.organisationName}
          </button>
          <p className="text-xs text-brand-muted">
            {r.contactName} • {r.city ?? "India"}
          </p>
        </div>
      ),
    },
    {
      key: "contact",
      label: "Contact",
      render: (r) => (
        <div className="text-xs">
          <p>{r.email}</p>
          <p className="text-brand-muted">{r.phone}</p>
        </div>
      ),
    },
    {
      key: "qty",
      label: "Est. Qty",
      align: "right",
      render: (r) => <span className="font-semibold tabular-nums">{r.estimatedQty}</span>,
    },
    {
      key: "interest",
      label: "Products",
      render: (r) => (
        <div className="max-w-[220px]">
          <p className="truncate text-xs font-medium text-brand-text">{r.productInterest}</p>
          {r.notes && (
            <p className="mt-0.5 truncate text-[11px] text-brand-muted">{r.notes}</p>
          )}
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (r) =>
        canWrite ? (
          <select
            aria-label={`Status for ${r.organisationName}`}
            disabled={dbOffline || updatingStatusId === r.id}
            value={r.status}
            onChange={(e) => handleStatusChange(r.id, e.target.value as EnquiryStatus)}
            className="min-h-[40px] rounded-xl border border-brand-border bg-white px-2.5 text-xs font-semibold"
          >
            {ENQUIRY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        ) : (
          <span
            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE_CLASS[r.status]}`}
          >
            {r.status}
          </span>
        ),
    },
    {
      key: "actions",
      label: "Details",
      align: "right",
      render: (r) => (
        <button
          type="button"
          onClick={() => setSelectedId(r.id)}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-brand-border bg-brand-bg/60 px-3 text-xs font-semibold text-brand-primary transition hover:border-brand-primary/40 hover:bg-brand-mint"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>View</span>
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {message && (
        <div className="rounded-xl border border-brand-border bg-white px-4 py-3 text-sm text-brand-primary">
          {message}
        </div>
      )}

      <DataTable
        rows={filteredRows}
        columns={columns}
        getRowKey={(r) => r.id}
        onRowClick={(r) => setSelectedId(r.id)}
        searchPlaceholder="Search organisation, contact, city, or notes..."
        searchMatcher={(r, q) =>
          r.organisationName.toLowerCase().includes(q) ||
          r.contactName.toLowerCase().includes(q) ||
          (r.city ?? "").toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          r.phone.toLowerCase().includes(q) ||
          r.productInterest.toLowerCase().includes(q) ||
          (r.notes ?? "").toLowerCase().includes(q)
        }
        toolbarExtra={
          <div className="flex flex-wrap items-center gap-1.5">
            {["ALL", ...ENQUIRY_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[36px] rounded-xl border px-3 text-xs font-semibold transition ${
                  statusFilter === st
                    ? "border-brand-primary bg-brand-primary text-white"
                    : "border-brand-border bg-white text-brand-primary hover:bg-brand-bg"
                }`}
              >
                {st === "ALL" ? `All (${rows.length})` : st.replace("_", " ")}
              </button>
            ))}
          </div>
        }
        emptyMessage="No bulk enquiries found."
      />

      <AdminModal
        open={Boolean(selectedEnquiry)}
        onClose={() => {
          setSelectedId(null);
          setNoteInput("");
        }}
        title={selectedEnquiry?.organisationName ?? "Bulk Enquiry Details"}
        subtitle={
          selectedEnquiry
            ? `Submitted ${formatDate(selectedEnquiry.createdAt)} • Ref ${selectedEnquiry.id}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {selectedEnquiry && (
          <div className="space-y-5">
            {/* Status & Quick Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-border bg-brand-bg/60 p-4">
              <div className="flex items-center gap-2.5">
                <span
                  className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${STATUS_BADGE_CLASS[selectedEnquiry.status]}`}
                >
                  {selectedEnquiry.status.replace("_", " ")}
                </span>
                <span className="text-xs text-brand-muted">
                  Est.{" "}
                  <strong className="font-semibold text-brand-primary tabular-nums">
                    {selectedEnquiry.estimatedQty}
                  </strong>{" "}
                  garments
                </span>
              </div>

              {canWrite && (
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-brand-primary">
                  <span>Update Status:</span>
                  <select
                    disabled={dbOffline || updatingStatusId === selectedEnquiry.id}
                    value={selectedEnquiry.status}
                    onChange={(e) =>
                      handleStatusChange(selectedEnquiry.id, e.target.value as EnquiryStatus)
                    }
                    className="min-h-[38px] rounded-xl border border-brand-border bg-white px-3 text-xs font-semibold text-brand-primary"
                  >
                    {ENQUIRY_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            {/* Organisation & Contact Information */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-brand-border bg-white p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-muted">
                  <Building2 className="h-3.5 w-3.5 text-brand-secondary" aria-hidden="true" />
                  Organisation
                </p>
                <p className="mt-1 text-sm font-semibold text-brand-primary">
                  {selectedEnquiry.organisationName}
                </p>
              </div>

              <div className="rounded-xl border border-brand-border bg-white p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-muted">
                  <User className="h-3.5 w-3.5 text-brand-secondary" aria-hidden="true" />
                  Contact Person
                </p>
                <p className="mt-1 text-sm font-semibold text-brand-primary">
                  {selectedEnquiry.contactName}
                </p>
              </div>

              <div className="rounded-xl border border-brand-border bg-white p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-muted">
                  <Mail className="h-3.5 w-3.5 text-brand-secondary" aria-hidden="true" />
                  Email
                </p>
                <a
                  href={`mailto:${selectedEnquiry.email}`}
                  className="mt-1 block break-all text-sm font-medium text-brand-secondary hover:underline"
                >
                  {selectedEnquiry.email}
                </a>
              </div>

              <div className="rounded-xl border border-brand-border bg-white p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-muted">
                  <Phone className="h-3.5 w-3.5 text-brand-secondary" aria-hidden="true" />
                  Phone
                </p>
                <a
                  href={`tel:${selectedEnquiry.phone}`}
                  className="mt-1 block text-sm font-medium text-brand-secondary hover:underline"
                >
                  {selectedEnquiry.phone}
                </a>
              </div>

              <div className="rounded-xl border border-brand-border bg-white p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-muted">
                  <MapPin className="h-3.5 w-3.5 text-brand-secondary" aria-hidden="true" />
                  Delivery City
                </p>
                <p className="mt-1 text-sm font-medium text-brand-text">
                  {selectedEnquiry.city || "Not specified"}
                </p>
              </div>

              <div className="rounded-xl border border-brand-border bg-white p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-muted">
                  <Calendar className="h-3.5 w-3.5 text-brand-secondary" aria-hidden="true" />
                  Submitted On
                </p>
                <p className="mt-1 text-sm font-medium text-brand-text">
                  {formatDate(selectedEnquiry.createdAt)}
                </p>
              </div>
            </div>

            {/* Product Interest & Submitted Requirements */}
            <div className="space-y-3 rounded-2xl border border-brand-border bg-white p-4">
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-muted">
                  <Package className="h-3.5 w-3.5 text-brand-secondary" aria-hidden="true" />
                  Products Required
                </p>
                <p className="mt-1 text-sm font-semibold text-brand-primary">
                  {selectedEnquiry.productInterest}
                </p>
              </div>

              <div className="border-t border-brand-border pt-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-brand-muted">
                  Customer Message &amp; Customisation Notes
                </p>
                {selectedEnquiry.notes ? (
                  <p className="mt-1.5 whitespace-pre-line rounded-xl bg-brand-bg/70 p-3 text-sm leading-relaxed text-brand-text">
                    {selectedEnquiry.notes}
                  </p>
                ) : (
                  <p className="mt-1 text-xs italic text-brand-muted">
                    No additional customisation notes or message were provided.
                  </p>
                )}
              </div>
            </div>

            {/* Internal Team Follow-up Notes */}
            <div className="space-y-3 rounded-2xl border border-brand-border bg-white p-4">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wider text-brand-primary">
                  <MessageSquarePlus className="h-4 w-4 text-brand-secondary" aria-hidden="true" />
                  Internal Follow-up Notes ({selectedEnquiry.enquiryNotes.length})
                </h3>
              </div>

              {canWrite && (
                <form onSubmit={handleAddNote} className="space-y-2">
                  <textarea
                    rows={2}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    disabled={dbOffline || savingNote}
                    placeholder="Add quote details, call summary, or follow-up reminder..."
                    className="w-full rounded-xl border border-brand-border bg-brand-bg/40 px-3.5 py-2.5 text-sm text-brand-text focus:border-brand-secondary focus:bg-white focus:outline-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={dbOffline || savingNote || !noteInput.trim()}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-brand-primary px-4 font-heading text-xs font-semibold text-white transition hover:bg-brand-secondary disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {savingNote ? "Saving..." : "Save Note"}
                    </button>
                  </div>
                </form>
              )}

              {selectedEnquiry.enquiryNotes.length > 0 ? (
                <ul className="space-y-2 border-t border-brand-border pt-3">
                  {selectedEnquiry.enquiryNotes.map((note) => (
                    <li
                      key={note.id}
                      className="rounded-xl border border-brand-border/80 bg-brand-bg/50 px-3.5 py-2.5"
                    >
                      <p className="whitespace-pre-line text-sm text-brand-text">{note.note}</p>
                      <p className="mt-1 text-[11px] text-brand-muted">
                        {note.authorName} • {formatDate(note.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-brand-muted">No internal follow-up notes yet.</p>
              )}
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}
