import type { WorkBook, WorkSheet } from "xlsx";
import type { Offer, Product } from "../types/product";

const IMPORT_HISTORY_KEY = "priceping_shopee_import_history";
const PRICE_HISTORY_KEY = "priceping_price_history";
const PENDING_REVIEW_KEY = "priceping_shopee_pending_review";

export type ShopeeImportRow = {
  rowNumber: number;
  platform: "Shopee";
  productName?: string;
  itemId?: string;
  shopId?: string;
  sellerName?: string;
  price?: number;
  originalPrice?: number;
  affiliateUrl?: string;
  capturedAt?: string;
};

export type ShopeePreviewRow = ShopeeImportRow & {
  status: "ready" | "duplicate" | "unmatched" | "invalid";
  errors: string[];
  productId?: string;
  productNameMatched?: string;
  offerId?: string;
  previousPrice?: number;
};

export type ShopeeImportPreview = {
  fileName: string;
  rows: ShopeePreviewRow[];
  totalRows: number;
  readyRows: number;
  duplicateRows: number;
  invalidRows: number;
  unmatchedRows: number;
};

export type ShopeeCsvImportSummary = {
  totalRows: number;
  matchedRows: number;
  updatedOffers: number;
  skippedRows: number;
  unmatchedRows: Array<{ itemId?: string; productName?: string; reason: string }>;
};

export type ImportHistoryEntry = {
  id: string;
  fileName: string;
  importedAt: string;
  totalRows: number;
  updatedOffers: number;
  invalidRows: number;
  unmatchedRows: number;
};

export type PriceHistoryEntry = {
  id: string;
  productId: string;
  offerId: string;
  platform: "Shopee";
  shopId?: string;
  itemId?: string;
  previousPrice: number;
  newPrice: number;
  originalPrice?: number;
  changedAt: string;
  source: string;
};

export type PendingReviewEntry = ShopeeImportRow & {
  id: string;
  fileName: string;
  reason: string;
  createdAt: string;
};

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return `${prefix}-${crypto.randomUUID()}`;
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function readStorage<T>(key: string): T[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) || "[]") as T[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStorage<T>(key: string, values: T[], limit: number): void {
  window.localStorage.setItem(key, JSON.stringify(values.slice(0, limit)));
}

export function getImportHistory(): ImportHistoryEntry[] {
  return readStorage<ImportHistoryEntry>(IMPORT_HISTORY_KEY);
}

export function getPriceHistory(): PriceHistoryEntry[] {
  return readStorage<PriceHistoryEntry>(PRICE_HISTORY_KEY);
}

export function getPendingReview(): PendingReviewEntry[] {
  return readStorage<PendingReviewEntry>(PENDING_REVIEW_KEY);
}

function parseNumber(value: unknown): number | undefined {
  if (typeof value === "number") return Number.isFinite(value) && value > 0 ? value : undefined;
  if (value == null) return undefined;
  const parsed = Number(String(value).replace(/[^0-9.]/g, ""));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/[\s_()\-./]+/g, "");
}

function recordValue(record: Record<string, unknown>, aliases: string[]): unknown {
  const normalized = new Map(Object.entries(record).map(([key, value]) => [normalizeHeader(key), value]));
  for (const alias of aliases) {
    const value = normalized.get(normalizeHeader(alias));
    if (value != null && String(value).trim()) return value;
  }
  return undefined;
}

function rowsFromRecords(records: Record<string, unknown>[]): ShopeeImportRow[] {
  return records.map((record, index) => ({
    rowNumber: index + 2,
    platform: "Shopee" as const,
    productName: String(recordValue(record, ["Product Name", "product_name", "name"]) || "").trim() || undefined,
    itemId: String(recordValue(record, ["Product ID", "item_id", "itemId", "product_id"]) || "").trim() || undefined,
    shopId: String(recordValue(record, ["Seller ID", "shop_id", "shopId", "seller_id"]) || "").trim() || undefined,
    sellerName: String(recordValue(record, ["Seller Name", "seller_name", "sellerName"]) || "").trim() || undefined,
    price: parseNumber(recordValue(record, ["Current Price (THB)", "Current Price", "price", "final_price", "sale_price"])),
    originalPrice: parseNumber(recordValue(record, ["Original Price (THB)", "Original Price", "original_price", "compare_at_price", "normal_price"])),
    affiliateUrl: String(recordValue(record, ["Affiliate Link", "affiliate_url", "affiliateUrl", "link"]) || "").trim() || undefined,
    capturedAt: String(recordValue(record, ["Updated", "captured_at", "last_checked_at", "lastCheckedAt"]) || "").trim() || undefined
  }));
}

