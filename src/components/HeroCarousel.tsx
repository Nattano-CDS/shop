import { BadgeCheck, ChevronLeft, ChevronRight, Search, Tags } from "lucide-react";
import { useEffect, useState } from "react";

const slides = [
  { title: "เปรียบเทียบราคาสินค้าจากทุกแพลตฟอร์ม", subtitle: "หาที่ไหนถูก เรารวมไว้ให้คุณแล้ว" },
  { title: "เช็กราคาล่าสุดก่อนตัดสินใจซื้อ", subtitle: "เห็นหลายร้าน หลายราคา ในหน้าเดียว" },
  { title: "เลือกดีลที่คุ้มที่สุดสำหรับคุณ", subtitle: "ค้นหาง่าย เปรียบเทียบไว ไปยังร้านค้าได้ทันที" }
];

export default function HeroCarousel() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setActive((value) => (value + 1) % slides.length), 6500);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="container-page pt-3">
      <div className="relative min-h-[330px] overflow-hidden rounded-xl bg-[#fff2f4] shadow-sm md:min-h-[228px]">
        <img src="/images/priceping-hero-shopping-v2.jpg" alt="โทรศัพท์เปรียบเทียบราคากับกระปุกออมสิน" className="absolute inset-y-0 right-[5%] hidden h-full w-[75%] object-fill md:block" decoding="async" fetchPriority="high" />
        <div className="relative z-10 max-w-[720px] px-6 py-7 md:px-16 md:py-6 lg:px-16">
          <h1 className="max-w-[640px] text-2xl font-black leading-tight text-slate-950 md:text-[29px]">{slides[active].title}</h1>
          <p className="mt-2 text-lg font-medium text-slate-800 md:text-[21px]">{slides[active].subtitle}</p>
          <div id="how-it-works" className="mt-5 grid grid-cols-3 gap-4 md:max-w-[600px] md:gap-7">
            {[
              { icon: Search, title: "ค้นหาง่าย", text: "เจอสินค้าที่ต้องการ\nในไม่กี่วินาที" },
              { icon: Tags, title: "เปรียบเทียบราคา", text: "จากหลายแพลตฟอร์ม\nในที่เดียว" },
              { icon: BadgeCheck, title: "มั่นใจได้", text: "อัปเดตราคาใหม่\nตลอดเวลา" }
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-pink-500 text-white"><Icon size={20} /></span>
                <span><span className="block text-sm font-black text-slate-950">{title}</span><span className="mt-1 hidden whitespace-pre-line text-xs leading-5 text-slate-700 sm:block">{text}</span></span>
              </div>
            ))}
          </div>
        </div>

        <button type="button" onClick={() => setActive((active + slides.length - 1) % slides.length)} className="absolute left-3 top-1/2 z-20 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white text-slate-400 shadow" aria-label="สไลด์ก่อนหน้า"><ChevronLeft size={20} /></button>
        <button type="button" onClick={() => setActive((active + 1) % slides.length)} className="absolute right-3 top-1/2 z-20 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white text-slate-700 shadow" aria-label="สไลด์ถัดไป"><ChevronRight size={20} /></button>
        <div className="absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 gap-2">
          {slides.map((slide, index) => <button key={slide.title} type="button" onClick={() => setActive(index)} className={`h-2 rounded-full ${active === index ? "w-3 bg-pink-500" : "w-3 bg-slate-200"}`} aria-label={`สไลด์ ${index + 1}`} />)}
        </div>
      </div>
    </section>
  );
}
