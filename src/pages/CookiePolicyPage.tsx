import Header from "../components/Header";
import { useState } from "react";
import { clearPersonalizationData, getConsent, setConsent } from "../lib/personalization";

export default function CookiePolicyPage() {
  const [consent, setLocalConsent] = useState(() => getConsent());
  const updateConsent = (value: "accepted" | "declined") => {
    setConsent(value);
    setLocalConsent(value);
  };
  const clearData = () => {
    clearPersonalizationData();
    setLocalConsent(getConsent());
  };

  return (
    <>
      <Header />
      <main className="container-page py-8">
        <article className="max-w-3xl rounded-lg border border-line bg-white p-6">
          <h1 className="text-3xl font-black text-ink">Cookie Policy</h1>
          <p className="mt-3 text-muted">PricePing ใช้คุกกี้ first-party สำหรับ anonymous user ID เพื่อจำพฤติกรรมบนเว็บไซต์นี้เท่านั้น</p>

          <h2 className="mt-6 text-xl font-bold text-ink">ใช้เพื่ออะไร</h2>
          <p className="mt-2 text-muted">คุกกี้ช่วยให้ระบบแสดง Recommended for you, Recently viewed, Similar products และ Best price today ได้เหมาะกับความสนใจของคุณ</p>

          <h2 className="mt-6 text-xl font-bold text-ink">สถานะ consent</h2>
          <p className="mt-2 text-muted">สถานะปัจจุบัน: <span className="font-bold text-ink">{consent === "accepted" ? "ยอมรับแล้ว" : consent === "declined" ? "ปฏิเสธแล้ว" : "ยังไม่ได้เลือก"}</span></p>

          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={() => updateConsent("accepted")}>ยอมรับ personalization cookies</button>
            <button type="button" className="btn-secondary" onClick={() => updateConsent("declined")}>ปฏิเสธ cookies</button>
            <button type="button" className="btn-danger" onClick={clearData}>ล้างข้อมูล</button>
          </div>
        </article>
      </main>
    </>
  );
}
