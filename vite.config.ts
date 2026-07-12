import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import type { IncomingMessage, ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";

function decodeHtml(value = "") {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&rsquo;/g, "'")
    .replace(/&lsquo;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function parseNumber(value?: string | number) {
  if (value == null) return undefined;
  const parsed = Number(String(value).replace(/[^\d.]/g, ""));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function normalizeShopifyMoney(value?: string | number) {
  const parsed = parseNumber(value);
  if (!parsed) return undefined;
  return parsed > 1000 && Number.isInteger(parsed) ? parsed / 100 : parsed;
}

function pickPlatform(url: string) {
  const hostname = new URL(url).hostname.toLowerCase();
  if (hostname.includes("central")) return "Central";
  if (hostname.includes("sasa")) return "SaSa";
  return "Central";
}

function titleCase(value: string) {
  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => (word.length <= 3 ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(" ");
}

function parseNameFromUrl(url: string) {
  const parsed = new URL(url);
  const lastPath = parsed.pathname.split("/").filter(Boolean).pop() || "";
  const withoutSku = lastPath
    .replace(/^(th|en)\//, "")
    .replace(/-?(mkp|gr)?cds\d+.*$/i, "")
    .replace(/-\d+$/g, "");
  return titleCase(decodeURIComponent(withoutSku));
}

function parseFallbackProduct(url: string, warning: string) {
  const parsed = new URL(url);
  const sku = parsed.searchParams.get("sku");
  const platform = pickPlatform(url);

  return {
    name: parseNameFromUrl(url),
    brand: "",
    category: "",
    description: sku
      ? `ดึงข้อมูลจาก URL ได้บางส่วน (${sku}) กรุณาตรวจสอบรายละเอียดและราคาก่อนบันทึก`
      : "ดึงข้อมูลจาก URL ได้บางส่วน กรุณาตรวจสอบรายละเอียดและราคาก่อนบันทึก",
    images: [],
    warning,
    offer: {
      platform,
      productUrl: url,
      affiliateUrl: "",
      imageUrl: "",
      price: undefined,
      originalPrice: undefined,
      discountPercent: undefined,
      sellerName: platform,
      tags: sku ? ["ดึงข้อมูลบางส่วน", sku] : ["ดึงข้อมูลบางส่วน"],
      lastCheckedAt: new Date().toISOString()
    }
  };
}

function parseShopeeIds(url: string) {
  const parsed = new URL(url);
  if (!parsed.hostname.toLowerCase().includes("shopee")) return undefined;

  const productPath = parsed.pathname.match(/\/product\/(\d+)\/(\d+)/);
  if (productPath) return { shopId: productPath[1], itemId: productPath[2] };

  const affiliateRedirectPath = parsed.pathname.match(/\/opaanlp\/(\d+)\/(\d+)/);
  if (affiliateRedirectPath) return { shopId: affiliateRedirectPath[1], itemId: affiliateRedirectPath[2] };

  const itemPath = parsed.pathname.match(/(?:^|[.-])i\.(\d+)\.(\d+)(?:$|[/?#])/);
  if (itemPath) return { shopId: itemPath[1], itemId: itemPath[2] };

  const shopId = parsed.searchParams.get("shopid") || parsed.searchParams.get("shop_id");
  const itemId = parsed.searchParams.get("itemid") || parsed.searchParams.get("item_id");
  return shopId && itemId ? { shopId, itemId } : undefined;
}

function isShopeeShortLink(url: string) {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return hostname === "s.shopee.co.th" || hostname === "shope.ee";
  } catch {
    return false;
  }
}

async function resolveShopeeInputUrl(url: string) {
  const trimmedUrl = url.trim();
  if (!isShopeeShortLink(trimmedUrl)) return trimmedUrl;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8_000);
  try {
    const response = await fetch(trimmedUrl, {
      redirect: "follow",
      headers: {
        accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "accept-language": "th-TH,th;q=0.9,en;q=0.8",
        "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36"
      },
      signal: controller.signal
    });
    return response.url || trimmedUrl;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      const timeoutError = new Error("Shopee short link resolve timeout");
      timeoutError.name = "SHORT_LINK_TIMEOUT";
      throw timeoutError;
    }
    const resolveError = new Error("ไม่สามารถเปิด Shopee affiliate short link เพื่อหา shop_id และ item_id ได้");
    resolveError.name = "SHORT_LINK_RESOLVE_FAILED";
    throw resolveError;
  } finally {
    clearTimeout(timeout);
  }
}

function assertShopeeIds(url: string) {
  const ids = parseShopeeIds(url);
  if (!ids) {
    const error = new Error("Invalid Shopee URL: ต้องมีรูปแบบ i.{shop_id}.{item_id}, /product/{shop_id}/{item_id} หรือ Shopee affiliate short link ที่ redirect ไปหน้าสินค้า");
    error.name = "INVALID_SHOPEE_URL";
    throw error;
  }
  return ids;
}

function buildShopeeApiUrl(url: string) {
  const ids = parseShopeeIds(url);
  if (!ids) return undefined;
  const apiUrl = new URL("https://shopee.co.th/api/v4/item/get");
  apiUrl.searchParams.set("itemid", ids.itemId);
  apiUrl.searchParams.set("shopid", ids.shopId);
  return apiUrl.toString();
}

function normalizeShopeeProductUrl(url: string) {
  const ids = parseShopeeIds(url);
  return ids ? `https://shopee.co.th/i.${ids.shopId}.${ids.itemId}` : url;
}

function parseShopeeNameFromUrl(url: string) {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.toLowerCase().includes("shopee")) return "";
    const pathName = decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() || "")
      .replace(/-i\.\d+\.\d+.*$/i, "")
      .replace(/^i\.\d+\.\d+.*$/i, "")
      .replace(/[-_]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return pathName;
  } catch {
    return "";
  }
}

function buildCentralApiUrl(url: string) {
  const parsed = new URL(url);
  if (!parsed.hostname.toLowerCase().includes("central.co.th")) return undefined;

  const parts = parsed.pathname.split("/").filter(Boolean);
  const lang = parts[0] === "en" ? "en" : "th";
  const slug = parts[1] || parts[0] || "";
  if (!slug) return undefined;

  const apiUrl = new URL(`https://www.central.co.th/${lang}/api/product`);
  apiUrl.searchParams.set("slug", slug);
  const sku = parsed.searchParams.get("sku");
  if (sku) apiUrl.searchParams.set("sku", sku);
  apiUrl.searchParams.set("lang", lang);
  apiUrl.searchParams.set("isCallStock", "false");
  return apiUrl.toString();
}

function walkJson(value: unknown, visitor: (key: string, value: unknown) => void, key = "") {
  visitor(key, value);
  if (Array.isArray(value)) {
    value.forEach((item) => walkJson(item, visitor, key));
    return;
  }
  if (value && typeof value === "object") {
    Object.entries(value as Record<string, unknown>).forEach(([childKey, childValue]) => walkJson(childValue, visitor, childKey));
  }
}

function normalizeKey(key: string) {
  return key.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function stripHtml(value: string) {
  return decodeHtml(value.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " ")).trim();
}

function readObjectRawString(value: unknown, preferredKeys: string[]) {
  if (typeof value === "string") return value.trim();
  if (!value || typeof value !== "object") return "";
  for (const key of preferredKeys) {
    const nextValue = getField(value, [key]);
    if (typeof nextValue === "string" && nextValue.trim()) return nextValue.trim();
  }
  return "";
}

function cleanProductName(value: string) {
  return stripHtml(value)
    .replace(/\s*\|.*$/i, "")
    .replace(/\s+-\s+(Central Online|CENTRAL|Sasa Global eShop).*$/i, "")
    .trim();
}

function getField(record: unknown, keys: string[]) {
  if (!record || typeof record !== "object") return undefined;
  const normalizedKeys = keys.map(normalizeKey);
  const entries = Object.entries(record as Record<string, unknown>);
  return entries.find(([key]) => normalizedKeys.includes(normalizeKey(key)))?.[1];
}

function objectContainsSku(value: unknown, sku: string) {
  if (!sku) return false;
  let found = false;
  walkJson(value, (_key, nextValue) => {
    if (found || (typeof nextValue !== "string" && typeof nextValue !== "number")) return;
    found = String(nextValue).toLowerCase() === sku.toLowerCase();
  });
  return found;
}

function directSkuMatches(value: unknown, sku: string) {
  if (!sku) return false;
  const directValue = getField(value, ["sku", "skuCode", "sku_code", "productSku", "product_sku", "configurableSku", "configurable_sku", "simpleSku", "simple_sku"]);
  return typeof directValue === "string" || typeof directValue === "number" ? String(directValue).toLowerCase() === sku.toLowerCase() : false;
}

function hasPromoText(value: unknown) {
  let found = false;
  walkJson(value, (_key, nextValue) => {
    if (found || typeof nextValue !== "string") return;
    found = /(promo|prelaunch|banner|campaign|mid\s*year|ลด\s*\d+|sale)/i.test(nextValue);
  });
  return found;
}

function findProductNode(json: unknown, sku = "") {
  let productNode: unknown;
  let bestScore = -1;
  walkJson(json, (_key, value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return;
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record).map(normalizeKey);
    let score = 0;
    if (directSkuMatches(value, sku)) score += 300;
    if (objectContainsSku(value, sku)) score += 100;
    if (keys.includes("slug")) score += 10;
    if (keys.includes("urlkey")) score += 10;
    if (keys.includes("longdescription")) score += 8;
    if (keys.includes("catbars")) score += 8;
    if (keys.includes("brand")) score += 6;
    if (keys.includes("sku")) score += 5;
    if (keys.includes("name") || keys.includes("productname")) score += 4;
    if (keys.some((key) => ["saleprice", "specialprice", "sellingprice", "currentprice", "price"].includes(key))) score += 4;
    if (keys.some((key) => ["originalprice", "regularprice", "normalprice", "listprice", "retailprice"].includes(key))) score += 4;
    if (keys.some((key) => key.includes("image") || key.includes("media"))) score += 2;
    if (hasPromoText(value)) score -= 30;
    if (score > bestScore) {
      bestScore = score;
      productNode = value;
    }
  });
  return productNode || json;
}

function findString(json: unknown, keys: string[]) {
  let result = "";
  const wanted = keys.map(normalizeKey);
  walkJson(json, (key, value) => {
    if (result || typeof value !== "string") return;
    if (wanted.includes(normalizeKey(key)) && value.trim()) result = stripHtml(value);
  });
  return result;
}

function readObjectString(value: unknown, preferredKeys: string[]) {
  if (typeof value === "string") return stripHtml(value);
  if (!value || typeof value !== "object") return "";

  const record = value as Record<string, unknown>;
  for (const key of preferredKeys) {
    const nextValue = getField(record, [key]);
    if (typeof nextValue === "string" && nextValue.trim()) return stripHtml(nextValue);
  }
  return "";
}

function findDirectString(record: unknown, keys: string[]) {
  const value = getField(record, keys);
  if (typeof value === "string") return stripHtml(value);
  return readObjectString(value, ["name", "label", "title", "categoryName", "displayName", "value"]);
}

function findDeepRawString(record: unknown, keys: string[]) {
  let result = "";
  const wanted = keys.map(normalizeKey);
  walkJson(record, (key, value) => {
    if (result || !wanted.includes(normalizeKey(key))) return;
    if (typeof value === "string" && value.trim()) result = value.trim();
    else result = readObjectRawString(value, ["html", "value", "description", "name", "label", "title", "categoryName", "displayName"]);
  });
  return result;
}

function findDeepRawStrings(record: unknown, keys: string[]) {
  const results: string[] = [];
  const wanted = keys.map(normalizeKey);
  walkJson(record, (key, value) => {
    if (!wanted.includes(normalizeKey(key))) return;
    const result =
      typeof value === "string" && value.trim()
        ? value.trim()
        : readObjectRawString(value, ["html", "value", "description", "name", "label", "title", "categoryName", "displayName"]);
    if (result) results.push(result);
  });
  return results;
}

function isUsefulDescription(value: string) {
  const text = stripHtml(value);
  if (text.length < 30) return false;
  if (/^[฿$€£]?\s*[\d,.]+$/.test(text)) return false;
  return /[A-Za-zก-๙]/.test(text);
}

function findBestDeepRawString(record: unknown, keys: string[]) {
  return findDeepRawStrings(record, keys)
    .filter(isUsefulDescription)
    .sort((a, b) => stripHtml(b).length - stripHtml(a).length)[0] || "";
}

function findDeepString(record: unknown, keys: string[]) {
  const rawValue = findDeepRawString(record, keys);
  return rawValue ? stripHtml(rawValue) : "";
}

function findCatBarsCategory(record: unknown) {
  const value = getField(record, ["catBars", "cat_bars"]);
  if (!Array.isArray(value) || value.length === 0) return "";
  return readObjectString(value[0], ["name", "label", "title", "categoryName", "displayName"]);
}

function findNumber(json: unknown, keys: string[]) {
  const wanted = keys.map(normalizeKey);
  const candidates: number[] = [];

  walkJson(json, (key, value) => {
    if (!wanted.includes(normalizeKey(key))) return;
    if (typeof value === "number" || typeof value === "string") {
      const parsed = parseNumber(value);
      if (parsed) candidates.push(parsed);
      return;
    }
    if (value && typeof value === "object") {
      ["value", "amount", "min", "max", "price"].forEach((nestedKey) => {
        const nestedValue = (value as Record<string, unknown>)[nestedKey];
        if (typeof nestedValue === "number" || typeof nestedValue === "string") {
          const parsed = parseNumber(nestedValue);
          if (parsed) candidates.push(parsed);
        }
      });
    }
  });

  return candidates.find((candidate) => candidate < 10_000_000);
}

function findDirectNumber(record: unknown, keys: string[]) {
  const value = getField(record, keys);
  if (typeof value === "number" || typeof value === "string") return parseNumber(value);
  if (value && typeof value === "object") {
    for (const key of ["value", "amount", "min", "max", "price"]) {
      const nextValue = (value as Record<string, unknown>)[key];
      if (typeof nextValue === "number" || typeof nextValue === "string") {
        const parsed = parseNumber(nextValue);
        if (parsed) return parsed;
      }
    }
  }
  return findNumber(record, keys);
}

function normalizeOriginalPrice(price?: number, originalPrice?: number) {
  if (!originalPrice) return undefined;
  if (price && originalPrice <= price) return undefined;
  return originalPrice;
}

function normalizeImageUrl(value: string) {
  const trimmed = value.trim();
  return (trimmed.startsWith("//") ? `https:${trimmed}` : trimmed).replace(/(\.(?:png|jpe?g|webp|gif))\/+(\?.*)?$/i, "$1$2");
}

function findImages(json: unknown) {
  const images = new Set<string>();
  const fallbackImages = new Set<string>();
  walkJson(json, (key, value) => {
    if (typeof value !== "string") return;
    const lowerKey = key.toLowerCase();
    const looksLikeImageKey = lowerKey.includes("image") || lowerKey.includes("thumbnail") || lowerKey.includes("media") || lowerKey === "url";
    const looksLikeImageValue = /\.(png|jpe?g|webp|gif)(\?|$)/i.test(value) || /\/image\/|\/images\//i.test(value);
    if (!looksLikeImageKey || !looksLikeImageValue) return;
    const imageUrl = normalizeImageUrl(value.startsWith("//") ? `https:${value}` : value.startsWith("/") ? `https://www.central.co.th${value}` : value);
    const isPromoImage = /(promo|prelaunch|banner|campaign)/i.test(imageUrl);
    if (isPromoImage) fallbackImages.add(imageUrl);
    else images.add(imageUrl);
  });
  return Array.from(images.size ? images : fallbackImages);
}

function parseCentralApiProduct(json: unknown, originalUrl: string, apiUrl: string) {
  const sku = new URL(originalUrl).searchParams.get("sku") || "";
  const productNode = findProductNode(json, sku);
  const platform = "Central";
  const name = cleanProductName(findDirectString(productNode, ["productName", "product_name", "displayName", "display_name", "name", "title"]) || parseNameFromUrl(originalUrl));
  const brand = findDirectString(productNode, ["brand", "brandName", "manufacturerName"]) || findDeepString(json, ["brand", "brandName", "manufacturerName"]);
  const descriptionHtml =
    findBestDeepRawString(productNode, ["longDescription", "long_description"]) ||
    findBestDeepRawString(json, ["longDescription", "long_description"]);
  const description = stripHtml(descriptionHtml);
  const category =
    findDirectString(productNode, ["categoryLevel1", "category_level_1"]) ||
    findDeepString(json, ["categoryLevel1", "category_level_1"]) ||
    findCatBarsCategory(productNode) ||
    findCatBarsCategory(json) ||
    findDirectString(productNode, ["categoryName", "category", "departmentName"]);
  const price = findDirectNumber(productNode, ["salePrice", "sale_price", "specialPrice", "special_price", "finalPrice", "final_price", "sellingPrice", "selling_price", "currentPrice", "current_price", "discountedPrice", "discounted_price", "price"]);
  const originalPrice = normalizeOriginalPrice(price, findDirectNumber(productNode, ["originalPrice", "original_price", "regularPrice", "regular_price", "normalPrice", "normal_price", "listPrice", "list_price", "retailPrice", "retail_price", "marketPrice", "market_price", "wasPrice", "was_price", "fullPrice", "full_price"]));
  const apiDiscount = findDirectNumber(productNode, ["discountPercent", "discount_percent", "discountPercentage", "discount_percentage", "discountRate", "discount_rate", "discount"]);
  const images = findImages(productNode);
  const warning = price ? undefined : "Central API ตอบข้อมูลสินค้า แต่ไม่พบ field ราคา กรุณาตรวจสอบและกรอกราคาเอง";

  return {
    name,
    brand,
    category,
    description,
    descriptionHtml,
    images,
    warning,
    offer: {
      platform,
      productUrl: originalUrl,
      affiliateUrl: "",
      imageUrl: images[0] || "",
      price,
      originalPrice,
      discountPercent: apiDiscount || (originalPrice && price ? Math.round(((originalPrice - price) / originalPrice) * 100) : undefined),
      sellerName: platform,
      tags: sku ? ["Central API", sku] : ["Central API"],
      lastCheckedAt: new Date().toISOString(),
      sourceApiUrl: apiUrl
    }
  };
}

async function scrapeCentralApi(url: string) {
  const apiUrl = buildCentralApiUrl(url);
  if (!apiUrl) return undefined;

  const response = await fetch(apiUrl, {
    headers: {
      accept: "application/json",
      "accept-language": "th-TH,th;q=0.9,en;q=0.8",
      referer: url,
      "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36"
    }
  });
  if (!response.ok) throw new Error(`Central API returned ${response.status}`);
  const json = await response.json();
  return parseCentralApiProduct(json, url, apiUrl);
}

function normalizeShopeePrice(value: unknown) {
  const parsed = parseNumber(typeof value === "string" || typeof value === "number" ? value : undefined);
  if (!parsed) return undefined;
  return parsed > 100_000 ? Math.round(parsed / 100_000) : parsed;
}

function parseShopeeApiProduct(json: unknown, originalUrl: string, apiUrl: string) {
  const data = getField(json, ["data"]) || json;
  const item = getField(data, ["item"]) || data;
  const rawImages = getField(item, ["images", "image"]) || [];
  const imageHashes = Array.isArray(rawImages) ? rawImages : [rawImages];
  const images = imageHashes
    .filter((image): image is string => typeof image === "string" && image.trim().length > 0)
    .map((image) => normalizeImageUrl(image.startsWith("http") ? image : `https://down-th.img.susercontent.com/file/${image}`));
  const categories = getField(item, ["categories"]);
  const category = Array.isArray(categories) ? readObjectString(categories[0], ["displayName", "display_name", "name", "catname"]) : "";
  const price =
    normalizeShopeePrice(getField(item, ["price"])) ||
    normalizeShopeePrice(getField(item, ["priceMin", "price_min"])) ||
    normalizeShopeePrice(getField(item, ["priceMinBeforeDiscount", "price_min_before_discount"]));
  const originalPrice = normalizeOriginalPrice(
    price,
    normalizeShopeePrice(getField(item, ["priceBeforeDiscount", "price_before_discount"])) ||
      normalizeShopeePrice(getField(item, ["priceMaxBeforeDiscount", "price_max_before_discount"]))
  );
  const name = findDirectString(item, ["name", "itemName", "item_name"]);
  const brand = findDirectString(item, ["brand", "brandName", "brand_name"]);
  const description = findDirectString(item, ["description", "longDescription", "long_description"]);

  return {
    name,
    brand,
    category,
    description,
    descriptionHtml: "",
    images,
    warning: price ? undefined : "Shopee API ตอบข้อมูลสินค้า แต่ไม่พบราคา กรุณาตรวจสอบและกรอกราคาเอง",
    offer: {
      platform: "Shopee",
      productUrl: normalizeShopeeProductUrl(originalUrl),
      affiliateUrl: "",
      imageUrl: images[0] || "",
      price,
      originalPrice,
      discountPercent: originalPrice && price ? Math.round(((originalPrice - price) / originalPrice) * 100) : undefined,
      sellerName: findDirectString(item, ["shopName", "shop_name", "sellerName", "seller_name"]) || "Shopee",
      tags: ["Shopee API"],
      lastCheckedAt: new Date().toISOString(),
      sourceApiUrl: apiUrl
    }
  };
}

async function scrapeShopeeApi(url: string) {
  const apiUrl = buildShopeeApiUrl(url);
  if (!apiUrl) return undefined;

  const response = await fetch(apiUrl, {
    headers: {
      accept: "application/json",
      "accept-language": "th-TH,th;q=0.9,en;q=0.8",
      referer: url,
      "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36",
      "x-api-source": "pc",
      "x-requested-with": "XMLHttpRequest"
    }
  });
  if (!response.ok) throw new Error(`Shopee API returned ${response.status}`);
  const json = await response.json();
  return parseShopeeApiProduct(json, url, apiUrl);
}

type ShopeeAffiliateRecord = {
  shopId: string;
  itemId: string;
  productName: string;
  imageUrl: string;
  price?: number;
  originalPrice?: number;
  availability: string;
  affiliateUrl: string;
  sellerName?: string;
  category?: string;
  brand?: string;
  currency?: string;
};

function normalizeAffiliateRecord(record: Record<string, unknown>): ShopeeAffiliateRecord | undefined {
  const shopId = String(record.shopId || record.shop_id || record.shopid || "").trim();
  const itemId = String(record.itemId || record.item_id || record.itemid || record.productId || record.product_id || "").trim();
  if (!shopId || !itemId) return undefined;
  return {
    shopId,
    itemId,
    productName: String(record.productName || record.product_name || record.name || record.title || "").trim(),
    imageUrl: normalizeImageUrl(String(record.imageUrl || record.image_url || record.image || record.image_link || "").trim()),
    price: parseNumber(record.price as string | number | undefined),
    originalPrice: parseNumber((record.originalPrice || record.original_price || record.price_before_discount || record.list_price) as string | number | undefined),
    availability: String(record.availability || record.stock_status || record.status || "unknown").trim(),
    affiliateUrl: String(record.affiliateUrl || record.affiliate_url || record.tracking_link || record.product_url || "").trim(),
    sellerName: String(record.sellerName || record.seller_name || record.shopName || record.shop_name || "").trim(),
    category: String(record.category || record.category_name || "").trim(),
    brand: String(record.brand || record.brand_name || "").trim(),
    currency: String(record.currency || "THB").trim()
  };
}

function parseCsvLine(line: string) {
  const values: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"' && line[index + 1] === '"') {
      current += '"';
      index += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      values.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  values.push(current);
  return values;
}

async function readShopeeDatafeed() {
  const datafeedPath = process.env.SHOPEE_AFFILIATE_DATAFEED_PATH;
  if (!datafeedPath) return { records: [] as ShopeeAffiliateRecord[], missing: true };

  const raw = await readFile(datafeedPath, "utf8");
  if (datafeedPath.endsWith(".json")) {
    const parsed = JSON.parse(raw);
    const rows = Array.isArray(parsed) ? parsed : Array.isArray(parsed.products) ? parsed.products : Array.isArray(parsed.data) ? parsed.data : [];
    return { records: rows.map(normalizeAffiliateRecord).filter(Boolean) as ShopeeAffiliateRecord[], missing: false };
  }

  const lines = raw.split(/\r?\n/).filter(Boolean);
  const headers = parseCsvLine(lines[0] || "").map((header) => header.trim());
  const records = lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    const row = Object.fromEntries(headers.map((header, index) => [header, values[index] || ""]));
    return normalizeAffiliateRecord(row);
  }).filter(Boolean) as ShopeeAffiliateRecord[];
  return { records, missing: false };
}