function recordsFromWorkbook(workbook: WorkBook, sheetToJson: (sheet: WorkSheet, options: { defval: string; raw: boolean }) => Record<string, unknown>[]): Record<string, unknown>[] {
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];
  return sheetToJson(workbook.Sheets[sheetName], { defval: "", raw: true });
}

export async function parseShopeeCsv(text: string): Promise<ShopeeImportRow[]> {
  const XLSX = await import("xlsx");
  const workbook = XLSX.read(text.replace(/^\uFEFF/, ""), { type: "string" });
  return rowsFromRecords(recordsFromWorkbook(workbook, XLSX.utils.sheet_to_json));
}

export async function parseShopeeImportFile(file: File): Promise<ShopeeImportRow[]> {
  const XLSX = await import("xlsx");
  const lowerName = file.name.toLowerCase();
  const workbook = lowerName.endsWith(".csv")
    ? XLSX.read((await file.text()).replace(/^\uFEFF/, ""), { type: "string" })
    : XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
  const rows = rowsFromRecords(recordsFromWorkbook(workbook, XLSX.utils.sheet_to_json));
  if (!rows.length) throw new Error("ไม่พบข้อมูลในไฟล์ หรือไฟล์ไม่มีแถวสินค้า");
  return rows;
}

function findExactOffer(products: Product[], row: ShopeeImportRow): { product: Product; offer: Offer } | undefined {
  if (!row.itemId || !row.shopId) return undefined;
  for (const product of products) {
    const offer = product.offers.find((item) => item.platform === "Shopee" && item.itemId === row.itemId && item.shopId === row.shopId);
    if (offer) return { product, offer };
  }
  return undefined;
}

