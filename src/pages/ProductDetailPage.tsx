import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronRight, Heart, ShieldCheck, Truck } from "lucide-react";
import Header from "../components/Header";
import OfferTable from "../components/OfferTable";
import PlatformLogo from "../components/PlatformLogo";
import ProductRail from "../components/ProductRail";
import { getCheapestOffer, formatPrice, getDealUrl, normalizeImageUrl, formatUpdatedAgo } from "../lib/products";
import { addToWishlist } from "../lib/customer";
import { getSimilarProducts, trackUserEvent } from "../lib/personalization";
import { useCustomer } from "../lib/useCustomer";
import { useLiveOffers } from "../lib/useLiveOffers";
import { useProducts } from "../lib/useProducts";

function sanitizeProductHtml(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/\son\w+=["'][^"']*["']/gi, "")
    .replace(/\s(href|src)=["']javascript:[^"']*["']/gi, "")
    .replace(/<(?!\/?(p|br|ul|ol|li|strong|b|em|i|span|div|h2|h3|h4|table|thead|tbody|tr|td|th)\b)[^>]*>/gi, "");
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const products = useProducts();
  const { isLoggedIn, wishlistIds } = useCustomer();
  const product = products.find((item) => item.id === id);
  const [activeImage, setActiveImage] = useState(0);
  const [reportStatus, setReportStatus] = useState("");
  const { offers: liveOffers, status: liveStatus } = useLiveOffers(product);
  const trackingPrice = product ? getCheapestOffer({ ...product, offers: liveOffers })?.price : undefined;

  const images = useMemo(() => {
    if (!product) return [];
    const offerImages = product.offers.map((offer) => offer.imageUrl).filter(Boolean) as string[];
    return Array.from(new Set([...product.images, ...offerImages].map(normalizeImageUrl).filter(Boolean)));
  }, [product]);

  useEffect(() => {
    if (!product) return;
    trackUserEvent({
      event_type: "product_viewed",
      product_id: product.id,
      category: product.category,
      brand: product.brand,
      price: trackingPrice,
      metadata: { source: "pdp" }
    });
    trackUserEvent({ event_type: "category_viewed", category: product.category, product_id: product.id, metadata: { source: "pdp" } });
    trackUserEvent({ event_type: "brand_viewed", brand: product.brand, product_id: product.id, metadata: { source: "pdp" } });
    const startedAt = Date.now();
    return () => {
      const seconds = Math.round((Date.now() - startedAt) / 1000);
      if (seconds >= 3) {
        trackUserEvent({
          event_type: "product_time_spent",
          product_id: product.id,
          category: product.category,
          brand: product.brand,
          price: trackingPrice,
          metadata: { seconds }
        });
      }
    };
  }, [product?.id, trackingPrice]);

  if (!product) {
    return (
      <>
        <Header />
        <main className="container-page py-10">
          <div className="rounded-lg border border-line bg-white p-8 text-center">
            <h1 className="text-2xl font-bold text-ink">ไม่พบสินค้า</h1>
            <Link className="btn-primary mt-4" to="/">กลับไปหน้าสินค้า</Link>
          </div>
        </main>
      </>
    );
  }

  const liveProduct = { ...product, offers: liveOffers };
  const cheapest = getCheapestOffer(liveProduct);
  const sortedOffers = [...liveOffers].sort((a, b) => a.price - b.price);
  const isSaved = wishlistIds.includes(product.id);
  const similarProducts = getSimilarProducts(product, products, 6);

  const saveProduct = () => {
    if (!isLoggedIn) {
      navigate(`/login?redirect=${encodeURIComponent(`/product/${product.id}`)}&wishlistProduct=${encodeURIComponent(product.id)}`);
      return;
    }
    addToWishlist(product.id);
  };

  const reportIncorrectPrice = () => {
    const key = "priceping_price_reports";
    const existing = JSON.parse(window.localStorage.getItem(key) || "[]") as Array<Record<string, unknown>>;
    window.localStorage.setItem(key, JSON.stringify([{ productId: product.id, offerId: cheapest?.id, reportedAt: new Date().toISOString() }, ...existing].slice(0, 200)));
    setReportStatus("ขอบคุณ เราได้รับรายงานแล้ว");
  };

  return (
    <>
      <Header />
      <main className="container-page py-5">
        <nav className="flex flex-wrap items-center gap-1 text-xs text-muted">
          <Link to="/" className="hover:text-primary">หน้าแรก</Link>
          <ChevronRight size={14} />
          <span>{product.category}</span>
          <ChevronRight size={14} />
          <span className="line-clamp-1 text-ink">{product.name}</span>
        </nav>

        <section className="mt-6 grid gap-7 bg-white lg:grid-cols-[110px_minmax(0,1fr)_420px]">
          <div className="order-2 flex gap-3 overflow-x-auto lg:order-1 lg:block lg:space-y-4 lg:overflow-visible">
            {images.map((image, index) => (
              <button
                key={image}
                type="button"
                onClick={() => setActiveImage(index)}
                className={`h-20 w-20 shrink-0 overflow-hidden border bg-white p-1 transition hover:border-primary lg:h-24 lg:w-24 ${
                  activeImage === index ? "border-ink ring-1 ring-ink" : "border-line"
                }`}
              >
                <img src={image} alt={`${product.name} ${index + 1}`} className="h-full w-full object-contain" />
              </button>
            ))}
          </div>

          <div className="order-1 lg:order-2">
            <div className="flex min-h-[420px] items-center justify-center bg-white p-4 lg:min-h-[620px]">
              <img
                src={images[activeImage] || product.images[0]}
                alt={product.name}
                className="max-h-[560px] w-full object-contain"
              />
            </div>
          </div>

          <aside className="order-3 bg-white pt-1">
            <p className="text-lg font-black uppercase tracking-[0.12em] text-ink">{product.brand}</p>
            <h1 className="mt-2 text-2xl font-medium leading-snug text-slate-700">{product.name}</h1>
            <p className="mt-3 text-sm text-muted">จัดจำหน่ายโดย: <span className="font-semibold text-ink">PricePing Partner</span></p>

            {cheapest && (
              <div className="mt-5 space-y-2">
                <div className="flex items-center gap-2">
                  {cheapest.discountPercent ? (
                    <span className="bg-black px-2 py-1 text-xs font-bold text-white">-{cheapest.discountPercent}%</span>
                  ) : null}
                  <span className="bg-slate-100 px-2 py-1 text-xs font-bold uppercase text-slate-700">ราคาดีที่สุด</span>
                </div>
                <div className="flex flex-wrap items-baseline gap-3">
                  <p className="text-3xl font-black text-ink">{formatPrice(cheapest.price, cheapest.currency)}</p>
                  {cheapest.originalPrice ? (
                    <p className="text-sm text-muted line-through">{formatPrice(cheapest.originalPrice, cheapest.currency)}</p>
                  ) : null}
                  {cheapest.originalPrice ? (
                    <p className="text-sm font-semibold text-primary">ประหยัด {formatPrice(cheapest.originalPrice - cheapest.price, cheapest.currency)}</p>
                  ) : null}
                </div>
                <div className="flex items-center gap-2 text-sm text-muted">
                  <span>ถูกที่สุดที่</span>
                  <PlatformLogo platform={cheapest.platform} size="md" />
                </div>
                <p className="text-xs text-muted">{formatUpdatedAgo(cheapest.lastCheckedAt)}</p>
              </div>
            )}

            <div className="mt-5 border border-line bg-slate-50 p-4">
              <p className="text-sm font-bold text-ink">ดีลจากแพลตฟอร์ม</p>
              <div className="mt-3 space-y-2">
                {sortedOffers.slice(0, 3).map((offer) => (
                  <a
                    key={offer.id}
                    href={getDealUrl(offer)}
                    target="_blank"
                    rel="sponsored nofollow noopener"
                    onClick={() => {
                      trackUserEvent({
                        event_type: "affiliate_outbound_click",
                        product_id: product.id,
                        offer_id: offer.id,
                        platform: offer.platform,
                        category: product.category,
                        brand: product.brand,
                        price: offer.price,
                        metadata: { source: "pdp_deal_box" }
                      });
                      trackUserEvent({
                        event_type: "platform_clicked",
                        product_id: product.id,
                        offer_id: offer.id,
                        platform: offer.platform,
                        category: product.category,
                        brand: product.brand,
                        price: offer.price,
                        metadata: { source: "pdp_deal_box" }
                      });
                    }}
                    className="flex items-center justify-between gap-3 bg-white px-3 py-2 text-sm transition hover:ring-1 hover:ring-primary"
                  >
                    <PlatformLogo platform={offer.platform} size="md" />
                    <span className="font-black text-primary">{formatPrice(offer.price, offer.currency)}</span>
                  </a>
                ))}
              </div>
            </div>

            <a href="#price-table" className="mt-5 flex w-full items-center justify-center bg-black px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800">
              ตารางเปรียบเทียบราคา
            </a>

            <button
              type="button"
              onClick={saveProduct}
              className={`mt-3 flex w-full items-center justify-center gap-2 border px-5 py-3 text-sm font-semibold transition ${
                isSaved ? "border-secondary bg-emerald-50 text-secondary" : "border-line bg-white text-ink hover:border-ink"
              }`}
            >
              <Heart size={18} fill={isSaved ? "currentColor" : "none"} />
              {isSaved ? "บันทึกไว้ใน Wishlist แล้ว" : "บันทึกสินค้าไว้เปรียบเทียบ"}
            </button>

            <div className="mt-6 grid gap-3 border-y border-line py-4 text-sm text-slate-700">
              <div className="flex items-center gap-3">
                <Truck size={18} className="text-primary" />
                <span>เชื่อมต่อไปยังร้านค้าทางการของแต่ละแพลตฟอร์ม</span>
              </div>
              <div className="flex items-center gap-3">
                <ShieldCheck size={18} className="text-secondary" />
                <span>ราคาอัปเดตจากข้อมูลล่าสุดในระบบ</span>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {product.tags.map((tag) => (
                <span key={tag} className="rounded bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">{tag}</span>
              ))}
            </div>
          </aside>
        </section>

        <section className="mt-8 border-t border-line pt-6">
          <div className="grid gap-3 bg-white py-5 sm:grid-cols-3">
            <div className="text-center text-sm text-muted">
              <p className="text-lg font-black text-ink">{product.offers.length}</p>
              แพลตฟอร์มที่พบราคา
            </div>
            <div className="text-center text-sm text-muted">
              <p className="text-lg font-black text-ink">{cheapest ? formatPrice(cheapest.price, cheapest.currency) : "-"}</p>
              ราคาต่ำสุดตอนนี้
            </div>
            <div className="text-center text-sm text-muted">
              <p className="text-lg font-black text-ink">{product.category}</p>
              หมวดหมู่สินค้า
            </div>
          </div>
        </section>

        <section id="price-table" className="mt-8 scroll-mt-28">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div><h2 className="text-2xl font-bold text-ink">ตารางเปรียบเทียบราคา</h2><p className="mt-1 text-xs text-muted">ลิงก์บางรายการเป็นลิงก์ Affiliate และ PricePing อาจได้รับค่าคอมมิชชันโดยไม่มีค่าใช้จ่ายเพิ่มสำหรับคุณ</p></div>
            <button type="button" className="text-sm font-semibold text-rose-600 hover:underline" onClick={reportIncorrectPrice}>รายงานราคาไม่ถูกต้อง</button>
          </div>
          {reportStatus ? <p className="mb-3 rounded bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">{reportStatus}</p> : null}
          <OfferTable product={product} offers={liveOffers} liveStatus={liveStatus} />
        </section>

        <section className="mt-8 max-w-4xl border-t border-line pt-6">
          <div className="grid gap-4 md:grid-cols-[260px_1fr]">
            <div className="bg-slate-50 px-5 py-4 text-sm font-bold text-ink">รายละเอียดสินค้า</div>
            {product.descriptionHtml ? (
              <div className="leading-7 text-slate-700 [&_li]:ml-5 [&_li]:list-disc [&_p]:mb-3 [&_table]:w-full [&_td]:border [&_td]:border-line [&_td]:p-2 [&_th]:border [&_th]:border-line [&_th]:p-2" dangerouslySetInnerHTML={{ __html: sanitizeProductHtml(product.descriptionHtml) }} />
            ) : (
              <div className="leading-7 text-slate-700">{product.description}</div>
            )}
          </div>
        </section>
        <ProductRail title="Similar products" subtitle="สินค้าใกล้เคียงจากหมวดหมู่ แบรนด์ และพฤติกรรมล่าสุดของคุณ" products={similarProducts} />
      </main>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white p-3 shadow-2xl lg:hidden">
        <div className="container-page flex items-center gap-3 px-0">
          <div className="min-w-0 flex-1"><p className="text-[11px] text-muted">ราคาดีที่สุด</p><p className="truncate text-lg font-black text-pink-600">{cheapest ? formatPrice(cheapest.price, cheapest.currency) : "-"}</p></div>
          <a href="#price-table" className="rounded-md bg-slate-950 px-5 py-3 text-sm font-bold text-white">เปรียบเทียบราคา</a>
        </div>
      </div>
    </>
  );
}
