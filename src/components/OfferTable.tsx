import { BadgeCheck, ExternalLink } from "lucide-react";
import { formatPrice, formatUpdatedAgo, getCheapestOffer, getDealUrl } from "../lib/products";
import { trackUserEvent } from "../lib/personalization";
import type { LiveOffer } from "../lib/scraperApi";
import type { Product } from "../types/product";
import PlatformBadge from "./PlatformBadge";

interface OfferTableProps {
  product: Product;
  offers: LiveOffer[];
  liveStatus: string;
}

export default function OfferTable({ product, offers, liveStatus }: OfferTableProps) {
  const liveProduct = { ...product, offers };
  const cheapest = getCheapestOffer(liveProduct);

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-white">
      <div className="border-b border-line bg-blue-50 px-4 py-3 text-sm font-semibold text-primary">
        {liveStatus}
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-line text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left font-semibold text-ink">แพลตฟอร์ม</th>
              <th className="px-4 py-3 text-left font-semibold text-ink">ร้านค้า</th>
              <th className="px-4 py-3 text-left font-semibold text-ink">ราคา</th>
              <th className="px-4 py-3 text-left font-semibold text-ink">ราคาปกติ</th>
              <th className="px-4 py-3 text-left font-semibold text-ink">เช็กล่าสุด</th>
              <th className="px-4 py-3 text-left font-semibold text-ink">ดีล</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {[...offers].sort((a, b) => a.price - b.price).map((offer) => {
              const isCheapest = cheapest?.id === offer.id;
              return (
                <tr key={offer.id} className={isCheapest ? "bg-emerald-50" : "bg-white"}>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <PlatformBadge platform={offer.platform} />
                      {isCheapest && <span className="rounded bg-secondary px-2 py-0.5 text-xs font-bold text-white">ถูกที่สุด</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    <span className="flex items-center gap-1.5">
                      {offer.sellerName || "-"}
                      {offer.tags.some((tag) => /official|ร้านค้าทางการ/i.test(tag)) ? <BadgeCheck size={15} className="text-blue-500" aria-label="ร้านค้าทางการ" /> : null}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-bold text-secondary">
                    {formatPrice(offer.price, offer.currency)}
                    {offer.originalPrice && offer.originalPrice > offer.price ? <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">ประหยัด {formatPrice(offer.originalPrice - offer.price, offer.currency)}</p> : null}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted">
                    {offer.originalPrice ? <span className="line-through">{formatPrice(offer.originalPrice, offer.currency)}</span> : "-"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted">{formatUpdatedAgo(offer.lastCheckedAt)}</td>
                  <td className="px-4 py-3">
                    <a
                      href={getDealUrl(offer)}
                      target="_blank"
                      rel="sponsored nofollow noopener"
                    onClick={() => {
                      trackUserEvent({
                        event_type: "affiliate_outbound_click",
                        product_id: product.id,
                        offer_id: offer.id,
                        platform: offer.platform,
                        category: product.category,
                        brand: product.brand,
                        price: offer.price,
                        metadata: { source: "offer_table" }
                      });
                      trackUserEvent({
                        event_type: "platform_clicked",
                        product_id: product.id,
                        offer_id: offer.id,
                        platform: offer.platform,
                        category: product.category,
                        brand: product.brand,
                        price: offer.price,
                        metadata: { source: "offer_table" }
                      });
                    }}
                    className="btn-primary whitespace-nowrap"
                    >
                      ดูดีล <ExternalLink className="ml-1" size={15} />
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="border-t border-line bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
        ราคาอาจเปลี่ยนแปลงได้ กรุณาตรวจสอบราคาบนแพลตฟอร์มก่อนสั่งซื้อทุกครั้ง
      </p>
    </div>
  );
}
