import { formatPrice } from "../lib/products";
import type { Offer } from "../types/product";
import PlatformBadge from "./PlatformBadge";

export default function PriceTag({ offer }: { offer: Offer }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2 py-1 shadow-sm">
      <PlatformBadge platform={offer.platform} />
      <span className="text-xs font-bold text-ink">{formatPrice(offer.price, offer.currency)}</span>
    </span>
  );
}
