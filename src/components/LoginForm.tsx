import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginAdmin } from "../lib/products";

export default function LoginForm() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (loginAdmin(username, password)) {
      navigate("/admin");
      return;
    }
    setError("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
  };

  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-md rounded-lg border border-line bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold text-ink">เข้าสู่ระบบแอดมิน</h1>
      <p className="mt-1 text-sm text-muted">ใช้ admin / admin123 สำหรับ MVP นี้</p>
      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</p>}
      <div className="mt-5 space-y-4">
        <div>
          <label className="label" htmlFor="username">ชื่อผู้ใช้</label>
          <input id="username" className="field" value={username} onChange={(event) => setUsername(event.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="password">รหัสผ่าน</label>
          <input id="password" className="field" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </div>
        <button className="btn-primary w-full" type="submit">เข้าสู่ระบบ</button>
      </div>
    </form>
  );
}
