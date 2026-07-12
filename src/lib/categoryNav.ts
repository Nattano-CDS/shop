import type { Platform, Product } from "../types/product";
import { platforms } from "./products";

const CATEGORY_NAV_KEY = "priceping_category_nav";
export const CATEGORY_NAV_EVENT = "category-nav-updated";

export type CategoryNavType = "all" | "category" | "platform";

export interface CategoryNavItem {
  id: string;
  label: string;
  type: CategoryNavType;
  count: number;
}

export interface CategoryNavConfig {
  enabledIds: string[];
}

const allItem: CategoryNavItem = {
  id: "all",
  label: "ดีลทั้งหมด",
  type: "all",
  count: 0
};

function itemId(type: CategoryNavType, label: string): string {
  return `${type}:${label}`;
}

function notifyCategoryNavUpdate(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(CATEGORY_NAV_EVENT));
}

export function getCategoryNavConfig(items: CategoryNavItem[] = []): CategoryNavConfig {
  if (typeof window === "undefined") return { enabledIds: items.map((item) => item.id) };

  const stored = window.localStorage.getItem(CATEGORY_NAV_KEY);
  if (!stored) return { enabledIds: items.map((item) => item.id) };

  try {
    const parsed = JSON.parse(stored) as CategoryNavConfig;
    return Array.isArray(parsed.enabledIds) ? parsed : { enabledIds: items.map((item) => item.id) };
  } catch {
    return { enabledIds: items.map((item) => item.id) };
  }
}

export function saveCategoryNavConfig(config: CategoryNavConfig): void {
  window.localStorage.setItem(CATEGORY_NAV_KEY, JSON.stringify(config));
  notifyCategoryNavUpdate();
}

export function buildCategoryNavItems(products: Product[]): CategoryNavItem[] {
  const productCount = products.length;
  const categories = Array.from(new Set(products.map((product) => product.category).filter(Boolean))).sort((a, b) => a.localeCompare(b, "th"));

  const categoryItems: CategoryNavItem[] = categories.map((category) => ({
    id: itemId("category", category),
    label: category,
    type: "category",
    count: products.filter((product) => product.category === category).length
  }));

  const platformItems: CategoryNavItem[] = platforms
    .map((platform) => ({
      id: itemId("platform", platform),
      label: platform,
      type: "platform" as const,
      count: products.filter((product) => product.offers.some((offer) => offer.platform === platform)).length
    }))
    .filter((item) => item.count > 0);

  return [{ ...allItem, count: productCount }, ...categoryItems, ...platformItems].filter((item) => item.count > 0);
}

export function getVisibleCategoryNavItems(products: Product[]): CategoryNavItem[] {
  const availableItems = buildCategoryNavItems(products);
  const config = getCategoryNavConfig(availableItems);
  return availableItems.filter((item) => config.enabledIds.includes(item.id));
}

export function navItemToUrl(item: CategoryNavItem): string {
  if (item.type === "all") return "/";
  if (item.type === "category") return `/?category=${encodeURIComponent(item.label)}`;
  return `/?platform=${encodeURIComponent(item.label as Platform)}`;
}

export { CATEGORY_NAV_KEY };
