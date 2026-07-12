import { ArrowRight, BadgeDollarSign } from "lucide-react";
import { Link } from "react-router-dom";
import { formatPrice, getCheapestOffer, normalizeImageUrl } from "../lib/products";
import type { Product } from "../types/product";

export default function BestPriceStrip({ products }: { products: Product[] }) {
  return (
    <section id="best-price" className="container-page scroll-mt-36 py-4">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-[20px] font-black text-slate-950"><span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-pink-500 to-pink-400 text-white shadow-sm"><BadgeDollarSign size={18} /></span>ราคาที่ดีที่สุดวันนี้</h2>
        <a href="#products" className="flex items-center gap-1 text-xs font-bold text-pink-500">ดูทั้งหมด <ArrowRight size={14} /></a>
      </div>
      <div className="flex snap-x gap-2.5 overflow-x-auto pb-1">
        {products.map((product) => {
          const offer = getCheapestOffer(product);
          if (!offer) return null;
          const discount = offer.originalPrice && offer.originalPrice > offer.price ? Math.round((1 - offer.price / offer.originalPrice) * 100) : offer.discountPercent;
          return (
            <Link key={product.id} to={`/product/${product.id}`} className="relative flex h-[104px] w-[240px] shrink-0 snap-start items-center gap-3 overflow-hidden rounded-xl border border-pink-100 bg-white px-3 shadow-sm transition before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-gradient-to-b before:from-pink-500 before:to-pink-400 hover:-translate-y-0.5 hover:border-pink-300 hover:shadow-md">
              <img src={normalizeImageUrl(product.images[0] || offer.imageUrl)} alt={product.name} className="h-[78px] w-[58px] shrink-0 object-contain" loading="lazy" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11px] font-black uppercase text-slate-950">{product.brand}</span>
                <span className="mt-1 block line-clamp-2 min-h-8 text-[11px] leading-4 text-slate-700">{product.name}</span>
                <span className="mt-1 flex items-center gap-2"><span className="text-[14px] font-black text-pink-500">{formatPrice(offer.price, offer.currency)}</span>{offer.originalPrice ? <span className="text-[10px] text-slate-400 line-through">{formatPrice(offer.originalPrice, offer.currency)}</span> : null}{discount ? <span className="rounded bg-pink-500 px-1.5 py-0.5 text-[9px] font-bold text-white">-{discount}%</span> : null}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
