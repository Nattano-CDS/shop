import type { Product } from "../types/product";
import { mergeAnonymousEventsIntoUser, trackUserEvent } from "./personalization";

const CUSTOMER_SESSION_KEY = "priceping_customer_session";
const WISHLIST_KEY = "priceping_wishlist";
const CUSTOMER_EVENT = "customer-updated";

export interface CustomerSession {
  name: string;
  email: string;
  createdAt: string;
}

function notifyCustomerUpdate(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(CUSTOMER_EVENT));
}

export function getCustomerSession(): CustomerSession | null {
  if (typeof window === "undefined") return null;
  const stored = window.localStorage.getItem(CUSTOMER_SESSION_KEY);
  if (!stored) return null;

  try {
    const parsed = JSON.parse(stored) as CustomerSession;
    return parsed.email ? parsed : null;
  } catch {
    return null;
  }
}

export function loginCustomer(email: string, name?: string): CustomerSession {
  const cleanEmail = email.trim().toLowerCase();
  const session: CustomerSession = {
    email: cleanEmail,
    name: name?.trim() || cleanEmail.split("@")[0] || "สมาชิก PricePing",
    createdAt: new Date().toISOString()
  };
  window.localStorage.setItem(CUSTOMER_SESSION_KEY, JSON.stringify(session));
  mergeAnonymousEventsIntoUser(session.email);
  notifyCustomerUpdate();
  return session;
}

export function logoutCustomer(): void {
  window.localStorage.removeItem(CUSTOMER_SESSION_KEY);
  notifyCustomerUpdate();
}

export function getWishlistIds(): string[] {
  if (typeof window === "undefined") return [];
  const stored = window.localStorage.getItem(WISHLIST_KEY);
  if (!stored) return [];

  try {
    const parsed = JSON.parse(stored) as string[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveWishlistIds(ids: string[]): void {
  window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(Array.from(new Set(ids))));
  notifyCustomerUpdate();
}

export function isInWishlist(productId: string): boolean {
  return getWishlistIds().includes(productId);
}

export function addToWishlist(productId: string): void {
  saveWishlistIds([productId, ...getWishlistIds()]);
  trackUserEvent({
    event_type: "wishlist_save_product",
    product_id: productId,
    metadata: { source: "wishlist" }
  });
}

export function removeFromWishlist(productId: string): void {
  saveWishlistIds(getWishlistIds().filter((id) => id !== productId));
}

export function getWishlistProducts(products: Product[]): Product[] {
  const wishlistIds = getWishlistIds();
  return wishlistIds
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is Product => Boolean(product));
}

export { CUSTOMER_EVENT };
