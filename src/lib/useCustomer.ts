import { useEffect, useState } from "react";
import { CUSTOMER_EVENT, getCustomerSession, getWishlistIds, type CustomerSession } from "./customer";

export function useCustomer() {
  const [session, setSession] = useState<CustomerSession | null>(() => getCustomerSession());
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => getWishlistIds());

  useEffect(() => {
    const refresh = () => {
      setSession(getCustomerSession());
      setWishlistIds(getWishlistIds());
    };

    window.addEventListener("storage", refresh);
    window.addEventListener(CUSTOMER_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(CUSTOMER_EVENT, refresh);
    };
  }, []);

  return {
    session,
    wishlistIds,
    isLoggedIn: Boolean(session)
  };
}
