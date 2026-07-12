import type { Product } from "../types/product";
import ProductCard from "./ProductCard";

export default function ProductGrid({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line bg-white p-8 text-center">
        <h2 className="text-lg font-bold text-ink">ไม่พบสินค้า</h2>
        <p className="mt-1 text-sm text-muted">ลองเปลี่ยนคำค้นหา หมวดหมู่ หรือแพลตฟอร์มใหม่อีกครั้ง</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