export function previewShopeeImport(products: Product[], rows: ShopeeImportRow[], fileName: string): ShopeeImportPreview {
  const duplicateKeys = new Set<string>();
  const previewRows = rows.map<ShopeePreviewRow>((row) => {
    const errors: string[] = [];
    if (!row.itemId) errors.push("ไม่มี Product ID");
    if (!row.shopId) errors.push("ไม่มี Seller ID");
    if (!row.price) errors.push("ไม่มี Current Price");
    if (row.originalPrice && row.price && row.originalPrice < row.price) errors.push("Original Price ต่ำกว่า Current Price");
    if (row.affiliateUrl && !/^https?:\/\//i.test(row.affiliateUrl)) errors.push("Affiliate Link ไม่ถูกต้อง");

    const key = `${row.shopId || ""}:${row.itemId || ""}`;
    const duplicate = Boolean(row.shopId && row.itemId && duplicateKeys.has(key));
    if (row.shopId && row.itemId) duplicateKeys.add(key);
    const match = errors.length || duplicate ? undefined : findExactOffer(products, row);
    const status: ShopeePreviewRow["status"] = errors.length ? "invalid" : duplicate ? "duplicate" : match ? "ready" : "unmatched";

    return {
      ...row,
      status,
      errors: duplicate ? ["Product ID และ Seller ID ซ้ำในไฟล์"] : errors,
      productId: match?.product.id,
      productNameMatched: match?.product.name,
      offerId: match?.offer.id,
      previousPrice: match?.offer.price
    };
  });

  return {
    fileName,
    rows: previewRows,
    totalRows: previewRows.length,
    readyRows: previewRows.filter((row) => row.status === "ready").length,
    duplicateRows: previewRows.filter((row) => row.status === "duplicate").length,
    invalidRows: previewRows.filter((row) => row.status === "invalid").length,
    unmatchedRows: previewRows.filter((row) => row.status === "unmatched").length
  };
}

export function applyShopeeImport(products: Product[], preview: ShopeeImportPreview): { products: Product[]; summary: ShopeeCsvImportSummary } {
  const appliedAt = new Date().toISOString();
  const readyRows = preview.rows.filter((row) => row.status === "ready" && row.offerId && row.productId && row.price);
  const readyByOffer = new Map(readyRows.map((row) => [row.offerId as string, row]));
  const newPriceHistory: PriceHistoryEntry[] = [];

  const nextProducts = products.map((product) => ({
    ...product,
    offers: product.offers.map((offer) => {
      const row = readyByOffer.get(offer.id);
      if (!row || !row.price) return offer;

      if (offer.price !== row.price) {
        newPriceHistory.push({
          id: makeId("price"),
          productId: product.id,
          offerId: offer.id,
          platform: "Shopee",
          shopId: offer.shopId,
          itemId: offer.itemId,
          previousPrice: offer.price,
          newPrice: row.price,
          originalPrice: row.originalPrice ?? offer.originalPrice,
          changedAt: appliedAt,
          source: preview.fileName
        });
      }

      return {
        ...offer,
        sellerName: row.sellerName || offer.sellerName,
        price: row.price,
        originalPrice: row.originalPrice ?? offer.originalPrice,
        affiliateUrl: row.affiliateUrl || offer.affiliateUrl,
        lastCheckedAt: row.capturedAt && !Number.isNaN(new Date(row.capturedAt).getTime()) ? new Date(row.capturedAt).toISOString() : appliedAt
      };
    })
  }));

  const pending = preview.rows
    .filter((row) => row.status === "unmatched")
    .map<PendingReviewEntry>((row) => ({ ...row, id: makeId("pending"), fileName: preview.fileName, reason: "ไม่พบข้อเสนอ Shopee ที่ตรงกับ Product ID + Seller ID", createdAt: appliedAt }));
  const existingPending = getPendingReview();
  const pendingKeys = new Set(existingPending.map((row) => `${row.shopId}:${row.itemId}`));
  saveStorage(PENDING_REVIEW_KEY, [...pending.filter((row) => !pendingKeys.has(`${row.shopId}:${row.itemId}`)), ...existingPending], 500);
  saveStorage(PRICE_HISTORY_KEY, [...newPriceHistory, ...getPriceHistory()], 2000);

  const history: ImportHistoryEntry = {
    id: makeId("import"),
    fileName: preview.fileName,
    importedAt: appliedAt,
    totalRows: preview.totalRows,
    updatedOffers: readyRows.length,
    invalidRows: preview.invalidRows + preview.duplicateRows,
    unmatchedRows: preview.unmatchedRows
  };
  saveStorage(IMPORT_HISTORY_KEY, [history, ...getImportHistory()], 100);

  const unmatchedRows = preview.rows
    .filter((row) => row.status !== "ready")
    .map((row) => ({ itemId: row.itemId, productName: row.productName, reason: row.errors.join(", ") || (row.status === "unmatched" ? "no exact Product ID + Seller ID match" : row.status) }));

  return {
    products: nextProducts,
    summary: {
      totalRows: preview.totalRows,
      matchedRows: readyRows.length,
      updatedOffers: readyRows.length,
      skippedRows: preview.invalidRows + preview.duplicateRows,
      unmatchedRows
    }
  };
}

export async function updateShopeePricesFromCsv(products: Product[], csvText: string): Promise<{ products: Product[]; summary: ShopeeCsvImportSummary }> {
  const preview = previewShopeeImport(products, await parseShopeeCsv(csvText), "Shopee CSV");
  return applyShopeeImport(products, preview);
}

function csvCell(value: unknown): string {
  const text = value == null ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function createImportErrorCsv(preview: ShopeeImportPreview): string {
  const headers = ["Row", "Product ID", "Seller ID", "Seller Name", "Current Price (THB)", "Original Price (THB)", "Affiliate Link", "Status", "Error"];
  const rows = preview.rows.filter((row) => row.status !== "ready").map((row) => [row.rowNumber, row.itemId, row.shopId, row.sellerName, row.price, row.originalPrice, row.affiliateUrl, row.status, row.errors.join("; ") || "No exact match"]);
  return [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\n") + "\n";
}

export const SHOPEE_IMPORT_TEMPLATE = [
  "Product ID,Seller ID,Seller Name,Current Price (THB),Original Price (THB),Affiliate Link",
  "4455632911,70998059,KONVY Official Store,3150,3650,https://s.shopee.co.th/example"
].join("\n") + "\n";
