# PricePing Product Capture Chrome Extension

Local Chrome extension for capturing Shopee offer data into PricePing.

## Load In Chrome

1. Open `chrome://extensions`.
2. Turn on `Developer mode`.
3. Click `Load unpacked`.
4. Select this folder:

   `/Users/nattano/Documents/Afiliate project/chrome-extension/priceping-capture`

5. Pin `PricePing Product Capture`.

## Use

1. Open your Shopee affiliate storefront:

   `https://collshp.com/nattano957206?view=storefront`

2. Click the extension icon.
3. Click `Export / Capture`.
4. The extension downloads a CSV.
5. Open PricePing admin and upload the CSV in `อัปเดตราคา Shopee จาก CSV`.

## Single Shopee Product Capture

1. Open a Shopee product page.
2. Click the extension icon.
3. Confirm the PricePing admin URL is:

   `http://127.0.0.1:5174/admin/products/new`

4. Click `Export / Capture`.
5. Review the prefilled admin form and save.

## Shopee Capture

- `shop_id` / seller ID is parsed from URLs like `i.{shop_id}.{item_id}`, `/product/{shop_id}/{item_id}`, or `/opaanlp/{shop_id}/{item_id}`.
- `item_id` / product ID is parsed from the same URL.
- Final price is read from visible Shopee price text.
- Original price is read from visible crossed-out price text when Shopee renders it.
- The current tab URL is kept as the affiliate URL, while the product URL is normalized to `https://shopee.co.th/i.{shop_id}.{item_id}`.
- On the `collshp.com` storefront, the extension exports saved storefront products only. It resolves each Shopee short affiliate link before download, then exports the correct `shop_id`, `item_id`, normalized product URL, visible final price, affiliate link, image URL, and timestamp.
- Recommendation cards that collshp inserts into the visible grid are excluded because they are not part of the saved storefront product list.
- collshp does not expose the exact original price. The CSV leaves `original_price` empty rather than calculating an inaccurate value from the rounded discount percentage.

## Notes

- This uses the active browser tab only when you click the extension.
- It does not call or expose any Shopee API secret.
- Price capture depends on what Shopee renders in your browser. If Shopee shows CAPTCHA, login walls, or hides the original price, the extension cannot reliably capture that hidden data.
- Central should remain the master product source for name, category, description, and main image.
