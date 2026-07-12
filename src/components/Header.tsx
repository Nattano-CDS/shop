import { Clock3, Heart, Menu, Search, Tag, UserRound } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCustomer } from "../lib/useCustomer";
import { useProducts } from "../lib/useProducts";

interface HeaderProps {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
}

const RECENT_SEARCH_KEY = "priceping_recent_searches";

function getRecentSearches(): string[] {
  try { return JSON.parse(window.localStorage.getItem(RECENT_SEARCH_KEY) || "[]") as string[]; } catch { return []; }
}

function saveRecentSearch(value: string): void {
  const query = value.trim();
  if (!query) return;
  window.localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify([query, ...getRecentSearches().filter((item) => item.toLowerCase() !== query.toLowerCase())].slice(0, 5)));
}

export default function Header({ searchValue = "", onSearchChange }: HeaderProps) {
  const navigate = useNavigate();
  const products = useProducts();
  const { isLoggedIn, wishlistIds } = useCustomer();
  const [searchOpen, setSearchOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => getRecentSearches());

  const suggestions = useMemo(() => {
    const query = searchValue.trim().toLowerCase();
    if (!query) return [];
    return products.filter((product) => [product.id, product.name, product.brand, product.category, ...product.tags, ...product.offers.map((offer) => offer.itemId || "")].some((value) => value.toLowerCase().includes(query))).slice(0, 6);
  }, [products, searchValue]);

  const submitSearch = (value = searchValue) => {
    const query = value.trim();
    if (!query) return;
    onSearchChange?.(query);
    saveRecentSearch(query);
    setRecentSearches(getRecentSearches());
    setSearchOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="container-page flex h-[72px] items-center gap-3 md:h-[92px] lg:gap-8">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <span className="grid h-9 w-9 rotate-[-6deg] place-items-center rounded-lg bg-pink-500 text-white shadow-sm"><Tag size={21} fill="currentColor" /></span>
          <span>
            <span className="block text-[25px] font-black leading-none tracking-tight text-black sm:text-[31px]">Price<span className="text-pink-500">Ping</span></span>
            <span className="mt-1 hidden text-[10px] font-bold text-slate-800 md:block">เปรียบเทียบราคาง่ายๆ ได้ราคาดีที่สุด</span>
          </span>
        </Link>

        <div className="relative min-w-0 flex-1 lg:ml-28 lg:max-w-[635px]">
          <form className="flex h-11 overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm focus-within:border-pink-400 focus-within:ring-2 focus-within:ring-pink-50 sm:h-12" onSubmit={(event) => { event.preventDefault(); submitSearch(); }}>
            <Search size={19} className="ml-4 mt-3 shrink-0 text-slate-400 sm:mt-3.5" />
            <input value={searchValue} onChange={(event) => onSearchChange?.(event.target.value)} onFocus={() => setSearchOpen(true)} className="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none" placeholder="ค้นหาสินค้า แบรนด์ รุ่น หรือวางลิงก์สินค้า Shopee, Lazada, Central..." aria-label="ค้นหาสินค้า" />
            <button type="submit" className="hidden w-[92px] bg-pink-500 text-sm font-bold text-white hover:bg-pink-600 sm:block">ค้นหา</button>
          </form>

          {searchOpen && (searchValue.trim() || recentSearches.length > 0) ? (
            <div className="absolute inset-x-0 top-[calc(100%+6px)] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl">
              {suggestions.length ? <div className="p-2"><p className="px-3 py-2 text-xs font-bold uppercase text-slate-400">สินค้าแนะนำ</p>{suggestions.map((product) => <button key={product.id} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => { submitSearch(product.name); navigate(`/product/${product.id}`); }} className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left hover:bg-slate-50"><img src={product.images[0]} alt="" className="h-10 w-10 rounded object-contain" /><span className="min-w-0"><span className="block truncate text-sm font-semibold">{product.name}</span><span className="block text-xs text-slate-500">{product.brand} · {product.category}</span></span></button>)}</div> : null}
              {recentSearches.length ? <div className="border-t border-slate-100 p-3"><p className="mb-2 text-xs font-bold uppercase text-slate-400">ค้นหาล่าสุด</p><div className="flex flex-wrap gap-2">{recentSearches.map((item) => <button key={item} type="button" onClick={() => submitSearch(item)} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs hover:bg-pink-50 hover:text-pink-600">{item}</button>)}</div></div> : null}
            </div>
          ) : null}
        </div>

        <nav className="ml-auto flex shrink-0 items-center gap-2 sm:gap-6 lg:gap-9">
          <Link to="/wishlist" className="relative flex flex-col items-center gap-1 text-[11px] font-semibold text-slate-800" aria-label="รายการโปรด"><Heart size={24} />{wishlistIds.length ? <span className="absolute -right-1 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-pink-500 px-1 text-[10px] font-bold text-white">{wishlistIds.length}</span> : null}<span className="hidden md:block">รายการโปรด</span></Link>
          <Link to="/#recently-viewed" className="hidden flex-col items-center gap-1 text-[11px] font-semibold text-slate-800 sm:flex"><Clock3 size={24} /><span className="hidden md:block">ดูล่าสุด</span></Link>
          <Link to={isLoggedIn ? "/wishlist" : "/login"} className="flex flex-col items-center gap-1 text-[11px] font-semibold text-slate-800"><UserRound size={24} /><span className="hidden md:block">{isLoggedIn ? "บัญชีของฉัน" : "เข้าสู่ระบบ"}</span></Link>
        </nav>
      </div>

      <nav className="border-t border-slate-200 bg-white">
        <div className="container-page flex h-[49px] items-center gap-7 overflow-x-auto text-[13px] font-bold text-slate-800">
          <a href="#products" className="flex shrink-0 items-center gap-2"><Menu size={19} /> หมวดหมู่ทั้งหมด <span className="text-slate-300">›</span></a>
          <a href="#best-price" className="shrink-0 hover:text-pink-600">🔥 ราคาที่ดีที่สุดวันนี้</a>
          <a href="#products" className="shrink-0 hover:text-pink-600">⚡ ราคาลดล่าสุด</a>
          <a href="#products" className="shrink-0 hover:text-pink-600">☆ แบรนด์ยอดนิยม</a>
          <a href="#products" className="shrink-0 hover:text-pink-600">🏷 สินค้ามาใหม่ <span className="ml-1 rounded bg-pink-500 px-1.5 py-0.5 text-[9px] text-white">NEW</span></a>
          <a href="#how-it-works" className="shrink-0 hover:text-pink-600">♙ วิธีใช้งาน</a>
          <Link to="/admin" className="ml-auto hidden shrink-0 rounded-lg bg-pink-500 px-5 py-3 text-white hover:bg-pink-600 xl:block">สำหรับร้านค้า / ติดต่อเรา</Link>
        </div>
      </nav>
    </header>
  );
}
