export function parseShopeeIds(url: string): { shopId: string; itemId: string } | undefined {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.toLowerCase().includes("shopee")) return undefined;
    const productPath = parsed.pathname.match(/\/product\/(\d+)\/(\d+)/);
    if (productPath) return { shopId: productPath[1], itemId: productPath[2] };
    const itemPath = parsed.pathname.match(/(?:^|[.-])i\.(\d+)\.(\d+)(?:$|[/?#])/);
    if (itemPath) return { shopId: itemPath[1], itemId: itemPath[2] };
    const shopId = parsed.searchParams.get("shopid") || parsed.searchParams.get("shop_id");
    const itemId = parsed.searchParams.get("itemid") || parsed.searchParams.get("item_id");
    return shopId && itemId ? { shopId, itemId } : undefined;
  } catch {
    return undefined;
  }
}

export function normalizeShopeeUrl(url: string): string {
  const ids = parseShopeeIds(url);
  if (!ids) return url.trim();
  return `https://shopee.co.th/i.${ids.shopId}.${ids.itemId}`;
}

export function getShopeeSlugName(url: string): string {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.toLowerCase().includes("shopee")) return "";
    const lastPath = decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() || "");
    return lastPath
      .replace(/-i\.\d+\.\d+.*$/i, "")
      .replace(/[-_]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  } catch {
    return "";
  }
}
