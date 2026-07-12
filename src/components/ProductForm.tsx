import { FormEvent, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { makeId, normalizeImageUrl, platforms, slugify, splitTags, upsertProduct } from "../lib/products";
import { scrapeProductFromUrl } from "../lib/scraperApi";
import type { Offer, Platform, Product } from "../types/product";

interface ProductFormProps {
  product?: Product;
}

const emptyOffer = (): Offer => ({
  id: makeId("offer"),
  platform: "Central",
  productUrl: "",
  affiliateUrl: "",
  imageUrl: "",
  price: 0,
  originalPrice: undefined,
  discountPercent: undefined,
  sellerName: "",
  tags: [],
  lastCheckedAt: new Date().toISOString()
});

const inferBrandFromName = (value: string): string => {
  const upperPrefix = value.match(/^([A-Z0-9]+(?:\s+[A-Z0-9]+){0,3})\s+/)?.[1] ?? "";
  return upperPrefix.length >= 3 ? upperPrefix : "";
};

type CapturePayload = {
  name?: string;
  brand?: string;
  category?: string;
  description?: string;
  imageUrl?: string;
  productUrl?: string;
  affiliateUrl?: string;
  price?: number;
  originalPrice?: number;
  currency?: string;
  platform?: string;
  sellerName?: string;
  shopId?: string;
  itemId?: string;
};

const supportedPlatform = (value?: string): Platform => (value === "SaSa" || value === "Central" || value === "Shopee" ? value : "Central");

const decodeCapturePayload = (): CapturePayload | undefined => {
  if (typeof window === "undefined") return undefined;
  const raw = new URLSearchParams(window.location.search).get("capture");
  if (!raw) return undefined;
  try {
    const json = decodeURIComponent(escape(window.atob(raw)));
    return JSON.parse(json) as CapturePayload;
  } catch {
    return undefined;
  }
};

const makeCapturedOffer = (capture?: CapturePayload): Offer | undefined => {
  if (!capture?.productUrl || !capture.price) return undefined;
  return {
    ...emptyOffer(),
    id: makeId("offer"),
    platform: supportedPlatform(capture.platform),
    productUrl: capture.productUrl,
    affiliateUrl: capture.affiliateUrl || capture.productUrl,
    imageUrl: normalizeImageUrl(capture.imageUrl),
    price: capture.price,
    originalPrice: capture.originalPrice,
    currency: capture.currency || "THB",
    discountPercent: capture.originalPrice && capture.price ? Math.round(((capture.originalPrice - capture.price) / capture.originalPrice) * 100) : undefined,
    sellerName: capture.sellerName || capture.platform || "",
    shopId: capture.shopId,
    itemId: capture.itemId,
    tags: ["browser capture"],
    lastCheckedAt: new Date().toISOString()
  };
};

export default function ProductForm({ product }: ProductFormProps) {
  const navigate = useNavigate();
  const capture = useMemo(() => (product ? undefined : decodeCapturePayload()), [product]);
  const capturedOffer = useMemo(() => makeCapturedOffer(capture), [capture]);
  const [name, setName] = useState(product?.name ?? capture?.name ?? "");
  const [brand, setBrand] = useState(product?.brand ?? capture?.brand ?? (capture?.name ? inferBrandFromName(capture.name) : ""));
  const [category, setCategory] = useState(product?.category ?? capture?.category ?? "");
  const [description, setDescription] = useState(product?.description ?? capture?.description ?? "");
  const [descriptionHtml, setDescriptionHtml] = useState(product?.descriptionHtml ?? product?.description ?? capture?.description ?? "");
  const [imagesText, setImagesText] = useState((product?.images ?? (capture?.imageUrl ? [capture.imageUrl] : [])).join("\n"));
  const [tagsText, setTagsText] = useState((product?.tags ?? []).join(", "));
  const [offers, setOffers] = useState<Offer[]>(product?.offers.length ? product.offers : capturedOffer ? [capturedOffer] : [emptyOffer()]);
  const [scrapeUrl, setScrapeUrl] = useState(capture?.productUrl ?? "");
  const [scrapeStatus, setScrapeStatus] = useState(capture ? "เติมข้อมูลจาก Chrome extension แล้ว กรุณาตรวจสอบก่อนบันทึก" : "");
  const [isScraping, setIsScraping] = useState(false);

  const pageTitle = useMemo(() => (product ? "แก้ไขสินค้า" : "เพิ่มสินค้า"), [product]);

  const updateOffer = (id: string, changes: Partial<Offer>) => {
    setOffers((current) => current.map((offer) => (offer.id === id ? { ...offer, ...changes } : offer)));
  };

  const applyScrapedProduct = async () => {
    const url = scrapeUrl.trim();
    if (!url) {
      setScrapeStatus("กรุณาวาง URL สินค้าก่อนดึงข้อมูล");
      return;
    }
    setIsScraping(true);
    setScrapeStatus("กำลังดึงข้อมูลจาก backend...");
    try {
      const scraped = await scrapeProductFromUrl(url);
      const nextName = scraped.name || "";
      if (nextName) setName(nextName);
      if (scraped.brand) setBrand(scraped.brand);
      else if (nextName) setBrand(inferBrandFromName(nextName));
      if (scraped.category) setCategory(scraped.category);
      if (scraped.descriptionHtml) {
        setDescriptionHtml(scraped.descriptionHtml);
        setDescription(scraped.description || scraped.descriptionHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
      } else if (!product && scraped.name) {
        setDescriptionHtml("");
        setDescription("");
      }
      if (scraped.images?.length) {
        const nextImages = Array.from(new Set([...imagesText.split("\n").map(normalizeImageUrl).filter(Boolean), ...scraped.images.map(normalizeImageUrl).filter(Boolean)]));
        setImagesText(nextImages.join("\n"));
      }
      if (scraped.offer?.productUrl) {
        if (scraped.offer.productUrl !== url) setScrapeUrl(scraped.offer.productUrl);
        const nextOffer: Offer = {
          ...emptyOffer(),
          ...scraped.offer,
          id: makeId("offer"),
          affiliateUrl: scraped.offer.affiliateUrl ?? "",
          imageUrl: normalizeImageUrl(scraped.offer.imageUrl),
          price: scraped.offer.price ?? 0,
          originalPrice: scraped.offer.originalPrice,
          discountPercent: scraped.offer.discountPercent,
          sellerName: scraped.offer.sellerName ?? scraped.offer.platform,
          tags: scraped.offer.tags ?? ["ดึงข้อมูลอัตโนมัติ"],
          lastCheckedAt: scraped.offer.lastCheckedAt ?? new Date().toISOString()
        };
        setOffers((current) => {
          const hasEmptyOnly = current.length === 1 && !current[0].productUrl && current[0].price === 0;
          return hasEmptyOnly ? [nextOffer] : [nextOffer, ...current];
        });
      }
      setScrapeStatus(scraped.warning ? `ดึงข้อมูลบางส่วน: ${scraped.warning}` : "ดึงข้อมูลสำเร็จ กรุณาตรวจสอบข้อมูลก่อนบันทึก");
    } catch (error) {
      setScrapeStatus(error instanceof Error ? `ดึงข้อมูลไม่สำเร็จ: ${error.message}` : "ดึงข้อมูลไม่สำเร็จ");
    } finally {
      setIsScraping(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const now = new Date().toISOString();
    const id = product?.id ?? slugify(name);
    const cleanOffers = offers
      .filter((offer) => offer.platform && offer.productUrl && offer.price > 0)
      .map((offer) => ({
        ...offer,
        affiliateUrl: offer.affiliateUrl ?? "",
        imageUrl: normalizeImageUrl(offer.imageUrl) || undefined,
        originalPrice: offer.originalPrice || undefined,
        currency: offer.currency || "THB",
        availability: offer.availability || undefined,
        shopId: offer.shopId || undefined,
        itemId: offer.itemId || undefined,
        discountPercent: offer.discountPercent || undefined,
        sellerName: offer.sellerName?.trim() || undefined,
        lastCheckedAt: offer.lastCheckedAt || now
      }));

    const nextProduct: Product = {
      id,
      name,
      brand,
      category,
      description,
      descriptionHtml,
      images: imagesText.split("\n").map(normalizeImageUrl).filter(Boolean),
      tags: splitTags(tagsText),
      createdAt: product?.createdAt ?? now,
      updatedAt: now,
      offers: cleanOffers
    };

    upsertProduct(nextProduct);
    navigate("/admin");
  };

  return (
    <form onSubmit={submit} className="space-y-6 rounded-lg border border-line bg-white p-4 shadow-sm sm:p-6">
      <div>
        <h2 className="text-xl font-bold text-ink">{pageTitle}</h2>
        <p className="mt-1 text-sm text-muted">ข้อมูลสินค้าจะบันทึกไว้ใน localStorage สำหรับ MVP นี้</p>
      </div>

      <section className="rounded-lg border border-blue-100 bg-blue-50 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="flex-1">
            <label className="label" htmlFor="scrape-url">วาง URL สินค้าจาก Central / SaSa</label>
            <input
              id="scrape-url"
              className="field"
              value={scrapeUrl}
              onChange={(event) => setScrapeUrl(event.target.value)}
              placeholder="https://www.sasa.com/products/1001028"
            />
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button className="btn-primary" type="button" onClick={applyScrapedProduct} disabled={isScraping}>
              {isScraping ? "กำลังดึงข้อมูล..." : "ดึงข้อมูลสินค้า"}
            </button>
          </div>
        </div>
        <p className="mt-2 text-sm text-muted">
          Backend จะพยายามดึงชื่อสินค้า รูป ราคา และข้อมูลร้านค้าให้ก่อนบันทึก หากเว็บต้นทางบล็อกหรือไม่ส่งราคา ให้ตรวจและกรอกเพิ่มเอง
        </p>
        {scrapeStatus && <p className="mt-2 text-sm font-semibold text-primary">{scrapeStatus}</p>}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="label">ชื่อสินค้า</label>
          <input className="field" value={name} onChange={(event) => setName(event.target.value)} required />
        </div>
        <div>
          <label className="label">แบรนด์</label>
          <input className="field" value={brand} onChange={(event) => setBrand(event.target.value)} required />
        </div>
        <div>
          <label className="label">หมวดหมู่</label>
          <input className="field" value={category} onChange={(event) => setCategory(event.target.value)} required />
        </div>
        <div>
          <label className="label">แท็ก คั่นด้วยเครื่องหมายจุลภาค</label>
          <input className="field" value={tagsText} onChange={(event) => setTagsText(event.target.value)} placeholder="ร้านค้าทางการ, ราคาดีที่สุด" />
        </div>
      </div>

      <div>
        <label className="label">รายละเอียดสินค้า</label>
        <textarea
          className="field min-h-28"
          value={descriptionHtml}
          onChange={(event) => {
            setDescriptionHtml(event.target.value);
            setDescription(event.target.value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
          }}
          required
        />
        <p className="mt-1 text-xs text-muted">Mapping: longDescription = รายละเอียดสินค้า รองรับ HTML และจะแสดงใน PDP</p>
      </div>

      <div>
        <label className="label">URL รูปภาพ หนึ่งบรรทัดต่อหนึ่งรูป</label>
        <textarea className="field min-h-24" value={imagesText} onChange={(event) => setImagesText(event.target.value)} placeholder="https://..." />
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-ink">ข้อเสนอจากแพลตฟอร์ม</h3>
          <button className="btn-secondary" type="button" onClick={() => setOffers((current) => [...current, emptyOffer()])}>
            เพิ่มข้อเสนอ
          </button>
        </div>
        {offers.map((offer, index) => (
          <div key={offer.id} className="rounded-lg border border-line bg-slate-50 p-4">
            <div className="mb-4 flex items-center justify-between">
              <p className="font-semibold text-ink">ข้อเสนอที่ {index + 1}</p>
              {offers.length > 1 && (
                <button type="button" className="text-sm font-semibold text-red-600" onClick={() => setOffers((current) => current.filter((item) => item.id !== offer.id))}>
                  ลบ
                </button>
              )}
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="label">แพลตฟอร์ม</label>
                <select className="field" value={offer.platform} onChange={(event) => updateOffer(offer.id, { platform: event.target.value as Offer["platform"] })}>
                  {platforms.map((platform) => <option key={platform}>{platform}</option>)}
                </select>
              </div>
              <div>
                <label className="label">URL สินค้า</label>
                <input className="field" value={offer.productUrl} onChange={(event) => updateOffer(offer.id, { productUrl: event.target.value })} required />
              </div>
              <div>
                <label className="label">URL Affiliate</label>
                <input className="field" value={offer.affiliateUrl} onChange={(event) => updateOffer(offer.id, { affiliateUrl: event.target.value })} />
              </div>
              <div>
                <label className="label">Seller ID / Shop ID</label>
                <input className="field" value={offer.shopId ?? ""} onChange={(event) => updateOffer(offer.id, { shopId: event.target.value })} placeholder="Shopee shop_id" />
              </div>
              <div>
                <label className="label">Product ID / Item ID</label>
                <input className="field" value={offer.itemId ?? ""} onChange={(event) => updateOffer(offer.id, { itemId: event.target.value })} placeholder="Shopee item_id" />
              </div>
              <div>
                <label className="label">URL รูปภาพ</label>
                <input className="field" value={offer.imageUrl ?? ""} onChange={(event) => updateOffer(offer.id, { imageUrl: event.target.value })} />
              </div>
              <div>
                <label className="label">ราคา</label>
                <input className="field" type="number" min="0" value={offer.price || ""} onChange={(event) => updateOffer(offer.id, { price: Number(event.target.value) })} required />
              </div>
              <div>
                <label className="label">ราคาปกติ</label>
                <input className="field" type="number" min="0" value={offer.originalPrice ?? ""} onChange={(event) => updateOffer(offer.id, { originalPrice: Number(event.target.value) })} />
                <p className="mt-1 text-xs text-muted">Mapping: originalPrice = ราคาปกติ / ราคาก่อนลด</p>
              </div>
              <div>
                <label className="label">ส่วนลด %</label>
                <input className="field" type="number" min="0" value={offer.discountPercent ?? ""} onChange={(event) => updateOffer(offer.id, { discountPercent: Number(event.target.value) })} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" className="btn-secondary" onClick={() => navigate("/admin")}>ยกเลิก</button>
        <button className="btn-primary" type="submit">บันทึกสินค้า</button>
      </div>
    </form>
  );
}
