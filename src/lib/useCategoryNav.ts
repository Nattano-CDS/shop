import { useEffect, useState } from "react";
import {
  buildCategoryNavItems,
  CATEGORY_NAV_EVENT,
  getCategoryNavConfig,
  getVisibleCategoryNavItems,
  type CategoryNavConfig,
  type CategoryNavItem
} from "./categoryNav";
import type { Product } from "../types/product";

export function useCategoryNav(products: Product[]) {
  const [config, setConfig] = useState<CategoryNavConfig>(() => getCategoryNavConfig(buildCategoryNavItems(products)));

  useEffect(() => {
    const refresh = () => setConfig(getCategoryNavConfig(buildCategoryNavItems(products)));
    window.addEventListener("storage", refresh);
    window.addEventListener(CATEGORY_NAV_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(CATEGORY_NAV_EVENT, refresh);
    };
  }, [products]);

  const availableItems: CategoryNavItem[] = buildCategoryNavItems(products);
  const visibleItems: CategoryNavItem[] = getVisibleCategoryNavItems(products);

  return {
    availableItems,
    visibleItems,
    enabledIds: config.enabledIds
  };
}
