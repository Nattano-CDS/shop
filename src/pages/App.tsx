import { ChevronLeft, ChevronRight, Clock3, Network, ShieldCheck, WalletCards } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Header from "../components/Header";
import BestPriceStrip from "../components/BestPriceStrip";
import HeroCarousel from "../components/HeroCarousel";
import ProductFilterBar, { type ProductSortKey } from "../components/ProductFilterBar";
import ProductGrid from "../components/ProductGrid";
import { getBestPriceToday, trackUserEvent } from "../lib/personalization";
import { getCheapestOffer } from "../lib/products";
import { useAutoLivePrices } from "../lib/useAutoLivePrices";
import { useProducts } from "../lib/useProducts";
import type { Platform, Product } from "../types/product";

const PAGE_SIZE = 24;

function discountFor(product: Product): number {
  const offer = getCheapestOffer(product);
  if (!offer) return 0;
  if (offer.originalPrice && offer.originalPrice > offer.price) return Math.round((1 - offer.price / offer.originalPrice) * 100);
  return offer.discountPercent || 0;
}

function latestUpdateFor(product: Product): number {
  return Math.max(new Date(product.updatedAt).getTime(), ...product.offers.map((offer) => new Date(offer.lastCheckedAt).getTime()));
}

export default function App() {
  const products = useProducts();
  useAutoLivePrices(products);
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("All");
  const [category, setCategory] = useState(searchParams.get("category") || "All");
  const [sort, setSort] = useState<ProductSortKey>("price-asc");
  const [page, setPage] = useState(1);
  const platform = searchParams.get("platform") as Platform | null;

  const brands = useMemo(() => Array.from(new Set(products.map((product) => product.brand).filter(Boolean))).sort(), [products]);
  const categories = useMemo(() => Array.from(new Set(products.map((product) => product.category).filter(Boolean))).sort(), [products]);

  useEffect(() => setCategory(searchParams.get("category") || "All"), [searchParams]);

  useEffect(() => {
    const query = search.trim();
    if (query.length < 2) return;
    const timeout = window.setTimeout(() => trackUserEvent({ event_type: "search_keyword", search_query: query, metadata: { source: "homepage_search" } }), 450);
    return () => window.clearTimeout(timeout);
  }, [search]);

  useEffect(() => setPage(1), [search, brand, category, sort, platform]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products
      .filter((product) => {
        const searchable = [product.id, product.name, product.brand, product.category, ...product.tags, ...product.offers.map((offer) => offer.itemId || "")];
        return (!query || searchable.some((value) => value.toLowerCase().includes(query)))
          && (brand === "All" || product.brand === brand)
          && (category === "All" || product.category === category)
          && (!platform || product.offers.some((offer) => offer.platform === platform));
      })
      .sort((a, b) => {
        if (sort === "price-desc") return (getCheapestOffer(b)?.price || 0) - (getCheapestOffer(a)?.price || 0);
        if (sort === "discount-asc") return discountFor(a) - discountFor(b);
        if (sort === "discount-desc") return discountFor(b) - discountFor(a);
        if (sort === "newest") return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        if (sort === "updated") return latestUpdateFor(b) - latestUpdateFor(a);
        return (getCheapestOffer(a)?.price ?? Infinity) - (getCheapestOffer(b)?.price ?? Infinity);
      })
      .slice(0, 100);
  }, [brand, category, platform, products, search, sort]);

  const bestPriceToday = useMemo(() => getBestPriceToday(products, 12), [products]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageProducts = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pageButtons = Array.from({ length: Math.min(5, pageCount) }, (_, index) => index + 1);

  return (
    <>
      <Header searchValue={search} onSearchChange={setSearch} />
      <main className="pb-10">
        <HeroCarousel />

        <BestPriceStrip products={bestPriceToday} />

        <section id="products" className="container-page scroll-mt-36 pb-3 pt-5">
          <div className="flex flex-wrap items-baseline gap-2"><h2 className="text-[20px] font-black text-slate-950">รายการสินค้า</h2><p className="text-sm font-semibold text-slate-700">(แสดง 100 รายการแรก)</p></div>

          <ProductFilterBar
            brands={brands}
            categories={categories}
            brand={brand}
            category={category}
            sort={sort}
            resultCount={filtered.length}
            onBrandChange={(value) => {
              setBrand(value);
              if (value !== "All") trackUserEvent({ event_type: "brand_viewed", brand: value, metadata: { source: "homepage_filter" } });
            }}
            onCategoryChange={(value) => {
              setCategory(value);
              if (value !== "All") trackUserEvent({ event_type: "category_viewed", category: value, metadata: { source: "homepage_filter" } });
            }}
            onSortChange={(value) => {
              setSort(value);
              if (value.startsWith("price")) trackUserEvent({ event_type: "price_range_clicked", metadata: { source: value } });
            }}
          />

          <ProductGrid products={pageProducts} />
          {pageCount > 1 ? <nav className="mt-4 flex items-center justify-center gap-2" aria-label="หน้าสินค้า"><button type="button" className="grid h-9 w-9 place-items-center rounded border border-slate-200 disabled:opacity-40" disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronLeft size={16} /></button>{pageButtons.map((number) => <button key={number} type="button" onClick={() => setPage(number)} className={`h-9 min-w-9 rounded border px-3 text-sm font-bold ${page === number ? "border-pink-500 bg-pink-500 text-white" : "border-slate-200 bg-white"}`}>{number}</button>)}{pageCount > 5 ? <span className="px-1">...</span> : null}{pageCount > 5 ? <button type="button" onClick={() => setPage(pageCount)} className="h-9 min-w-9 rounded border border-slate-200 px-3 text-sm font-bold">{pageCount}</button> : null}<button type="button" className="grid h-9 w-9 place-items-center rounded border border-slate-200 disabled:opacity-40" disabled={page === pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}><ChevronRight size={16} /></button></nav> : null}
        </section>

        <section className="mt-1 border-y border-slate-200 bg-white">
          <div className="container-page grid grid-cols-2 gap-4 py-4 lg:grid-cols-4">
            {[
              { icon: Clock3, title: "อัปเดตราคาทุกวัน", text: "เราตรวจสอบราคาให้คุณทุกวัน" },
              { icon: Network, title: "เปรียบเทียบจากหลายแพลตฟอร์ม", text: "Shopee, Lazada, Central และอื่นๆ" },
              { icon: ShieldCheck, title: "ปลอดภัย 100%", text: "ไม่เก็บข้อมูลส่วนตัวของคุณ" },
              { icon: WalletCards, title: "ใช้งานฟรี", text: "ไม่มีค่าใช้จ่ายใดๆ ทั้งสิ้น" }
            ].map(({ icon: Icon, title, text }) => <div key={title} className="flex items-center justify-center gap-3"><Icon size={22} className="shrink-0 text-blue-600" /><span><span className="block text-xs font-black text-slate-900">{title}</span><span className="mt-1 block text-[10px] text-slate-500">{text}</span></span></div>)}
          </div>
        </section>


        <section className="container-page pt-5">
          <div className="rounded-lg border border-slate-200 bg-white p-5 text-xs leading-6 text-slate-500">
            <p className="font-bold text-slate-800">เกี่ยวกับลิงก์ Affiliate</p>
            <p>PricePing อาจได้รับค่าคอมมิชชันเมื่อคุณซื้อสินค้าผ่านลิงก์ของเรา โดยไม่มีค่าใช้จ่ายเพิ่มสำหรับคุณ การจัดอันดับยึดความเกี่ยวข้องและความคุ้มค่าของผู้ใช้เป็นหลัก</p>
          </div>
        </section>
      </main>
    </>
  );
}
