export type Platform = "Central" | "SaSa" | "Shopee";

export interface Offer {
  id: string;
  platform: Platform;
  shopId?: string;
  itemId?: string;
  productUrl: string;
  affiliateUrl: string;
  imageUrl?: string;
  price: number;
  originalPrice?: number;
  currency?: string;
  availability?: string;
  discountPercent?: number;
  sellerName?: string;
  tags: string[];
  lastCheckedAt: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  description: string;
  descriptionHtml?: string;
  images: string[];
  tags: string[];
  createdAt: string;
  updatedAt: string;
  offers: Offer[];
}
