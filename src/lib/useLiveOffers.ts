import { useEffect, useState } from "react";
import type { Product } from "../types/product";
import { fetchLivePrices, type LiveOffer } from "./scraperApi";

export function useLiveOffers(product: Product | undefined) {
  const [offers, setOffers] = useState<LiveOffer[]>(product?.offers ?? []);
  const [status, setStatus] = useState("กำลังเช็กราคาล่าสุดจาก backend...");

  useEffect(() => {
    if (!product) return;

    let isMounted = true;
    setOffers(product.offers);
    setStatus("กำลังเช็กราคาล่าสุดจาก backend...");

    const liveScrapeOffers = product.offers.filter((offer) => offer.platform !== "Shopee");
    if (!liveScrapeOffers.length) {
      setStatus("ใช้ราคา Shopee จาก CSV ล่าสุดในระบบ");
      return () => {
        isMounted = false;
      };
    }

    fetchLivePrices(liveScrapeOffers)
      .then((liveOffers) => {
        if (!isMounted) return;
        const liveById = new Map(liveOffers.map((offer) => [offer.id, offer]));
        const mergedOffers = product.offers.map((offer) => liveById.get(offer.id) || offer);
        setOffers(mergedOffers);
        const successCount = liveOffers.filter((offer) => offer.scrapeStatus === "success").length;
        setStatus(successCount > 0 ? `อัปเดตราคาสดสำเร็จ ${successCount} แพลตฟอร์ม` : "ใช้ราคาที่บันทึกไว้ เนื่องจากเว็บต้นทางไม่ส่งข้อมูลราคา");
      })
      .catch(() => {
        if (!isMounted) return;
        setStatus("ใช้ราคาที่บันทึกไว้ เนื่องจาก backend live-scrape ไม่พร้อมใช้งาน");
      });

    return () => {
      isMounted = false;
    };
  }, [product]);

  return { offers, status };
}
