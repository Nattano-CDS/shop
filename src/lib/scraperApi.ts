import type { Offer, Platform } from "../types/product";

const API_BASE = ((import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env?.VITE_SCRAPER_API_URL) || "";

export interface ScrapedProductData {
  name?: string;
  brand?: string;
  category?: string;
  description?: string;
  descriptionHtml?: string;
  images?: string[];
  warning?: string;
  offer?: Partial<Offer> & {
    platform: Platform;
    productUrl: string;
    price?: number;
  };
}

export type LiveOffer = Offer & {
  scrapeStatus?: "success" | "partial" | "failed";
  scrapeError?: string;
};

async function postJson<T>(path: string, body: unknown): Promise<T> {
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    });
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      throw new Error("backend /api ยังไม่พร้อม กรุณา refresh หรือ restart dev server แล้วลองอีกครั้ง");
    }
    const payload = await response.json();
    if (!response.ok || !payload.ok) throw new Error(payload.error || "ไม่สามารถดึงข้อมูลได้");
    return payload.data as T;
  } catch (error) {
    if (error instanceof Error) throw new Error(error.message === "Failed to fetch" ? "ไม่พบ backend สำหรับดึงข้อมูล กรุณา restart dev server แล้วลองอีกครั้ง" : error.message);
    throw error;
  }
}

export function scrapeProductFromUrl(url: string): Promise<ScrapedProductData> {
  return postJson<ScrapedProductData>("/api/scrape-product", { url });
}

export function fetchLivePrices(offers: Offer[]): Promise<LiveOffer[]> {
  return postJson<LiveOffer[]>("/api/live-prices", { offers });
}
