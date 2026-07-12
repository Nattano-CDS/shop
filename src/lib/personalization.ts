import { getCustomerSession } from "./customer";
import { getCheapestOffer } from "./products";
import type { Offer, Platform, Product } from "../types/product";

const EVENTS_KEY = "priceping_user_events";
const ANON_ID_KEY = "priceping_anonymous_user_id";
const CONSENT_KEY = "priceping_personalization_consent";
const SETTINGS_KEY = "priceping_personalization_settings";
export const PERSONALIZATION_EVENT = "priceping-personalization-updated";

export type UserEventType =
  | "product_viewed"
  | "search_keyword"
  | "category_viewed"
  | "brand_viewed"
  | "platform_clicked"
  | "affiliate_outbound_click"
  | "price_range_clicked"
  | "wishlist_save_product"
  | "product_time_spent";

export interface UserEvent {
  id: string;
  anonymous_user_id: string;
  user_id: string | null;
  event_type: UserEventType;
  product_id?: string | null;
  offer_id?: string | null;
  platform?: Platform | null;
  category?: string | null;
  brand?: string | null;
  search_query?: string | null;
  price?: number | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface PersonalizationSettings {
  enabled: boolean;
  anonymousTrackingEnabled: boolean;
  defaultRankingFallback: "lowest" | "newest" | "popular";
  maxPlatformBoost: number;
  maxCommissionBoost: number;
  weights: {
    relevance: number;
    userInterest: number;
    priceValue: number;
    popularity: number;
    freshness: number;
  };
}

const defaultSettings: PersonalizationSettings = {
  enabled: true,
  anonymousTrackingEnabled: true,
  defaultRankingFallback: "lowest",
  maxPlatformBoost: 0.25,
  maxCommissionBoost: 0.1,
  weights: {
    relevance: 0.35,
    userInterest: 0.25,
    priceValue: 0.2,
    popularity: 0.1,
    freshness: 0.1
  }
};

function notify(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(PERSONALIZATION_EVENT));
}

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return `${prefix}-${crypto.randomUUID()}`;
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function setCookie(name: string, value: string, days = 365): void {
  const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

function getCookie(name: string): string {
  const prefix = `${name}=`;
  return document.cookie
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(prefix))
    ?.slice(prefix.length) || "";
}

export function getAnonymousUserId(): string {
  if (typeof window === "undefined") return "";
  const existing = window.localStorage.getItem(ANON_ID_KEY) || decodeURIComponent(getCookie(ANON_ID_KEY));
  if (existing) return existing;
  const id = makeId("anon");
  window.localStorage.setItem(ANON_ID_KEY, id);
  setCookie(ANON_ID_KEY, id);
  return id;
}

export function getConsent(): "accepted" | "declined" | "unset" {
  if (typeof window === "undefined") return "unset";
  return (window.localStorage.getItem(CONSENT_KEY) as "accepted" | "declined" | null) || "unset";
}

export function setConsent(value: "accepted" | "declined"): void {
  window.localStorage.setItem(CONSENT_KEY, value);
  if (value === "accepted") getAnonymousUserId();
  notify();
}

export function getPersonalizationSettings(): PersonalizationSettings {
  if (typeof window === "undefined") return defaultSettings;
  try {
    const stored = window.localStorage.getItem(SETTINGS_KEY);
    if (!stored) return defaultSettings;
    const parsed = JSON.parse(stored) as Partial<PersonalizationSettings>;
    return {
      ...defaultSettings,
      ...parsed,
      weights: { ...defaultSettings.weights, ...parsed.weights }
    };
  } catch {
    return defaultSettings;
  }
}

export function savePersonalizationSettings(settings: PersonalizationSettings): void {
  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  notify();
}

