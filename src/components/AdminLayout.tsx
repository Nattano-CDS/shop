import { ReactNode, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { isAdminLoggedIn, logoutAdmin } from "../lib/products";
import Header from "./Header";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAdminLoggedIn()) navigate("/admin/login", { replace: true });
  }, [navigate]);

  const handleLogout = () => {
    logoutAdmin();
    navigate("/admin/login");
  };

  return (
    <>
      <Header />
      <main className="container-page py-6">
        <div className="mb-6 flex flex-col gap-3 rounded-lg border border-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-muted">ระบบแอดมิน</p>
            <h1 className="text-2xl font-bold text-ink">จัดการสินค้าและราคา</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin" className="btn-secondary">สินค้า</Link>
            <Link to="/admin/personalization" className="btn-secondary">Personalization</Link>
            <Link to="/admin/products/new" className="btn-primary">เพิ่มสินค้า</Link>
            <button onClick={handleLogout} className="btn-secondary" type="button">ออกจากระบบ</button>
          </div>
        </div>
        {children}
      </main>
    </>
  );
}
