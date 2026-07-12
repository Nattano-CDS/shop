import { Heart } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { addToWishlist, removeFromWishlist } from "../lib/customer";
import { trackUserEvent } from "../lib/personalization";
import { formatPrice, formatUpdatedAgo, getCheapestOffer, normalizeImageUrl } from "../lib/products";
import { useCustomer } from "../lib/useCustomer";
import type { Product } from "../types/product";
import PlatformLogo from "./PlatformLogo";

export default function ProductCard({ product }: { product: Product }) {
  const navigate = useNavigate();
  const { isLoggedIn, wishlistIds } = useCustomer();
  const cheapest = getCheapestOffer(product);
  const offers = [...product.offers].filter((offer) => offer.price > 0).sort((a, b) => a.price - b.price);
  const fallbackImage = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80";
  const image = normalizeImageUrl(product.images[0] || cheapest?.imageUrl) || fallbackImage;
  const saved = wishlistIds.includes(product.id);
  const discount = cheapest?.originalPrice && cheapest.originalPrice > cheapest.price ? Math.round((1 - cheapest.price / cheapest.originalPrice) * 100) : cheapest?.discountPercent;
  const latestUpdate = offers.reduce((latest, offer) => Math.max(latest, new Date(offer.lastCheckedAt).getTime()), 0);

  const toggleWishlist = () => {
    if (!isLoggedIn) {
      navigate(`/login?redirect=${encodeURIComponent(window.location.pathname)}&wishlistProduct=${encodeURIComponent(product.id)}`);
      return;
    }
    if (saved) removeFromWishlist(product.id); else addToWishlist(product.id);
  };

  return (
    <article className="relative flex min-h-[234px] min-w-0 flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition hover:border-pink-200 hover:shadow-md">
      {discount ? <span className="absolute left-2 top-2 z-10 rounded bg-pink-500 px-1.5 py-1 text-[9px] font-black text-white">-{discount}%</span> : null}
      <button type="button" onClick={toggleWishlist} className={`absolute right-2 top-2 z-10 ${saved ? "text-pink-500" : "text-slate-400 hover:text-pink-500"}`} aria-label={saved ? "นำออกจากรายการโปรด" : "เพิ่มในรายการโปรด"}><Heart size={17} fill={saved ? "currentColor" : "none"} /></button>

      <Link
        to={`/product/${product.id}`}
        className="flex min-h-[128px] gap-2 px-3 pb-2 pt-7"
        onClick={() => trackUserEvent({ event_type: "product_viewed", product_id: product.id, category: product.category, brand: product.brand, price: cheapest?.price, metadata: { source: "product_card" } })}
      >
        <span className="flex w-[82px] shrink-0 items-center justify-center"><img src={image} alt={product.name} className="max-h-[98px] w-full object-contain" loading="lazy" decoding="async" onError={(event) => { event.currentTarget.src = fallbackImage; }} /></span>
        <span className="min-w-0 flex-1 pt-1">
          <span className="block truncate text-[11px] font-black uppercase text-slate-950">{product.brand}</span>
          <span className="mt-1 block line-clamp-3 min-h-[48px] text-[11px] leading-4 text-slate-800">{product.name}</span>
          {cheapest ? <span className="mt-1 flex flex-wrap items-baseline gap-1.5"><span className="text-[14px] font-black text-pink-500">{formatPrice(cheapest.price, cheapest.currency)}</span>{cheapest.originalPrice ? <span className="text-[9px] text-slate-400 line-through">{formatPrice(cheapest.originalPrice, cheapest.currency)}</span> : null}</span> : null}
        </span>
      </Link>

      <div className="mt-auto border-t border-slate-100 px-3 py-1.5">
        {offers.slice(0, 4).map((offer) => {
          const isCheapest = cheapest?.id === offer.id;
          return (
            <div key={offer.id} className={`flex min-h-[27px] items-center justify-between border-b border-slate-100 py-1 text-[10px] last:border-0 ${isCheapest ? "text-emerald-700" : "text-slate-800"}`}>
              <span className="flex min-w-0 items-center gap-1.5"><PlatformLogo platform={offer.platform} size="sm" /><span className="font-bold">{offer.platform}</span>{isCheapest ? <span className="truncate rounded-full bg-emerald-50 px-1.5 py-0.5 text-[8px] font-black">ราคาถูกที่สุด</span> : null}</span>
              <span className="ml-2 shrink-0 font-black">{formatPrice(offer.price, offer.currency)}</span>
            </div>
          );
        })}
      </div>
      <p className="border-t border-slate-100 px-3 py-2 text-center text-[9px] text-slate-500">{latestUpdate ? formatUpdatedAgo(new Date(latestUpdate).toISOString()) : "ยังไม่มีข้อมูลอัปเดต"}</p>
      <Link to={`/product/${product.id}`} className="mx-3 mb-3 rounded-lg bg-pink-50 py-2 text-center text-[11px] font-black text-pink-600 transition hover:bg-pink-500 hover:text-white" onClick={() => trackUserEvent({ event_type: "product_viewed", product_id: product.id, category: product.category, brand: product.brand, price: cheapest?.price, metadata: { source: "product_card_compare_button" } })}>เปรียบเทียบราคา</Link>
    </article>
  );
}
