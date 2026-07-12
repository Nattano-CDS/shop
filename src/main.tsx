import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import App from "./pages/App";
import ProductDetailPage from "./pages/ProductDetailPage";
import CustomerLoginPage from "./pages/CustomerLoginPage";
import WishlistPage from "./pages/WishlistPage";
import AdminLoginPage from "./pages/AdminLoginPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import AdminProductNewPage from "./pages/AdminProductNewPage";
import AdminProductEditPage from "./pages/AdminProductEditPage";
import AdminPersonalizationPage from "./pages/AdminPersonalizationPage";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import CookiePolicyPage from "./pages/CookiePolicyPage";
import CookieConsentBanner from "./components/CookieConsentBanner";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/product/:id" element={<ProductDetailPage />} />
        <Route path="/login" element={<CustomerLoginPage />} />
        <Route path="/wishlist" element={<WishlistPage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/cookies" element={<CookiePolicyPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/personalization" element={<AdminPersonalizationPage />} />
        <Route path="/admin/products/new" element={<AdminProductNewPage />} />
        <Route path="/admin/products/:id/edit" element={<AdminProductEditPage />} />
      </Routes>
      <CookieConsentBanner />
    </BrowserRouter>
  </React.StrictMode>
);
