import { sampleProducts } from "../data/sampleProducts";
import type { Offer, Platform, Product } from "../types/product";

const PRODUCTS_KEY = "pcah_products";
const ADMIN_SESSION_KEY = "pcah_admin_session";
const DATA_VERSION_KEY = "pcah_data_version";
const DATA_VERSION = "priceping-v2-shopee-capture";

export const platforms: Platform[] = ["Central", "SaSa", "Shopee"];

export function formatPrice(price: number, currency = "THB"): string {
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency,
    maximumFractionDigits: 0
  }).format(price);
}

export function getDealUrl(offer: Offer): string {
  return offer.affiliateUrl.trim() || offer.productUrl;
}

export function normalizeImageUrl(value?: string): string {
  if (!value) return "";
  const trimmed = value.trim();
  return (trimmed.startsWith("//") ? `https:${trimmed}` : trimmed).replace(/(\.(?:png|jpe?g|webp|gif))\/+(\?.*)?$/i, "$1$2");
}

export function getCheapestOffer(product: Product): Offer | undefined {
  return [...product.offers].sort((a, b) => a.price - b.price)[0];
}

export function formatUpdatedAgo(value: string): string {
  const diffMs = Date.now() - new Date(value).getTime();
  const minutes = Math.max(0, Math.round(diffMs / 60_000));
  if (minutes < 1) return "อัปเดตเมื่อสักครู่";
  if (minutes < 60) return `อัปเดต ${minutes} นาทีที่แล้ว`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `อัปเดต ${hours} ชั่วโมงที่แล้ว`;
  return `อัปเดต ${Math.round(hours / 24)} วันที่แล้ว`;
}

export function getProducts(): Product[] {
  if (typeof window === "undefined") return sampleProducts;

  const stored = window.localStorage.getItem(PRODUCTS_KEY);
  const version = window.localStorage.getItem(DATA_VERSION_KEY);
  if (!stored || version !== DATA_VERSION) {
    persistProducts(sampleProducts, false);
    window.localStorage.setItem(DATA_VERSION_KEY, DATA_VERSION);
    return sampleProducts;
  }

  try {
    const parsed = JSON.parse(stored) as Product[];
    return Array.isArray(parsed) ? parsed : sampleProducts;
  } catch {
    persistProducts(sampleProducts, false);
    return sampleProducts;
  }
}

function persistProducts(products: Product[], notify = true): void {
  window.localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
  window.localStorage.setItem(DATA_VERSION_KEY, DATA_VERSION);
  if (notify) window.dispatchEvent(new Event("products-updated"));
}

export function saveProducts(products: Product[]): void {
  persistProducts(products);
}

export function getProduct(id: string): Product | undefined {
  return getProducts().find((product) => product.id === id);
}

export function upsertProduct(product: Product): void {
  const products = getProducts();
  const exists = products.some((item) => item.id === product.id);
  const nextProducts = exists
    ? products.map((item) => (item.id === product.id ? product : item))
    : [product, ...products];
  saveProducts(nextProducts);
}

export function deleteProduct(id: string): void {
  saveProducts(getProducts().filter((product) => product.id !== id));
}

export function isAdminLoggedIn(): boolean {
  return window.localStorage.getItem(ADMIN_SESSION_KEY) === "true";
}

export function loginAdmin(username: string, password: string): boolean {
  const valid = username === "admin" && password === "admin123";
  if (valid) window.localStorage.setItem(ADMIN_SESSION_KEY, "true");
  return valid;
}

export function logoutAdmin(): void {
  window.localStorage.removeItem(ADMIN_SESSION_KEY);
}

export function makeId(prefix = "item"): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return slug || makeId("product");
}

export function splitTags(value: string): string[] {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}
