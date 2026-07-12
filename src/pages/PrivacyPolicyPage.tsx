import Header from "../components/Header";
import { clearPersonalizationData } from "../lib/personalization";

export default function PrivacyPolicyPage() {
  return (
    <>
      <Header />
      <main className="container-page py-8">
        <article className="max-w-3xl rounded-lg border border-line bg-white p-6">
          <h1 className="text-3xl font-black text-ink">Privacy Policy</h1>
          <p className="mt-3 text-muted">PricePing.co.th ใช้ข้อมูลที่เกิดขึ้นบนเว็บไซต์นี้เพื่อช่วยแนะนำสินค้าและเรียงผลลัพธ์ให้เหมาะกับผู้ใช้มากขึ้น</p>

          <h2 className="mt-6 text-xl font-bold text-ink">ข้อมูลที่เราเก็บ</h2>
          <p className="mt-2 text-muted">เราบันทึก event เช่น สินค้าที่ดู คำค้นหา หมวดหมู่ แบรนด์ แพลตฟอร์มที่คลิก ราคาโดยประมาณ สินค้าที่บันทึก และเวลาที่อยู่บนหน้าสินค้า</p>

          <h2 className="mt-6 text-xl font-bold text-ink">ข้อมูลที่เราไม่เก็บ</h2>
          <p className="mt-2 text-muted">ไม่เก็บข้อมูลส่วนตัวอ่อนไหว และไม่เก็บ search history จาก Google หรือแพลตฟอร์มอื่น เว้นแต่ผู้ใช้ให้ข้อมูลหรือเชื่อมต่ออย่างชัดเจน</p>

          <h2 className="mt-6 text-xl font-bold text-ink">ผู้ใช้ guest และสมาชิก</h2>
          <p className="mt-2 text-muted">Guest users ใช้ anonymous cookie ID หลังยินยอมคุกกี้ เมื่อเข้าสู่ระบบ event เดิมจะเชื่อมกับโปรไฟล์สมาชิกเพื่อให้คำแนะนำต่อเนื่อง</p>

          <h2 className="mt-6 text-xl font-bold text-ink">ล้างข้อมูล Personalization</h2>
          <p className="mt-2 text-muted">คุณสามารถล้าง event และ consent บนอุปกรณ์นี้ได้ทุกเมื่อ</p>
          <button type="button" className="btn-danger mt-4" onClick={clearPersonalizationData}>ล้างข้อมูล Personalization</button>
        </article>
      </main>
    </>
  );
}