function nameKeywordsFromUrl(url: string) {
  return parseShopeeNameFromUrl(url).toLowerCase().split(/\s+/).filter((word) => word.length > 2);
}

async function lookupShopeeAffiliateApi(url: string, shopId: string, itemId: string) {
  const apiUrl = process.env.SHOPEE_AFFILIATE_API_URL;
  const apiToken = process.env.SHOPEE_AFFILIATE_API_TOKEN;
  if (!apiUrl || !apiToken) return undefined;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8_000);
  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiToken}`
      },
      body: JSON.stringify({ shopId, itemId, url }),
      signal: controller.signal
    });
    if (response.status === 401 || response.status === 403) {
      const error = new Error("Shopee Affiliate API authentication failed");
      error.name = "API_AUTH_FAILED";
      throw error;
    }
    if (!response.ok) return undefined;
    const payload = (await response.json()) as Record<string, unknown>;
    const recordSource =
      (payload.data && typeof payload.data === "object" ? payload.data : undefined) ||
      (payload.product && typeof payload.product === "object" ? payload.product : undefined) ||
      payload;
    const record = normalizeAffiliateRecord(recordSource as Record<string, unknown>);
    return record;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      const timeoutError = new Error("Shopee Affiliate API timeout");
      timeoutError.name = "API_TIMEOUT";
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function lookupShopeeAffiliateDatafeed(url: string, shopId: string, itemId: string) {
  const { records, missing } = await readShopeeDatafeed();
  if (missing) {
    const error = new Error("Shopee Affiliate datafeed ยังไม่ได้ import หรือไม่ได้ตั้งค่า SHOPEE_AFFILIATE_DATAFEED_PATH");
    error.name = "DATAFEED_NOT_IMPORTED";
    throw error;
  }
  const exact = records.find((record) => record.shopId === shopId && record.itemId === itemId);
  if (exact) return exact;
  const keywords = nameKeywordsFromUrl(url);
  if (keywords.length) {
    const byName = records
      .map((record) => ({
        record,
        score: keywords.filter((keyword) => record.productName.toLowerCase().includes(keyword)).length
      }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)[0]?.record;
    if (byName) return byName;
  }
  return undefined;
}

function scrapedShopeeProductToRecord(product: ReturnType<typeof parseShopeeApiProduct> | ReturnType<typeof parseProductHtml> | undefined, shopId: string, itemId: string) {
  if (!product) return undefined;
  const imageUrl = product.images[0] || product.offer.imageUrl || "";
  if (!product.name && !product.offer.price && !imageUrl) return undefined;
  return {
    shopId,
    itemId,
    productName: product.name || parseShopeeNameFromUrl(product.offer.productUrl) || `Shopee item ${itemId}`,
    imageUrl,
    price: product.offer.price,
    originalPrice: product.offer.originalPrice,
    availability: product.offer.price ? "available" : "unknown",
    affiliateUrl: "",
    sellerName: product.offer.sellerName || "Shopee",
    category: product.category || "",
    brand: product.brand || "",
    currency: "THB"
  };
}

async function lookupShopeePublicFallback(url: string, shopId: string, itemId: string) {
  try {
    const apiProduct = await scrapeShopeeApi(url);
    const record = scrapedShopeeProductToRecord(apiProduct, shopId, itemId);
    if (record?.price || record?.productName || record?.imageUrl) return record;
  } catch {
    // Shopee frequently blocks this public endpoint from servers. Try page metadata next.
  }

  try {
    const response = await fetch(url, {
      headers: {
        accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "accept-language": "th-TH,th;q=0.9,en;q=0.8",
        "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36"
      },
      redirect: "follow"
    });
    if (!response.ok) return undefined;
    const parsed = parseProductHtml(await response.text(), response.url || url);
    return scrapedShopeeProductToRecord(parsed, shopId, itemId);
  } catch {
    return undefined;
  }
}

async function importShopeeUrl(url: string) {
  const inputUrl = url.trim();
  const resolvedUrl = await resolveShopeeInputUrl(inputUrl);
  const { shopId, itemId } = assertShopeeIds(resolvedUrl);
  const normalizedUrl = normalizeShopeeProductUrl(resolvedUrl);
  const lastCheckedAt = new Date().toISOString();
  let record: ShopeeAffiliateRecord | undefined;
  let warning = "";

  try {
    record = await lookupShopeeAffiliateApi(resolvedUrl, shopId, itemId);
  } catch (error) {
    if (error instanceof Error && (error.name === "API_AUTH_FAILED" || error.name === "API_TIMEOUT")) throw error;
    warning = error instanceof Error ? error.message : "Shopee Affiliate API failed";
  }

  if (!record) {
    try {
      record = await lookupShopeeAffiliateDatafeed(resolvedUrl, shopId, itemId);
    } catch (error) {
      if (error instanceof Error && error.name === "DATAFEED_NOT_IMPORTED") {
        warning = error.message;
      } else {
        throw error;
      }
    }
  }

  if (!record) {
    record = await lookupShopeePublicFallback(resolvedUrl, shopId, itemId);
    if (record) {
      warning = record.price
        ? "ใช้ราคาแบบ best-effort จาก Shopee public page/API โปรดตรวจสอบอีกครั้ง เพราะไม่ใช่ Affiliate API/feed อย่างเป็นทางการ"
        : "ดึงข้อมูลสินค้าได้แบบ best-effort แต่ไม่พบราคา กรุณากรอกราคาเอง";
    }
  }

  if (!record) {
    const fallbackName = parseShopeeNameFromUrl(resolvedUrl) || `Shopee item ${itemId}`;
    if (!fallbackName) {
      const error = new Error("Product ID not found in Shopee Affiliate API/datafeed");
      error.name = "PRODUCT_ID_NOT_FOUND";
      throw error;
    }
    record = {
      shopId,
      itemId,
      productName: fallbackName,
      imageUrl: "",
      availability: "unknown",
      affiliateUrl: "",
      currency: "THB"
    };
    warning ||= "Shopee ไม่ได้เปิดราคาให้ backend ดึงแบบ public หรือถูกบล็อก จึงเติมได้เฉพาะ shop_id/item_id จากลิงก์ กรุณาใช้ Affiliate feed/API หรือกรอกราคาเอง";
  }

  return {
    platform: "Shopee",
    shopId,
    itemId,
    normalizedUrl,
    resolvedUrl,
    productName: record.productName,
    imageUrl: record.imageUrl,
    price: record.price,
    originalPrice: record.originalPrice,
    availability: record.availability || "unknown",
    affiliateUrl: record.affiliateUrl || (isShopeeShortLink(inputUrl) ? inputUrl : normalizedUrl),
    sellerName: record.sellerName || "Shopee",
    category: record.category || "",
    brand: record.brand || "",
    currency: record.currency || "THB",
    warning,
    lastCheckedAt
  };
}

function getMeta(html: string, property: string) {
  const patterns = [
    new RegExp(`<meta[^>]+property=["']${property}["'][^>]+content=["']([^"']+)["'][^>]*>`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+property=["']${property}["'][^>]*>`, "i"),
    new RegExp(`<meta[^>]+name=["']${property}["'][^>]+content=["']([^"']+)["'][^>]*>`, "i")
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return decodeHtml(match[1]);
  }
  return undefined;
}

