import type { Product } from "../types/product";

const now = new Date().toISOString();

export const sampleProducts: Product[] = [
  {
    id: "estee-lauder-anr-75ml",
    name: "Estee Lauder Advanced Night Repair 75 มล.",
    brand: "Estee Lauder",
    category: "บิวตี้",
    description:
      "เซรั่มเนื้อบางเบาสำหรับผิวที่ดูเรียบเนียนและชุ่มชื้น เหมาะสำหรับเปรียบเทียบราคาจากร้านทางการและมาร์เก็ตเพลสก่อนตัดสินใจซื้อ",
    images: [
      "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=80"
    ],
    tags: ["สกินแคร์", "ร้านค้าทางการ"],
    createdAt: now,
    updatedAt: now,
    offers: [
      {
        id: "offer-anr-central",
        platform: "Central",
        productUrl: "https://www.central.co.th/",
        affiliateUrl: "https://www.central.co.th/",
        imageUrl: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=900&q=80",
        price: 5200,
        originalPrice: 6500,
        discountPercent: 20,
        sellerName: "Central Beauty",
        tags: ["ร้านค้าทางการ", "Central"],
        lastCheckedAt: now
      },
      {
        id: "offer-anr-sasa",
        platform: "SaSa",
        productUrl: "https://www.sasa.com/",
        affiliateUrl: "https://www.sasa.com/",
        price: 4990,
        originalPrice: 6200,
        discountPercent: 20,
        sellerName: "SaSa Global",
        tags: ["บิวตี้", "SaSa"],
        lastCheckedAt: now
      }
    ]
  },
  {
    id: "dyson-airwrap",
    name: "Dyson Airwrap",
    brand: "Dyson",
    category: "บิวตี้เทค",
    description:
      "เครื่องจัดแต่งทรงผมมัลติสไตเลอร์สำหรับเป่า ม้วน จัดทรง และลดผมชี้ฟู พร้อมหัวต่อหลากหลายรูปแบบ",
    images: [
      "https://images.unsplash.com/photo-1522338140262-f46f5913618a?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?auto=format&fit=crop&w=900&q=80"
    ],
    tags: ["พรีเมียม", "ดูแลเส้นผม"],
    createdAt: now,
    updatedAt: now,
    offers: [
      {
        id: "offer-dyson-central",
        platform: "Central",
        productUrl: "https://www.central.co.th/",
        affiliateUrl: "https://www.central.co.th/",
        price: 18900,
        originalPrice: 20900,
        discountPercent: 10,
        sellerName: "Central Beauty Tech",
        tags: ["ร้านค้าทางการ", "Central"],
        lastCheckedAt: now
      }
    ]
  },
  {
    id: "iphone-15",
    name: "iPhone 15",
    brand: "Apple",
    category: "สมาร์ทโฟน",
    description:
      "Apple iPhone 15 มาพร้อม Dynamic Island กล้องคู่ขั้นสูง และพอร์ต USB-C สำหรับการใช้งานประจำวัน",
    images: [
      "https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=900&q=80",
      "https://images.unsplash.com/photo-1695822822491-d92cee704368?auto=format&fit=crop&w=900&q=80"
    ],
    tags: ["มือถือ", "Apple"],
    createdAt: now,
    updatedAt: now,
    offers: [
      {
        id: "offer-iphone-central",
        platform: "Central",
        productUrl: "https://www.central.co.th/",
        affiliateUrl: "https://www.central.co.th/",
        price: 28900,
        originalPrice: 32900,
        discountPercent: 12,
        sellerName: "Central Apple Authorized Reseller",
        tags: ["Central", "ส่งฟรี"],
        lastCheckedAt: now
      },
      {
        id: "offer-iphone-sasa",
        platform: "SaSa",
        productUrl: "https://www.sasa.com/",
        affiliateUrl: "https://www.sasa.com/",
        price: 27990,
        originalPrice: 32900,
        discountPercent: 15,
        sellerName: "SaSa Global",
        tags: ["ราคาดีที่สุด", "SaSa"],
        lastCheckedAt: now
      }
    ]
  }
];
