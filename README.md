# PricePing.co.th

MVP เว็บไซต์เปรียบเทียบราคาสินค้าสำหรับตลาดไทย สร้างด้วย React, Vite, TypeScript, Tailwind CSS และ localStorage

ผู้ใช้สามารถดูรายการสินค้า ค้นหา กรองหมวดหมู่ เปิดหน้ารายละเอียดสินค้า และเปรียบเทียบราคาจาก Central Online, Shopee, Lazada และ TikTok Shop ได้ ส่วนแอดมินสามารถเข้าสู่ระบบเพื่อเพิ่ม แก้ไข และลบสินค้าได้

## ฟีเจอร์หลัก

- หน้าแรกและ PLP ภาษาไทย พร้อมแบนเนอร์โปรโมชัน โทนขาว-แดง และกริดสินค้า
- ค้นหาตามชื่อสินค้า แบรนด์ หรือหมวดหมู่
- กรองตามหมวดหมู่และแพลตฟอร์ม
- เรียงตามราคาต่ำสุด สินค้าใหม่ล่าสุด หรือแบรนด์
- PDP พร้อมแกลเลอรีรูปภาพ รายละเอียดสินค้า ราคาเด่น และตารางเปรียบเทียบราคา
- ปุ่มดีลใช้ `affiliateUrl` ก่อนเสมอ และ fallback ไปที่ `productUrl`
- ลิงก์ดีลเปิดแท็บใหม่พร้อม `rel="sponsored noopener noreferrer"`
- ระบบแอดมินล็อกอินด้วย `admin` / `admin123`
- แอดมินเพิ่ม แก้ไข ลบสินค้า และจัดการข้อเสนอจากหลายแพลตฟอร์มได้
- ข้อมูล MVP บันทึกใน `localStorage`

## เทคโนโลยี

- React + Vite
- TypeScript
- Tailwind CSS
- React Router
- localStorage เป็นฐานข้อมูล MVP

## วิธีรันในเครื่อง

```bash
npm install
npm run dev
```

จากนั้นเปิด URL ที่แสดงในเทอร์มินัล โดยปกติคือ:

```text
http://localhost:5173
```

## วิธี build

```bash
npm run build
```

ดู production preview:

```bash
npm run preview
```

## Deploy ไป GitHub Pages

โปรเจกต์นี้เป็น static app และ deploy ไป GitHub Pages ได้

1. สร้าง GitHub repository ชื่อ `price-compare-affiliate-hub`
2. Push โปรเจกต์ขึ้น repository
3. Build ด้วย base path สำหรับ GitHub Pages:

```bash
GITHUB_PAGES=true npm run build
```

4. Deploy โฟลเดอร์ `dist`

ตัวอย่างด้วย `gh-pages`:

```bash
npm install --save-dev gh-pages
GITHUB_PAGES=true npm run build
npx gh-pages -d dist
```

ถ้า repository ใช้ชื่ออื่น ให้แก้ค่า `base` ใน `vite.config.ts`

## แอดมิน

เปิด:

```text
/admin/login
```

บัญชีทดสอบ:

```text
username: admin
password: admin123
```

## Future Upgrade Plan

- เปลี่ยน localStorage เป็น Firebase หรือ Supabase
- เพิ่มระบบ crawler ราคา
- เพิ่ม AI product matching
- เชื่อมต่อ Shopee, Lazada และ TikTok affiliate API เมื่อได้รับอนุมัติ
- เพิ่ม scheduled price update
- เพิ่มระบบ role management สำหรับแอดมิน

## หมายเหตุ

MVP นี้ยังไม่มี backend, scraping, หรือ paid API แอดมินต้องกรอก URL ราคา รูปภาพ ร้านค้า และแท็กโปรโมชันด้วยตนเองก่อน