function decodeJsonString(value: string) {
  try {
    return JSON.parse(`"${value}"`);
  } catch {
    return decodeHtml(value.replace(/\\"/g, '"').replace(/\\\//g, "/"));
  }
}

function findEmbeddedString(html: string, keys: string[]) {
  const sources = [html, html.replace(/\\"/g, '"').replace(/\\\//g, "/")];
  for (const source of sources) {
    for (const key of keys) {
      const match = source.match(new RegExp(`"${key}"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"`, "i"));
      if (match?.[1]) return decodeJsonString(match[1]).trim();
    }
  }
  return "";
}

function findEmbeddedStrings(html: string, keys: string[]) {
  const results: string[] = [];
  const sources = [html, html.replace(/\\"/g, '"').replace(/\\\//g, "/")];
  for (const source of sources) {
    for (const key of keys) {
      for (const match of source.matchAll(new RegExp(`"${key}"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"`, "gi"))) {
        if (match[1]) results.push(decodeJsonString(match[1]).trim());
      }
    }
  }
  return Array.from(new Set(results));
}

function findEmbeddedDescription(html: string) {
  return findEmbeddedStrings(html, ["longDescription", "long_description"])
    .filter(isUsefulDescription)
    .sort((a, b) => stripHtml(b).length - stripHtml(a).length)[0] || "";
}

function extractRenderedCentralDescription(html: string) {
  const text = stripHtml(html);
  const startMarkers = ["รายละเอียดสินค้าการจัดส่งและการคืนของ", "รายละเอียดสินค้า การจัดส่งและการคืนของ", "รายละเอียดสินค้า"];
  const stopMarkers = ["รายการที่คล้ายกัน", "WHY SHOP WITH US", "ทำไมต้องช้อป", "ช่วยเหลือ", "บริการลูกค้า"];

  for (const marker of startMarkers) {
    const start = text.indexOf(marker);
    if (start < 0) continue;
    let description = text.slice(start + marker.length).replace(/^การจัดส่งและการคืนของ/, "").trim();
    const stopIndexes = stopMarkers.map((stopMarker) => description.indexOf(stopMarker)).filter((index) => index > 80);
    if (stopIndexes.length) description = description.slice(0, Math.min(...stopIndexes)).trim();
    if (isUsefulDescription(description)) return description;
  }

  return "";
}

function findEmbeddedNumber(html: string, keys: string[]) {
  const sources = [html, html.replace(/\\"/g, '"')];
  for (const source of sources) {
    for (const key of keys) {
      const match = source.match(new RegExp(`"${key}"\\s*:\\s*"?([\\d,.]+)"?`, "i"));
      const parsed = /compare_?at_?price/i.test(key) ? normalizeShopifyMoney(match?.[1]) : parseNumber(match?.[1]);
      if (parsed) return parsed;
    }
  }
  return undefined;
}

function parseEmbeddedHtmlProduct(html: string, url: string) {
  const nextData = html.match(/<script[^>]+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i)?.[1];
  if (!nextData) return undefined;
  try {
    return parseCentralApiProduct(JSON.parse(nextData), url, "embedded-html");
  } catch {
    return undefined;
  }
}

function parseProductHtml(html: string, url: string) {
  const embedded = parseEmbeddedHtmlProduct(html, url);
  const title = getMeta(html, "og:title")?.replace(/\s*\|\s*Central Online.*$/i, "");
  const metaDescription = getMeta(html, "og:description") || getMeta(html, "description") || "";
  const descriptionHtml = (embedded?.descriptionHtml && isUsefulDescription(embedded.descriptionHtml) ? embedded.descriptionHtml : "") || findEmbeddedDescription(html) || extractRenderedCentralDescription(html) || metaDescription;
  const image = getMeta(html, "og:image") || getMeta(html, "twitter:image");
  const price =
    embedded?.offer.price ||
    findEmbeddedNumber(html, ["salePrice", "specialPrice", "finalPrice", "sellingPrice", "currentPrice", "price"]) ||
    parseNumber(getMeta(html, "og:price:amount")) ||
    parseNumber(getMeta(html, "product:price:amount")) ||
    parseNumber(html.match(/"price"\s*:\s*"?([\d,.]+)"?/i)?.[1]) ||
    parseNumber(html.match(/"salePrice"\s*:\s*"?([\d,.]+)"?/i)?.[1]);
  const originalPrice =
    embedded?.offer.originalPrice ||
    normalizeOriginalPrice(
      price,
      findEmbeddedNumber(html, ["compare_at_price", "compareAtPrice", "originalPrice", "regularPrice", "normalPrice", "listPrice", "retailPrice"]) ||
      normalizeShopifyMoney(html.match(/"compare_at_price"\s*:\s*"?([\d,.]+)"?/i)?.[1]) ||
      normalizeShopifyMoney(html.match(/"compareAtPrice"\s*:\s*"?([\d,.]+)"?/i)?.[1]) ||
        parseNumber(html.match(/"originalPrice"\s*:\s*"?([\d,.]+)"?/i)?.[1]) ||
        parseNumber(html.match(/"regularPrice"\s*:\s*"?([\d,.]+)"?/i)?.[1]) ||
        parseNumber(html.match(/"normalPrice"\s*:\s*"?([\d,.]+)"?/i)?.[1]) ||
        parseNumber(html.match(/"listPrice"\s*:\s*"?([\d,.]+)"?/i)?.[1])
    );
  const platform = pickPlatform(url);
  const images = ([...(embedded?.images || []), image].filter(Boolean) as string[]).map(normalizeImageUrl).filter(Boolean);
  const filteredImages = images.filter((imageUrl) => !/(promo|prelaunch|banner|campaign)/i.test(imageUrl));

  return {
    name: embedded?.name || cleanProductName(decodeHtml(title || "")),
    brand: embedded?.brand || findEmbeddedString(html, ["brand", "brandName", "manufacturerName"]),
    category: embedded?.category || findEmbeddedString(html, ["categoryLevel1", "category_level_1"]),
    description: stripHtml(descriptionHtml),
    descriptionHtml,
    images: filteredImages.length ? filteredImages : images,
    warning: undefined,
    offer: {
      platform,
      productUrl: url,
      affiliateUrl: "",
      imageUrl: (filteredImages.length ? filteredImages : images)[0],
      price,
      originalPrice,
      currency: getMeta(html, "og:price:currency") || getMeta(html, "product:price:currency") || "THB",
      discountPercent: originalPrice && price ? Math.round(((originalPrice - price) / originalPrice) * 100) : undefined,
      sellerName: platform,
      tags: ["ดึงข้อมูลอัตโนมัติ"],
      lastCheckedAt: new Date().toISOString()
    }
  };
}

async function scrapeUrl(url: string) {
  try {
    const centralApiProduct = await scrapeCentralApi(url);
    if (centralApiProduct?.name || centralApiProduct?.offer.price) return centralApiProduct;
  } catch {
    // Fall through to HTML scrape and URL fallback. Central may still block one route but allow another.
  }

  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "accept-language": "th-TH,th;q=0.9,en;q=0.8",
        "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36"
      },
      redirect: "follow"
    });
  } catch {
    return parseFallbackProduct(url, `${pickPlatform(url)} บล็อกหรือไม่สามารถเชื่อมต่อได้ จึงสร้างข้อเสนอจาก URL ให้ก่อน กรุณากรอกราคาเอง`);
  }
  if (!response.ok) {
    if (response.status === 403 || response.status === 401 || response.status === 429) {
      return parseFallbackProduct(url, `เว็บต้นทางตอบ ${response.status} จึงเติมได้เฉพาะข้อมูลจาก URL กรุณากรอกราคาเองหรือใช้ official API/feed`);
    }
    throw new Error(`Source returned ${response.status}`);
  }
  const html = await response.text();
  const parsed = parseProductHtml(html, response.url || url);
  if (!parsed.name && !parsed.offer.price) return parseFallbackProduct(response.url || url, "ไม่พบข้อมูลสินค้าใน HTML จึงเติมได้เฉพาะข้อมูลจาก URL");
  return parsed;
}

async function readJson(req: IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  const body = Buffer.concat(chunks).toString("utf8");
  return body ? JSON.parse(body) : {};
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function statusForImportError(error: unknown) {
  if (!(error instanceof Error)) return 500;
  if (error.name === "INVALID_SHOPEE_URL") return 400;
  if (error.name === "PRODUCT_ID_NOT_FOUND") return 404;
  if (error.name === "DATAFEED_NOT_IMPORTED") return 424;
  if (error.name === "API_AUTH_FAILED") return 401;
  if (error.name === "API_TIMEOUT") return 504;
  if (error.name === "SHORT_LINK_TIMEOUT") return 504;
  if (error.name === "SHORT_LINK_RESOLVE_FAILED") return 502;
  return 500;
}

export default defineConfig({
  plugins: [
    react(),
    {
      name: "priceping-scraper-api",
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          if (!req.url?.startsWith("/api/")) return next();
          if (req.method === "OPTIONS") return sendJson(res, 204, {});
          if (req.method !== "POST") return sendJson(res, 404, { ok: false, error: "Not found" });

          try {
            if (req.url === "/api/scrape-product") {
              const { url } = await readJson(req);
              if (!url) return sendJson(res, 400, { ok: false, error: "Missing url" });
              return sendJson(res, 200, { ok: true, data: await scrapeUrl(url) });
            }

            if (req.url === "/api/admin/import/shopee-url") {
              const { url } = await readJson(req);
              if (!url) return sendJson(res, 400, { ok: false, error: "Missing url" });
              try {
                return sendJson(res, 200, { ok: true, data: await importShopeeUrl(url) });
              } catch (error) {
                return sendJson(res, statusForImportError(error), { ok: false, error: error instanceof Error ? error.message : "Shopee import failed" });
              }
            }

            if (req.url === "/api/live-prices") {
              const { offers = [] } = await readJson(req);
              const data = await Promise.all(
                offers.map(async (offer: { id: string; productUrl: string; affiliateUrl?: string }) => {
                  try {
                    const scraped = await scrapeUrl(offer.productUrl);
                    return { ...offer, ...scraped.offer, id: offer.id, productUrl: offer.productUrl, affiliateUrl: offer.affiliateUrl || "", scrapeStatus: scraped.warning ? "partial" : "success" };
                  } catch (error) {
                    return { ...offer, scrapeStatus: "failed", scrapeError: error instanceof Error ? error.message : "Scrape failed", lastCheckedAt: new Date().toISOString() };
                  }
                })
              );
              return sendJson(res, 200, { ok: true, data });
            }

            return sendJson(res, 404, { ok: false, error: "Not found" });
          } catch (error) {
            return sendJson(res, 500, { ok: false, error: error instanceof Error ? error.message : "Server error" });
          }
        });
      }
    }
  ],
  base: process.env.GITHUB_PAGES === "true" ? "/price-compare-affiliate-hub/" : "/",
});
