# PricePing expectation fixes

This revision aligns the uploaded project with the agreed homepage direction:

- Keeps the hero banner and Best Price Today section.
- Updates Best Price Today CI to the PricePing pink identity (no orange fire icon).
- Removes the extra Recommended and Recently Viewed content rails below the main catalog.
- Keeps the main catalog capped at the first 100 matched products.
- Increases catalog pagination from 6 to 24 products per page.
- Keeps brand, category, price, discount, newest, and recently-updated sorting.
- Product cards show every available marketplace offer (up to four rows), identify the cheapest offer, and include a clear Compare Prices CTA.
- Keeps the existing CSV/XLSX importer, preview, validation, error report, import history, pending review, and price history implementation.

## Verification note

The uploaded archive included macOS-built node_modules. Those dependencies cannot be used on Linux because Rollup's platform-specific binary is missing. Run `pnpm install` or `npm install` on the target machine, then run `npm run build`.
