import { Link, useParams } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import ProductForm from "../components/ProductForm";
import { useProducts } from "../lib/useProducts";

export default function AdminProductEditPage() {
  const { id } = useParams();
  const product = useProducts().find((item) => item.id === id);

  return (
    <AdminLayout>
      {product ? (
        <ProductForm product={product} />
      ) : (
        <div className="rounded-lg border border-line bg-white p-8 text-center">
          <h2 className="text-xl font-bold text-ink">ไม่พบสินค้า</h2>
          <Link to="/admin" className="btn-primary mt-4">กลับไปหน้าแอดมิน</Link>
        </div>
      )}
    </AdminLayout>
  );
}
