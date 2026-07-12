import type { Product } from "../types/product";
import ProductCard from "./ProductCard";

interface ProductRailProps {
  title: string;
  subtitle?: string;
  products: Product[];
  horizontal?: boolean;
  id?: string;
}

export default function ProductRail({ title, subtitle, products, horizontal = false, id }: ProductRailProps) {
  if (products.length === 0) return null;

  return (
    <section id={id} className="container-page scroll-mt-36 py-7">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-ink">{title}</h2>
          {subtitle ? <p className="mt-1 text-sm text-muted">{subtitle}</p> : null}
        </div>
      </div>
      <div className={horizontal ? "flex snap-x gap-3 overflow-x-auto pb-3" : "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6"}>
        {products.map((product) => (
          <div key={product.id} className={horizontal ? "w-[220px] shrink-0 snap-start sm:w-[235px]" : undefined}>
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  );
}
