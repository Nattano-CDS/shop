import { Link, useNavigate } from "react-router-dom";
import { Heart, LogOut, ShoppingBag } from "lucide-react";
import Header from "../components/Header";
import ProductCard from "../components/ProductCard";
import { logoutCustomer, removeFromWishlist } from "../lib/customer";
import { useCustomer } from "../lib/useCustomer";
import { useProducts } from "../lib/useProducts";

export default function WishlistPage() {
  const navigate = useNavigate();
  const products = useProducts();
  const { session, wishlistIds, isLoggedIn } = useCustomer();
  const wishlistProducts = wishlistIds
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is (typeof products)[number] => Boolean(product));

  if (!isLoggedIn) {
    return (
      <>
        <Header />
        <main className="container-page py-10">
          <section className="mx-auto max-w-xl border border-line bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-primary">
              <Heart size={26} />
            </div>
            <h1 className="mt-5 text-2xl font-black text-ink">เข้าสู่ระบบเพื่อดู Wishlist</h1>
            <p className="mt-2 text-sm text-muted">บันทึกสินค้าที่สนใจ และกลับมาเปรียบเทียบราคาได้ทุกเวลา</p>
            <Link className="btn-primary mt-6 w-full py-3" to="/login?redirect=/wishlist">เข้าสู่ระบบ / สมัครสมาชิก</Link>
          </section>
        </main>
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="container-page py-8">
        <section className="flex flex-col justify-between gap-4 border-b border-line pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">MY WISHLIST</p>
            <h1 className="mt-2 text-3xl font-black text-ink">สินค้าที่บันทึกไว้</h1>
            <p className="mt-1 text-sm text-muted">สวัสดี {session?.name} คุณมีสินค้า {wishlistProducts.length} รายการใน Wishlist</p>
          </div>
          <button
            type="button"
            className="btn-secondary gap-2"
            onClick={() => {
              logoutCustomer();
              navigate("/");
            }}
          >
            <LogOut size={16} />
            ออกจากระบบ
          </button>
        </section>

        {wishlistProducts.length === 0 ? (
          <section className="mt-8 border border-dashed border-line bg-white p-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-muted">
              <ShoppingBag size={26} />
            </div>
            <h2 className="mt-5 text-xl font-black text-ink">ยังไม่มีสินค้าใน Wishlist</h2>
            <p className="mt-2 text-sm text-muted">กดปุ่มบันทึกสินค้าบนหน้า PDP เพื่อเก็บไว้ดูภายหลัง</p>
            <Link className="btn-primary mt-6" to="/">เลือกดูสินค้า</Link>
          </section>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {wishlistProducts.map((product) => (
              <div key={product.id} className="relative">
                <ProductCard product={product} />
                <button
                  type="button"
                  className="mt-2 w-full border border-line bg-white px-3 py-2 text-sm font-semibold text-muted transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                  onClick={() => removeFromWishlist(product.id)}
                >
                  ลบออกจาก Wishlist
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
