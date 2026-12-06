export const REPORT_TYPES = [
  "sales",
  "orders",
  "products",
  "inventory",
  "payments",
  "shipping",
  "bulk",
] as const;

export type ReportType = (typeof REPORT_TYPES)[number];

export interface ReportColumn {
  key: string;
  label: string;
}

export interface ReportSummaryMetric {
  label: string;
  value: string;
}

export interface ReportPayload {
  type: ReportType;
  title: string;
  generatedAt: string;
  summary: ReportSummaryMetric[];
  columns: ReportColumn[];
  rows: Array<Record<string, string | number | boolean | null>>;
}
