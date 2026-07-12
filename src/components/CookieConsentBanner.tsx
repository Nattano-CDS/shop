import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getConsent, setConsent } from "../lib/personalization";

export default function CookieConsentBanner() {
  const [consent, setLocalConsent] = useState(() => getConsent());

  useEffect(() => {
    const refresh = () => setLocalConsent(getConsent());
    window.addEventListener("priceping-personalization-updated", refresh);
    return () => window.removeEventListener("priceping-personalization-updated", refresh);
  }, []);

  if (consent !== "unset") return null;

  const choose = (value: "accepted" | "declined") => {
    setConsent(value);
    setLocalConsent(value);
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-4xl rounded-lg border border-line bg-white p-4 shadow-lg">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-bold text-ink">คุกกี้เพื่อแนะนำสินค้าที่เหมาะกับคุณ</p>
          <p className="mt-1 text-sm text-muted">
            PricePing ใช้ข้อมูลพฤติกรรมบนเว็บไซต์นี้เท่านั้น เช่น สินค้าที่ดู คำค้นหา และแพลตฟอร์มที่คลิก โดยไม่เก็บข้อมูลส่วนตัวอ่อนไหว
          </p>
          <div className="mt-2 flex gap-3 text-xs font-semibold text-primary">
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/cookies">Cookie Policy</Link>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <button type="button" className="btn-secondary" onClick={() => choose("declined")}>ปฏิเสธ</button>
          <button type="button" className="btn-primary" onClick={() => choose("accepted")}>ยอมรับ</button>
        </div>
      </div>
    </div>
  );
}
