import { AlertTriangle, Clock3, FileDown, FileSpreadsheet, Link2Off, PackageSearch, ShoppingBag, Tags } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import { saveCategoryNavConfig } from "../lib/categoryNav";
import { deleteProduct, formatPrice, getCheapestOffer, saveProducts } from "../lib/products";
import {
  applyShopeeImport,
  createImportErrorCsv,
  getImportHistory,
  getPendingReview,
  getPriceHistory,
  parseShopeeImportFile,
  previewShopeeImport,
  SHOPEE_IMPORT_TEMPLATE,
  type ShopeeCsvImportSummary,
  type ShopeeImportPreview
} from "../lib/shopeeCsv";
import { useCategoryNav } from "../lib/useCategoryNav";
import { useProducts } from "../lib/useProducts";

function downloadText(filename: string, content: string, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AdminDashboardPage() {
  const products = useProducts();
  const { availableItems, enabledIds } = useCategoryNav(products);
  const [importStatus, setImportStatus] = useState("");
  const [preview, setPreview] = useState<ShopeeImportPreview>();
  const [summary, setSummary] = useState<ShopeeCsvImportSummary>();
  const [historyTick, setHistoryTick] = useState(0);

  const offers = useMemo(() => products.flatMap((product) => product.offers), [products]);
  const pendingReview = useMemo(() => getPendingReview(), [historyTick]);
  const importHistory = useMemo(() => getImportHistory(), [historyTick]);
  const priceHistory = useMemo(() => getPriceHistory(), [historyTick]);
  const staleOffers = offers.filter((offer) => Date.now() - new Date(offer.lastCheckedAt).getTime() > 86_400_000).length;
  const missingAffiliate = offers.filter((offer) => !offer.affiliateUrl).length;
  const importErrors = importHistory[0] ? importHistory[0].invalidRows + importHistory[0].unmatchedRows : 0;

  const toggleCategoryNavItem = (id: string) => {
    const nextEnabledIds = enabledIds.includes(id) ? enabledIds.filter((enabledId) => enabledId !== id) : [...enabledIds, id];
    if (nextEnabledIds.length) saveCategoryNavConfig({ enabledIds: nextEnabledIds });
  };

  const selectImportFile = async (file?: File) => {
    if (!file) return;
    setImportStatus("กำลังตรวจสอบไฟล์...");
    setPreview(undefined);
    setSummary(undefined);
    try {
      const rows = await parseShopeeImportFile(file);
      const nextPreview = previewShopeeImport(products, rows, file.name);
      setPreview(nextPreview);
      setImportStatus(`ตรวจสอบแล้ว ${nextPreview.totalRows} แถว กรุณาดูตัวอย่างก่อนยืนยัน`);
    } catch (error) {
      setImportStatus(error instanceof Error ? `นำเข้าไม่สำเร็จ: ${error.message}` : "นำเข้าไม่สำเร็จ");
    }
  };

  const confirmImport = () => {
    if (!preview) return;
    const result = applyShopeeImport(products, preview);
    saveProducts(result.products);
    setSummary(result.summary);
    setPreview(undefined);
    setHistoryTick((value) => value + 1);
    setImportStatus(`อัปเดตสำเร็จ ${result.summary.updatedOffers} ข้อเสนอ และบันทึกประวัติแล้ว`);
  };

  const metrics = [
    { label: "สินค้า", value: products.length, icon: ShoppingBag, tone: "text-blue-600 bg-blue-50" },
    { label: "ข้อเสนอ", value: offers.length, icon: Tags, tone: "text-violet-600 bg-violet-50" },
    { label: "ราคาเก่ากว่า 24 ชม.", value: staleOffers, icon: Clock3, tone: "text-amber-600 bg-amber-50" },
    { label: "ไม่มี Affiliate", value: missingAffiliate, icon: Link2Off, tone: "text-rose-600 bg-rose-50" },
    { label: "รอตรวจสอบ", value: pendingReview.length, icon: PackageSearch, tone: "text-cyan-600 bg-cyan-50" },
    { label: "ข้อผิดพลาดล่าสุด", value: importErrors, icon: AlertTriangle, tone: "text-orange-600 bg-orange-50" }
  ];

  return (
    <AdminLayout>
      <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-6">
        {metrics.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="rounded-lg border border-line bg-white p-4 shadow-sm">
            <span className={`grid h-9 w-9 place-items-center rounded-md ${tone}`}><Icon size={18} /></span>
            <p className="mt-3 text-2xl font-black text-ink">{value.toLocaleString()}</p>
            <p className="text-xs text-muted">{label}</p>
          </div>
        ))}
      </section>

      <section className="mb-6 rounded-lg border border-blue-100 bg-blue-50 p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-black text-ink">นำเข้าราคา Shopee</h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-muted">รองรับ CSV และ Excel ระบบจับคู่แบบเข้มงวดด้วย Product ID + Seller ID และจะอัปเดตเฉพาะชื่อร้าน ราคา ราคาปกติ ลิงก์ Affiliate และเวลาเช็กล่าสุด</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary gap-2" onClick={() => downloadText("priceping-shopee-import-template.csv", SHOPEE_IMPORT_TEMPLATE)}><FileDown size={16} /> ดาวน์โหลดเทมเพลต</button>
            <label className="btn-primary cursor-pointer gap-2"><FileSpreadsheet size={16} /> เลือกไฟล์ CSV / Excel<input className="hidden" type="file" accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={(event) => { void selectImportFile(event.target.files?.[0]); event.currentTarget.value = ""; }} /></label>
          </div>
        </div>
        {importStatus ? <p className="mt-4 text-sm font-semibold text-primary">{importStatus}</p> : null}
      </section>

      {preview ? (
        <section className="mb-6 overflow-hidden rounded-lg border border-line bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-black text-ink">ตัวอย่างก่อนนำเข้า · {preview.fileName}</h2>
              <p className="text-sm text-muted">พร้อมอัปเดต {preview.readyRows} · ไม่พบคู่ {preview.unmatchedRows} · ซ้ำ {preview.duplicateRows} · ผิดพลาด {preview.invalidRows}</p>
            </div>
            <div className="flex gap-2">
              {preview.totalRows !== preview.readyRows ? <button type="button" className="btn-secondary" onClick={() => downloadText("priceping-import-errors.csv", createImportErrorCsv(preview))}>ดาวน์โหลด Error Report</button> : null}
              <button type="button" className="btn-secondary" onClick={() => setPreview(undefined)}>ยกเลิก</button>
              <button type="button" className="btn-primary" disabled={preview.readyRows === 0} onClick={confirmImport}>ยืนยันอัปเดต {preview.readyRows} รายการ</button>
            </div>
          </div>
          <div className="max-h-[420px] overflow-auto">
            <table className="min-w-full divide-y divide-line text-xs">
              <thead className="sticky top-0 bg-slate-50 text-left"><tr><th className="px-3 py-2">แถว</th><th className="px-3 py-2">Product / Seller ID</th><th className="px-3 py-2">ร้านค้า</th><th className="px-3 py-2">ราคาใหม่</th><th className="px-3 py-2">ราคาเดิม</th><th className="px-3 py-2">จับคู่กับ</th><th className="px-3 py-2">สถานะ</th></tr></thead>
              <tbody className="divide-y divide-line">
                {preview.rows.slice(0, 100).map((row) => (
                  <tr key={`${row.rowNumber}-${row.itemId}`} className={row.status === "ready" ? "bg-white" : "bg-amber-50/50"}>
                    <td className="px-3 py-2">{row.rowNumber}</td>
                    <td className="px-3 py-2"><p className="font-semibold">{row.itemId || "-"}</p><p className="text-muted">{row.shopId || "-"}</p></td>
                    <td className="px-3 py-2">{row.sellerName || "-"}</td>
                    <td className="px-3 py-2 font-bold">{row.price ? formatPrice(row.price) : "-"}</td>
                    <td className="px-3 py-2 text-muted">{row.previousPrice ? formatPrice(row.previousPrice) : "-"}</td>
                    <td className="max-w-56 px-3 py-2"><span className="line-clamp-2">{row.productNameMatched || "-"}</span></td>
                    <td className="px-3 py-2"><span className={`rounded px-2 py-1 font-bold ${row.status === "ready" ? "bg-emerald-100 text-emerald-700" : row.status === "unmatched" ? "bg-amber-100 text-amber-700" : "bg-rose-100 text-rose-700"}`}>{row.status}</span>{row.errors.length ? <p className="mt-1 max-w-48 text-rose-600">{row.errors.join(", ")}</p> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {summary ? (
        <section className="mb-6 grid gap-3 sm:grid-cols-4">
          {[['แถวทั้งหมด', summary.totalRows], ['จับคู่ได้', summary.matchedRows], ['อัปเดตแล้ว', summary.updatedOffers], ['ข้าม/ไม่พบ', summary.skippedRows + summary.unmatchedRows.length]].map(([label, value]) => <div key={String(label)} className="rounded-lg border border-line bg-white p-4"><p className="text-2xl font-black text-ink">{value}</p><p className="text-sm text-muted">{label}</p></div>)}
        </section>
      ) : null}

      <section className="mb-6 rounded-lg border border-line bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div><h2 className="text-lg font-bold text-ink">จัดการแถบหมวดหมู่หน้าเว็บ</h2><p className="text-sm text-muted">แสดงเฉพาะหมวดหมู่หรือแพลตฟอร์มที่มีสินค้าอย่างน้อยหนึ่งรายการ</p></div>
          <p className="text-sm font-semibold text-primary">กำลังแสดง {availableItems.filter((item) => enabledIds.includes(item.id)).length} รายการ</p>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {availableItems.map((item) => <label key={item.id} className="flex cursor-pointer items-center justify-between gap-3 rounded border border-line bg-slate-50 px-3 py-2 text-sm hover:border-primary"><span><span className="font-semibold text-ink">{item.label}</span><span className="ml-2 text-muted">({item.count})</span></span><input type="checkbox" checked={enabledIds.includes(item.id)} onChange={() => toggleCategoryNavItem(item.id)} className="h-4 w-4 accent-primary" /></label>)}
        </div>
      </section>

      <div className="mb-6 overflow-hidden rounded-lg border border-line bg-white shadow-sm">
        <div className="border-b border-line px-4 py-3"><h2 className="font-black text-ink">จัดการสินค้า</h2></div>
        <div className="overflow-x-auto"><table className="min-w-full divide-y divide-line text-sm"><thead className="bg-slate-50"><tr><th className="px-4 py-3 text-left">สินค้า</th><th className="px-4 py-3 text-left">หมวดหมู่</th><th className="px-4 py-3 text-left">ข้อเสนอ</th><th className="px-4 py-3 text-left">ราคาดีที่สุด</th><th className="px-4 py-3 text-right">จัดการ</th></tr></thead><tbody className="divide-y divide-line">{products.map((product) => { const cheapest = getCheapestOffer(product); return <tr key={product.id}><td className="px-4 py-3"><p className="font-semibold text-ink">{product.name}</p><p className="text-muted">{product.brand}</p></td><td className="px-4 py-3 text-muted">{product.category}</td><td className="px-4 py-3 text-muted">{product.offers.length}</td><td className="px-4 py-3 font-semibold">{cheapest ? formatPrice(cheapest.price, cheapest.currency) : "-"}</td><td className="px-4 py-3"><div className="flex justify-end gap-2"><Link className="btn-secondary" to={`/admin/products/${product.id}/edit`}>แก้ไข</Link><button className="btn-danger" type="button" onClick={() => deleteProduct(product.id)}>ลบ</button></div></td></tr>; })}</tbody></table></div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-line bg-white p-4 shadow-sm"><h2 className="font-black text-ink">ประวัติการนำเข้า</h2><div className="mt-3 space-y-2">{importHistory.slice(0, 8).map((item) => <div key={item.id} className="flex items-center justify-between rounded border border-line p-3 text-sm"><div><p className="font-semibold text-ink">{item.fileName}</p><p className="text-xs text-muted">{new Date(item.importedAt).toLocaleString("th-TH")}</p></div><div className="text-right"><p className="font-bold text-emerald-600">อัปเดต {item.updatedOffers}</p><p className="text-xs text-muted">ผิดพลาด {item.invalidRows + item.unmatchedRows}</p></div></div>)}{importHistory.length === 0 ? <p className="text-sm text-muted">ยังไม่มีประวัติการนำเข้า</p> : null}</div></section>
        <section className="rounded-lg border border-line bg-white p-4 shadow-sm"><h2 className="font-black text-ink">ประวัติราคา</h2><div className="mt-3 space-y-2">{priceHistory.slice(0, 8).map((item) => <div key={item.id} className="flex items-center justify-between rounded border border-line p-3 text-sm"><div><p className="font-semibold text-ink">Item {item.itemId || "-"}</p><p className="text-xs text-muted">{new Date(item.changedAt).toLocaleString("th-TH")}</p></div><p><span className="text-muted line-through">{formatPrice(item.previousPrice)}</span> <span className="font-black text-emerald-600">{formatPrice(item.newPrice)}</span></p></div>)}{priceHistory.length === 0 ? <p className="text-sm text-muted">ยังไม่มีการเปลี่ยนแปลงราคา</p> : null}</div></section>
      </div>

      {pendingReview.length > 0 ? <section className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4"><h2 className="font-black text-amber-900">สินค้ารอตรวจสอบ ({pendingReview.length})</h2><div className="mt-3 grid gap-2 sm:grid-cols-2">{pendingReview.slice(0, 12).map((item) => <div key={item.id} className="rounded border border-amber-200 bg-white p-3 text-sm"><p className="font-semibold text-ink">{item.productName || `Product ID ${item.itemId || "-"}`}</p><p className="text-xs text-muted">Seller {item.shopId || "-"} · {item.reason}</p></div>)}</div></section> : null}
    </AdminLayout>
  );
}
