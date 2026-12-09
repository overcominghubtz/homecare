import { COMPANY } from "@/lib/brand";

const SIZE_MAP = {
  sm: "h-10 w-10",
  md: "h-14 w-14",
  lg: "h-16 w-16",
} as const;

export function BrandMark({ size = "md" }: { size?: keyof typeof SIZE_MAP }) {
  return (
    <span
      className={`relative inline-flex shrink-0 ${SIZE_MAP[size]} items-center justify-center overflow-hidden rounded-2xl bg-white p-1 shadow-lg shadow-brand-blue/20`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={COMPANY.logoMark} alt={COMPANY.name} className="h-full w-full object-contain" />
    </span>
  );
}
