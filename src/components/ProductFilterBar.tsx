import { SlidersHorizontal } from "lucide-react";

export type ProductSortKey = "price-asc" | "price-desc" | "discount-asc" | "discount-desc" | "newest" | "updated";

interface ProductFilterBarProps {
  brands: string[];
  categories: string[];
  brand: string;
  category: string;
  sort: ProductSortKey;
  resultCount: number;
  onBrandChange: (value: string) => void;
  onหมวดหมู่Change: (value: string) => void;
  onSortChange: (value: ProductSortKey) => void;
}

export default function ProductFilterBar(props: ProductFilterBarProps) {
  return (
    <div className="sticky top-[141px] z-30 mb-3 rounded-xl border border-slate-100 bg-white/95 px-3 py-3 shadow-sm backdrop-blur">
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-[220px_220px_225px_1fr] lg:items-end">
        <label><span className="mb-1.5 block text-[11px] font-semibold text-slate-800">แบรนด์</span><select className="field h-10" value={props.brand} onChange={(event) => props.onBrandChange(event.target.value)}><option value="All">เลือกแบรนด์</option>{props.brands.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label><span className="mb-1.5 block text-[11px] font-semibold text-slate-800">หมวดหมู่</span><select className="field h-10" value={props.category} onChange={(event) => props.onหมวดหมู่Change(event.target.value)}><option value="All">เลือกหมวดหมู่</option>{props.categories.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label><span className="mb-1.5 block text-[11px] font-semibold text-slate-800">เรียงตาม</span><select className="field h-10" value={props.sort} onChange={(event) => props.onSortChange(event.target.value as ProductSortKey)}><option value="price-asc">ราคาต่ำ - สูง</option><option value="price-desc">ราคาสูง - ต่ำ</option><option value="discount-asc">ส่วนลดต่ำ - สูง</option><option value="discount-desc">ส่วนลดสูง - ต่ำ</option><option value="newest">สินค้าใหม่ล่าสุด</option><option value="updated">อัปเดตล่าสุด</option></select></label>
        <button type="button" className="ml-auto hidden h-10 items-center gap-2 rounded-lg border border-pink-500 px-5 text-xs font-bold text-pink-500 hover:bg-pink-50 lg:flex"><SlidersHorizontal size={15} /> ตัวกรองเพิ่มเติม</button>
      </div>
    </div>
  );
}
