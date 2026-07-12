import type { Platform } from "../types/product";
import PlatformLogo from "./PlatformLogo";

const styles: Record<Platform, string> = {
  Central: "bg-slate-50 text-slate-800 border-slate-200",
  SaSa: "bg-pink-50 text-pink-700 border-pink-100",
  Shopee: "bg-orange-50 text-orange-700 border-orange-100"
};

export default function PlatformBadge({ platform }: { platform: Platform }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${styles[platform]}`}>
      <PlatformLogo platform={platform} />
    </span>
  );
}
