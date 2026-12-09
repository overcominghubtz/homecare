import { COMPANY } from "@/lib/brand";

const SIZE_MAP = {
  sm: "h-16 w-16",
  md: "h-28 w-28",
  lg: "h-36 w-36",
} as const;

export function BrandMark({ size = "md" }: { size?: keyof typeof SIZE_MAP }) {
  return (
    <span
      className={`relative inline-flex shrink-0 ${SIZE_MAP[size]} items-center justify-center overflow-hidden rounded-full bg-white shadow-xl shadow-brand-blue/25`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={COMPANY.logoMark} alt={COMPANY.name} className="h-full w-full object-contain" />
    </span>
  );
}
