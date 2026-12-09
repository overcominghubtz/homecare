import { COMPANY, COLORS } from "@/lib/brand";
// Shared brand + payment-method constants for the invoice templates
// (A4 PDF, A4 print page, thermal print page) — keep these three in sync
// by editing only here.

export const BRAND = {
  navy: COLORS.primary,
  blue: COLORS.primary,
  light: COLORS.light,
  line: COLORS.line,
  orange: COLORS.accent,
  cream: COLORS.light,
  gray: COLORS.gray,
  name: COMPANY.name,
  tagline: COMPANY.tagline,
  website: COMPANY.website,
  social: COMPANY.social,
  address: COMPANY.address,
  tigoPesaNumber: COMPANY.paymentNumber,
  tigoPesaAccountName: COMPANY.paymentAccountName,
  whatsapp: COMPANY.whatsapp,
} as const;

export const STATUS_LABELS: Record<string, string> = {
  PENDING: "UNPAID",
  PARTIAL: "PARTIALLY PAID",
  PAID: "PAID",
  OVERDUE: "OVERDUE",
  CANCELLED: "CANCELLED",
};

export const STATUS_COLORS: Record<string, string> = {
  PENDING: "#F58220",
  PARTIAL: "#F58220",
  PAID: "#16A34A",
  OVERDUE: "#DC2626",
  CANCELLED: "#6B7280",
};

export const STATUS_TINTS: Record<string, string> = {
  PENDING: "#FEF1E5",
  PARTIAL: "#FEF1E5",
  PAID: "#E3F5EA",
  OVERDUE: "#FDE8E8",
  CANCELLED: "#EEF0F4",
};

export function formatInvoiceDate(value: string): string {
  return new Intl.DateTimeFormat("en-TZ", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(value));
}

export function invoiceQrText(invoice: {
  document_number: string;
  total_amount: string;
}): string {
  return [
    COMPANY.name,
    `Invoice: ${invoice.document_number}`,
    `Amount: TZS ${invoice.total_amount}`,
    `Tigo Pesa Lipa Namba: ${BRAND.tigoPesaNumber}`,
    `Reference: ${invoice.document_number}`,
  ].join("\n");
}