export function getUserEvents(): UserEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(EVENTS_KEY) || "[]") as UserEvent[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUserEvents(events: UserEvent[]): void {
  window.localStorage.setItem(EVENTS_KEY, JSON.stringify(events.slice(-1200)));
  notify();
}

export function trackUserEvent(event: Omit<UserEvent, "id" | "anonymous_user_id" | "user_id" | "created_at" | "metadata"> & { metadata?: Record<string, unknown> }): void {
  if (typeof window === "undefined") return;
  const settings = getPersonalizationSettings();
  const session = getCustomerSession();
  if (!settings.enabled) return;
  if (!session && (!settings.anonymousTrackingEnabled || getConsent() !== "accepted")) return;

  const nextEvent: UserEvent = {
    id: makeId("evt"),
    anonymous_user_id: getAnonymousUserId(),
    user_id: session?.email || null,
    event_type: event.event_type,
    product_id: event.product_id ?? null,
    offer_id: event.offer_id ?? null,
    platform: event.platform ?? null,
    category: event.category ?? null,
    brand: event.brand ?? null,
    search_query: event.search_query ?? null,
    price: event.price ?? null,
    metadata: event.metadata || {},
    created_at: new Date().toISOString()
  };
  saveUserEvents([...getUserEvents(), nextEvent]);
}

export function mergeAnonymousEventsIntoUser(userId: string): void {
  const anonymousId = getAnonymousUserId();
  saveUserEvents(getUserEvents().map((event) => (event.anonymous_user_id === anonymousId ? { ...event, user_id: userId } : event)));
}

export function clearPersonalizationData(): void {
  window.localStorage.removeItem(EVENTS_KEY);
  window.localStorage.removeItem(CONSENT_KEY);
  notify();
}

function recencyWeight(date: string): number {
  const ageDays = Math.max(0, (Date.now() - new Date(date).getTime()) / 86_400_000);
  return Math.max(0.1, 1 - ageDays / 30);
}

function increment(map: Map<string, number>, key?: string | null, amount = 1): void {
  if (!key) return;
  map.set(key.toLowerCase(), (map.get(key.toLowerCase()) || 0) + amount);
}

function eventScope(events: UserEvent[]): UserEvent[] {
  const session = getCustomerSession();
  const anonymousId = getAnonymousUserId();
  return events.filter((event) => (session ? event.user_id === session.email || event.anonymous_user_id === anonymousId : event.anonymous_user_id === anonymousId));
}

function profileFromEvents(events: UserEvent[]) {
  const scoped = eventScope(events);
  const categories = new Map<string, number>();
  const brands = new Map<string, number>();
  const searches = new Map<string, number>();
  const platforms = new Map<string, number>();
  const products = new Map<string, number>();
  const prices: number[] = [];

  scoped.forEach((event) => {
    const weight = recencyWeight(event.created_at);
    increment(categories, event.category, event.event_type === "category_viewed" ? 2 * weight : weight);
    increment(brands, event.brand, event.event_type === "brand_viewed" ? 2 * weight : weight);
    increment(platforms, event.platform, event.event_type.includes("click") ? 2 * weight : weight);
    increment(products, event.product_id, event.event_type === "product_viewed" ? 2 * weight : weight);
    if (event.search_query) increment(searches, event.search_query, 2 * weight);
    if (typeof event.price === "number" && event.price > 0) prices.push(event.price);
  });

  return { scoped, categories, brands, searches, platforms, products, prices };
}

function mapScore(map: Map<string, number>, value?: string): number {
  if (!value || map.size === 0) return 0;
  const max = Math.max(...map.values());
  return Math.min(1, (map.get(value.toLowerCase()) || 0) / max);
}

function productMatchesSearch(product: Product, query: string): boolean {
  const q = query.toLowerCase();
  return [product.name, product.brand, product.category, ...product.tags].some((value) => value.toLowerCase().includes(q));
}

export function rankProducts(products: Product[], options: { search?: string; category?: string; platform?: "All" | Platform } = {}): Product[] {
  const settings = getPersonalizationSettings();
  const events = getUserEvents();
  const profile = profileFromEvents(events);
  const globalProductCounts = new Map<string, number>();
  events.forEach((event) => increment(globalProductCounts, event.product_id));
  const prices = products.map((product) => getCheapestOffer(product)?.price || 0).filter((price) => price > 0);
  const minPrice = prices.length ? Math.min(...prices) : 0;
  const maxPrice = prices.length ? Math.max(...prices) : 1;
  const preferredPrice = profile.prices.length ? profile.prices.reduce((sum, price) => sum + price, 0) / profile.prices.length : undefined;

  if (!settings.enabled) return products;

  return [...products]
    .map((product) => {
      const cheapest = getCheapestOffer(product);
      const categoryScore = mapScore(profile.categories, product.category);
      const brandScore = mapScore(profile.brands, product.brand);
      const searchScore = Math.max(...Array.from(profile.searches.keys()).map((query) => (productMatchesSearch(product, query) ? mapScore(profile.searches, query) : 0)), 0);
      const platformScore = cheapest ? Math.min(settings.maxPlatformBoost, mapScore(profile.platforms, cheapest.platform)) : 0;
      const recentlyViewedScore = mapScore(profile.products, product.id);
      const userInterestScore = Math.min(1, categoryScore * 0.28 + brandScore * 0.28 + searchScore * 0.24 + platformScore + recentlyViewedScore * 0.15);
      const query = options.search?.trim().toLowerCase() || "";
      const relevanceScore =
        (query && productMatchesSearch(product, query) ? 0.75 : 0) +
        (options.category && options.category !== "All" && product.category === options.category ? 0.15 : 0) +
        (options.platform && options.platform !== "All" && product.offers.some((offer) => offer.platform === options.platform) ? 0.1 : 0);
      const price = cheapest?.price || maxPrice;
      const lowPriceScore = maxPrice === minPrice ? 0.5 : 1 - (price - minPrice) / (maxPrice - minPrice);
      const preferredPriceScore = preferredPrice ? Math.max(0, 1 - Math.abs(price - preferredPrice) / Math.max(preferredPrice, 1)) : lowPriceScore;
      const priceValueScore = Math.min(1, lowPriceScore * 0.65 + preferredPriceScore * 0.35 + ((cheapest?.discountPercent || 0) / 100) * 0.25);
      const popularityScore = mapScore(globalProductCounts, product.id);
      const latestOfferTime = Math.max(...product.offers.map((offer) => new Date(offer.lastCheckedAt).getTime()), new Date(product.updatedAt).getTime());
      const freshnessScore = recencyWeight(new Date(latestOfferTime).toISOString());
      const personalized_score =
        Math.min(1, relevanceScore) * settings.weights.relevance +
        userInterestScore * settings.weights.userInterest +
        priceValueScore * settings.weights.priceValue +
        popularityScore * settings.weights.popularity +
        freshnessScore * settings.weights.freshness;
      return { product, personalized_score };
    })
    .sort((a, b) => b.personalized_score - a.personalized_score || (getCheapestOffer(a.product)?.price ?? Infinity) - (getCheapestOffer(b.product)?.price ?? Infinity))
    .map(({ product }) => product);
}

export function getRecentlyViewedProducts(products: Product[], limit = 6): Product[] {
  const seen = new Set<string>();
  return eventScope(getUserEvents())
    .filter((event) => event.event_type === "product_viewed" && event.product_id)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((event) => event.product_id as string)
    .filter((id) => {
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is Product => Boolean(product))
    .slice(0, limit);
}

export function getSimilarProducts(product: Product, products: Product[], limit = 6): Product[] {
  return rankProducts(products.filter((item) => item.id !== product.id && (item.category === product.category || item.brand === product.brand || item.tags.some((tag) => product.tags.includes(tag))))).slice(0, limit);
}

export function getBestPriceToday(products: Product[], limit = 6): Product[] {
  return [...products]
    .sort((a, b) => {
      const discountA = getCheapestOffer(a)?.discountPercent || 0;
      const discountB = getCheapestOffer(b)?.discountPercent || 0;
      return discountB - discountA || (getCheapestOffer(a)?.price ?? Infinity) - (getCheapestOffer(b)?.price ?? Infinity);
    })
    .slice(0, limit);
}
