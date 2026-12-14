"use client";

import { useState, type FormEvent } from "react";
import { Archive, Plus } from "lucide-react";
import { AdminModal } from "@/components/admin/AdminModal";

export interface AttributeItem {
  id: string;
  name: string;
  slug: string;
  type: string;
  values: Array<{
    id: string;
    value: string;
    slug: string;
    hexCode: string | null;
    archivedAt: string | null;
  }>;
}

export function AttributesClient({
  initialAttributes,
  canWrite,
  dbOffline,
}: {
  initialAttributes: AttributeItem[];
  canWrite: boolean;
  dbOffline: boolean;
}) {
  const [attributes, setAttributes] = useState(initialAttributes);
  const [attrModalOpen, setAttrModalOpen] = useState(false);
  const [valModalOpen, setValModalOpen] = useState(false);

  const [attrName, setAttrName] = useState("");
  const [attrType, setAttrType] = useState<"SELECT" | "COLOR_SWATCH" | "TEXT">("SELECT");
  const [selectedAttrId, setSelectedAttrId] = useState(initialAttributes[0]?.id ?? "");
  const [valText, setValText] = useState("");
  const [hexCode, setHexCode] = useState("#5B0A18");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const selectedParentAttr = attributes.find((a) => a.id === selectedAttrId);

  async function handleCreateAttribute(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/attributes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: attrName, type: attrType }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(json.error || "Failed to create attribute");
        return;
      }
      const created: AttributeItem = { ...json.attribute, values: [] };
      setAttributes((prev) => [...prev, created]);
      setSelectedAttrId(created.id);
      setAttrName("");
      setAttrModalOpen(false);
      setMessage(`Attribute "${created.name}" created.`);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddValue(e: FormEvent) {
    e.preventDefault();
    if (!selectedAttrId) return;
    setMessage(null);
    setSaving(true);
    try {
      const parent = attributes.find((a) => a.id === selectedAttrId);
      const res = await fetch("/api/admin/attributes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          attributeId: selectedAttrId,
          value: valText,
          hexCode: parent?.type === "COLOR_SWATCH" ? hexCode : null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(json.error || "Failed to add value");
        return;
      }
      setAttributes((prev) =>
        prev.map((a) =>
          a.id === selectedAttrId
            ? { ...a, values: [...a.values, { ...json.value, archivedAt: null }] }
            : a
        )
      );
      setValText("");
      setValModalOpen(false);
      setMessage(`Value "${json.value.value}" added.`);
    } finally {
      setSaving(false);
    }
  }

  async function handleArchiveValue(valueId: string) {
    const res = await fetch(`/api/admin/attributes?id=${encodeURIComponent(valueId)}`, {
      method: "DELETE",
    });
    if (!res.ok) return;
    setAttributes((prev) =>
      prev.map((a) => ({
        ...a,
        values: a.values.filter((v) => v.id !== valueId),
      }))
    );
    setMessage("Attribute value archived.");
  }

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
            Manage product sizes, colour swatches, fabrics, and fittings.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={dbOffline || attributes.length === 0}
              onClick={() => setValModalOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-primary-button px-5 text-sm font-semibold text-brand-button-text shadow-sm transition hover:opacity-90 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Value
            </button>
            <button
              type="button"
              disabled={dbOffline}
              onClick={() => setAttrModalOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-brand-primary bg-white px-4 text-sm font-semibold text-brand-primary transition hover:bg-brand-mint disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Attribute Group
            </button>
          </div>
        </div>
      )}

      <AdminModal
        open={attrModalOpen}
        onClose={() => setAttrModalOpen(false)}
        title="New Attribute Group"
        subtitle="Create a reusable product option group (e.g. Fabric Weight, Sleeve Length)."
      >
        <form onSubmit={handleCreateAttribute} className="space-y-4">
          <div>
            <label htmlFor="attr-name" className="block text-sm font-semibold text-brand-primary">
              Attribute Name *
            </label>
            <input
              id="attr-name"
              type="text"
              required
              value={attrName}
              onChange={(e) => setAttrName(e.target.value)}
              placeholder="e.g. Sleeve Length"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="attr-type" className="block text-sm font-semibold text-brand-primary">
              Display Type *
            </label>
            <select
              id="attr-type"
              value={attrType}
              onChange={(e) => setAttrType(e.target.value as "SELECT" | "COLOR_SWATCH" | "TEXT")}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
            >
              <option value="SELECT">Dropdown / Chips (Size, Material, Fitting)</option>
              <option value="COLOR_SWATCH">Colour Swatch (with HEX colour dot)</option>
              <option value="TEXT">Custom Text</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <button
              type="button"
              onClick={() => setAttrModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-brand-border bg-white px-5 text-sm font-semibold text-brand-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || dbOffline}
              className="min-h-[44px] rounded-xl bg-brand-primary-button px-6 text-sm font-semibold text-brand-button-text disabled:opacity-50"
            >
              {saving ? "Saving..." : "Create Attribute"}
            </button>
          </div>
        </form>
      </AdminModal>

      <AdminModal
        open={valModalOpen}
        onClose={() => setValModalOpen(false)}
        title="Add Attribute Value"
        subtitle="Add a new option (such as a size or colour) to an existing attribute group."
      >
        <form onSubmit={handleAddValue} className="space-y-4">
          <div>
            <label htmlFor="val-group" className="block text-sm font-semibold text-brand-primary">
              Attribute Group *
            </label>
            <select
              id="val-group"
              value={selectedAttrId}
              onChange={(e) => setSelectedAttrId(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
            >
              {attributes.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="val-label" className="block text-sm font-semibold text-brand-primary">
              Option Value *
            </label>
            <input
              id="val-label"
              type="text"
              required
              value={valText}
              onChange={(e) => setValText(e.target.value)}
              placeholder="e.g. 5XL or Teal Green"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 text-sm focus:border-brand-primary focus:outline-none"
            />
          </div>

          {selectedParentAttr?.type === "COLOR_SWATCH" && (
            <div>
              <label htmlFor="val-hex" className="block text-sm font-semibold text-brand-primary">
                Swatch Colour *
              </label>
              <div className="mt-1.5 flex items-center gap-3">
                <input
                  type="color"
                  aria-label="Pick swatch colour"
                  value={/^#[0-9A-Fa-f]{6}$/.test(hexCode) ? hexCode : "#5B0A18"}
                  onChange={(e) => setHexCode(e.target.value.toUpperCase())}
                  className="h-11 w-14 cursor-pointer rounded-xl border border-brand-border bg-white p-1"
                />
                <input
                  id="val-hex"
                  type="text"
                  value={hexCode}
                  onChange={(e) => setHexCode(e.target.value)}
                  placeholder="#5B0A18"
                  className="min-h-[44px] flex-1 rounded-xl border border-brand-border bg-brand-bg px-3.5 font-mono text-sm focus:border-brand-primary focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <button
              type="button"
              onClick={() => setValModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-brand-border bg-white px-5 text-sm font-semibold text-brand-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || dbOffline}
              className="min-h-[44px] rounded-xl bg-brand-primary-button px-6 text-sm font-semibold text-brand-button-text disabled:opacity-50"
            >
              {saving ? "Saving..." : "Add Value"}
            </button>
          </div>
        </form>
      </AdminModal>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {attributes.map((attr) => (
          <div key={attr.id} className="rounded-2xl border border-brand-border bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-base font-bold text-brand-primary">{attr.name}</h3>
                <p className="text-xs text-brand-muted">{attr.values.length} active options</p>
              </div>
              {canWrite && (
                <button
                  type="button"
                  disabled={dbOffline}
                  onClick={() => {
                    setSelectedAttrId(attr.id);
                    setValModalOpen(true);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-brand-border bg-brand-bg px-3 text-xs font-semibold text-brand-primary hover:bg-brand-mint disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add
                </button>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {attr.values.length === 0 ? (
                <p className="text-xs text-brand-muted">No values added yet.</p>
              ) : (
                attr.values.map((v) => (
                  <span
                    key={v.id}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-brand-border bg-brand-bg pl-3 pr-1 text-xs font-medium text-brand-primary"
                  >
                    {v.hexCode && (
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: v.hexCode }}
                      />
                    )}
                    {v.value}
                    {canWrite && (
                      <button
                        type="button"
                        disabled={dbOffline}
                        onClick={() => handleArchiveValue(v.id)}
                        aria-label={`Archive ${v.value}`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-brand-muted hover:bg-red-50 hover:text-red-700"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </span>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
