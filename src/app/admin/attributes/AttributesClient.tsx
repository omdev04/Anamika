"use client";

import { useState, type FormEvent } from "react";
import { Archive, Plus } from "lucide-react";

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
  const [attrName, setAttrName] = useState("");
  const [attrType, setAttrType] = useState<"SELECT" | "COLOR_SWATCH" | "TEXT">("SELECT");
  const [selectedAttrId, setSelectedAttrId] = useState(initialAttributes[0]?.id ?? "");
  const [valText, setValText] = useState("");
  const [hexCode, setHexCode] = useState("#0B1F3A");
  const [message, setMessage] = useState<string | null>(null);

  async function handleCreateAttribute(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await fetch("/api/admin/attributes", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: attrName, type: attrType }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMessage(json.error || "Failed to create attribute");
      return;
    }
    const created: AttributeItem = { ...json.attribute, values: [] };
    setAttributes((prev) => [...prev, created]);
    setSelectedAttrId(created.id);
    setAttrName("");
    setMessage(`Attribute "${created.name}" created.`);
  }

  async function handleAddValue(e: FormEvent) {
    e.preventDefault();
    if (!selectedAttrId) return;
    setMessage(null);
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
    const json = await res.json();
    if (!res.ok) {
      setMessage(json.error || "Failed to add value");
      return;
    }
    setAttributes((prev) =>
      prev.map((a) =>
        a.id === selectedAttrId ? { ...a, values: [...a.values, { ...json.value, archivedAt: null }] } : a
      )
    );
    setValText("");
    setMessage(`Value "${json.value.value}" added.`);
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
    <div className="space-y-6">
      {message && (
        <div className="rounded-xl border border-brand-border bg-white px-4 py-3 text-sm text-brand-primary">
          {message}
        </div>
      )}

      {canWrite && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleCreateAttribute}
            className="rounded-2xl border border-brand-border bg-white p-5 space-y-3"
          >
            <h2 className="font-heading text-base font-bold text-brand-primary">
              Create Attribute
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={attrName}
                onChange={(e) => setAttrName(e.target.value)}
                placeholder="e.g. Fabric Weight"
                className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
              />
              <select
                value={attrType}
                onChange={(e) =>
                  setAttrType(e.target.value as "SELECT" | "COLOR_SWATCH" | "TEXT")
                }
                className="min-h-[44px] rounded-xl border border-brand-border bg-white px-3 text-sm"
              >
                <option value="SELECT">SELECT (Size/Material)</option>
                <option value="COLOR_SWATCH">COLOR_SWATCH</option>
                <option value="TEXT">TEXT</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={dbOffline}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Create Attribute
            </button>
          </form>

          <form
            onSubmit={handleAddValue}
            className="rounded-2xl border border-brand-border bg-white p-5 space-y-3"
          >
            <h2 className="font-heading text-base font-bold text-brand-primary">
              Add Attribute Value
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={selectedAttrId}
                onChange={(e) => setSelectedAttrId(e.target.value)}
                className="min-h-[44px] rounded-xl border border-brand-border bg-white px-3 text-sm"
              >
                {attributes.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={valText}
                onChange={(e) => setValText(e.target.value)}
                placeholder="Value (e.g. XL, Navy)"
                className="min-h-[44px] rounded-xl border border-brand-border px-3 text-sm"
              />
              <input
                type="text"
                value={hexCode}
                onChange={(e) => setHexCode(e.target.value)}
                placeholder="#0B1F3A"
                className="min-h-[44px] rounded-xl border border-brand-border px-3 font-mono text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={dbOffline || !selectedAttrId}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Add Value
            </button>
          </form>
        </div>
      )}

      {attributes.length === 0 ? (
        <div className="rounded-2xl border border-brand-border bg-white p-8 text-center text-sm text-brand-muted">
          No attributes configured yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {attributes.map((attr) => (
            <section
              key={attr.id}
              className="rounded-2xl border border-brand-border bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-bold text-brand-primary">{attr.name}</h3>
                <span className="rounded-full bg-brand-mint px-2.5 py-0.5 text-[11px] font-semibold text-brand-primary">
                  {attr.type}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {attr.values.map((val) => (
                  <span
                    key={val.id}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-brand-border bg-brand-bg pl-3 pr-1 text-xs font-medium"
                  >
                    {val.hexCode && (
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-brand-border"
                        style={{ backgroundColor: val.hexCode }}
                      />
                    )}
                    <span>{val.value}</span>
                    {canWrite && (
                      <button
                        type="button"
                        disabled={dbOffline}
                        aria-label={`Archive ${val.value}`}
                        onClick={() => handleArchiveValue(val.id)}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-brand-muted hover:text-red-600"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
