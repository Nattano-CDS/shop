import { FormEvent, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Heart, LineChart, LockKeyhole } from "lucide-react";
import Header from "../components/Header";
import { addToWishlist, loginCustomer } from "../lib/customer";

export default function CustomerLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const redirectTo = params.get("redirect") || "/wishlist";
  const wishlistProductId = params.get("wishlistProduct");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setError("กรุณากรอกอีเมลให้ถูกต้อง");
      return;
    }

    loginCustomer(email, name);
    if (wishlistProductId) addToWishlist(wishlistProductId);
    navigate(redirectTo, { replace: true });
  };

  return (
    <>
      <Header />
      <main className="container-page py-8">
        <section className="grid overflow-hidden border border-line bg-white shadow-sm lg:grid-cols-[0.9fr_1.1fr]">
          <div className="bg-primary p-8 text-white sm:p-10">
            <p className="text-sm font-bold uppercase tracking-[0.24em]">PRICEPING MEMBER</p>
            <h1 className="mt-5 text-3xl font-black leading-tight sm:text-4xl">เข้าสู่ระบบเพื่อบันทึกสินค้าและติดตามราคา</h1>
            <p className="mt-4 text-blue-50">เก็บ Wishlist ของคุณไว้ในที่เดียว แล้วกลับมาเช็กราคาถูกที่สุดจากทุกแพลตฟอร์มได้เร็วขึ้น</p>
            <div className="mt-8 grid gap-3 text-sm">
              <div className="flex items-center gap-3">
                <Heart size={18} />
                <span>บันทึกสินค้าที่สนใจ</span>
              </div>
              <div className="flex items-center gap-3">
                <LineChart size={18} />
                <span>กลับมาเปรียบเทียบราคาได้ง่าย</span>
              </div>
              <div className="flex items-center gap-3">
                <LockKeyhole size={18} />
                <span>สำหรับ MVP นี้ใช้เพียงอีเมล ไม่ต้องใช้รหัสผ่าน</span>
              </div>
            </div>
          </div>

          <form onSubmit={submit} className="p-6 sm:p-10">
            <h2 className="text-2xl font-black text-ink">เข้าสู่ระบบ / สมัครสมาชิก</h2>
            <p className="mt-2 text-sm text-muted">กรอกอีเมลเพื่อเริ่มใช้งาน Wishlist ของ PricePing.co.th</p>
            {wishlistProductId ? (
              <p className="mt-4 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
                หลังเข้าสู่ระบบ เราจะบันทึกสินค้านี้เข้า Wishlist ให้ทันที
              </p>
            ) : null}
            {error ? <p className="mt-4 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p> : null}

            <div className="mt-6 space-y-4">
              <div>
                <label className="label" htmlFor="customer-email">อีเมล</label>
                <input
                  id="customer-email"
                  className="field"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="label" htmlFor="customer-name">ชื่อที่ต้องการให้แสดง</label>
                <input
                  id="customer-name"
                  className="field"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="เช่น คุณนัท"
                />
              </div>
              <button type="submit" className="btn-primary w-full py-3">เข้าสู่ระบบและไปต่อ</button>
              <Link to="/" className="btn-secondary w-full py-3">กลับไปดูสินค้า</Link>
            </div>
          </form>
        </section>
      </main>
    </>
  );
}
