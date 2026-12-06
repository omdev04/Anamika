"use client";

import { DataTable, type DataTableColumn } from "@/components/admin/DataTable";

export interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  gstin: string | null;
  orderCount: number;
  createdAt: string;
}

export function CustomersClient({ rows }: { rows: CustomerRow[] }) {
  const columns: DataTableColumn<CustomerRow>[] = [
    {
      key: "name",
      label: "Customer",
      render: (r) => (
        <div>
          <p className="font-semibold text-brand-primary">{r.name}</p>
          <p className="text-xs text-brand-muted">{r.email}</p>
        </div>
      ),
    },
    { key: "phone", label: "Phone", render: (r) => <span>{r.phone ?? "—"}</span> },
    { key: "gstin", label: "GSTIN", render: (r) => <span className="font-mono text-xs">{r.gstin ?? "—"}</span> },
    { key: "orders", label: "Orders", align: "right", render: (r) => <span>{r.orderCount}</span> },
    {
      key: "joined",
      label: "Joined",
      render: (r) => <span>{new Date(r.createdAt).toLocaleDateString("en-IN")}</span>,
    },
  ];

  return (
    <DataTable
      rows={rows}
      columns={columns}
      getRowKey={(r) => r.id}
      searchPlaceholder="Search customer name, email, or phone..."
      searchMatcher={(r, q) =>
        r.name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        (r.phone ?? "").toLowerCase().includes(q)
      }
      emptyMessage="No customers found."
    />
  );
}
