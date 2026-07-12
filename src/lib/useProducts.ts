import { useEffect, useState } from "react";
import { getProducts } from "./products";
import type { Product } from "../types/product";

export function useProducts(): Product[] {
  const [products, setProducts] = useState<Product[]>(() => getProducts());

  useEffect(() => {
    const refresh = () => setProducts(getProducts());
    window.addEventListener("storage", refresh);
    window.addEventListener("products-updated", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("products-updated", refresh);
    };
  }, []);

  return products;
}
