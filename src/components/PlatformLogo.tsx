import type { Platform } from "../types/product";

const logoStyles: Record<Platform, string> = {
  Central: "border border-[#b5121b] bg-white text-[#b5121b] tracking-[0.08em]",
  SaSa: "bg-[#e6007e] text-white tracking-[0.08em]",
  Shopee: "bg-[#ee4d2d] text-white tracking-[0.04em]"
};

const logoText: Record<Platform, string> = {
  Central: "CENTRAL",
  SaSa: "SaSa",
  Shopee: "Shopee"
};

export default function PlatformLogo({ platform, size = "sm" }: { platform: Platform; size?: "sm" | "md" }) {
  const sizeClass = size === "md" ? "h-7 px-2.5 text-[11px]" : "h-5 px-1.5 text-[9px]";

  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded font-black leading-none ${sizeClass} ${logoStyles[platform]}`}>
      {logoText[platform]}
    </span>
  );
}
