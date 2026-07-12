import { useEffect, useRef } from "react";
import type { Product } from "../types/product";
import { fetchLivePrices } from "./scraperApi";
import { saveProducts } from "./products";

export function useAutoLivePrices(products: Product[]) {
  const lastRunRef = useRef(0);

  useEffect(() => {
    if (!products.length) return;
    const now = Date.now();
    if (now - lastRunRef.current < 5 * 60_000) return;

    const refreshableOffers = products.flatMap((product) => product.offers.filter((offer) => offer.platform !== "Shopee"));
    if (!refreshableOffers.length) return;

    let isMounted = true;
    lastRunRef.current = now;

    fetchLivePrices(refreshableOffers)
      .then((liveOffers) => {
        if (!isMounted) return;
        const successfulOffers = liveOffers.filter((offer) => offer.scrapeStatus === "success" || offer.scrapeStatus === "partial");
        if (!successfulOffers.length) return;

        const liveById = new Map(successfulOffers.map((offer) => [offer.id, offer]));
        const nextProducts = products.map((product) => ({
          ...product,
          offers: product.offers.map((offer) => liveById.get(offer.id) || offer)
        }));
        saveProducts(nextProducts);
      })
      .catch(() => {
        // Listing pages can keep cached prices if the live scraper is unavailable.
      });

    return () => {
      isMounted = false;
    };
  }, [products]);
}
