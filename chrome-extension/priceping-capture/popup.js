const adminUrlInput = document.getElementById("adminUrl");
const captureButton = document.getElementById("captureButton");
const statusEl = document.getElementById("status");
const previewEl = document.getElementById("preview");

const setStatus = (message) => {
  statusEl.textContent = message;
};

const encodePayload = (payload) => {
  const json = JSON.stringify(payload);
  return btoa(unescape(encodeURIComponent(json)));
};

const downloadCsv = (filename, csv) => {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const parseShopeeIdsFromUrl = (url) => {
  try {
    const parsed = new URL(url);
    const pathname = decodeURIComponent(parsed.pathname);
    const productPath = pathname.match(/\/(?:product|opaanlp)\/(\d+)\/(\d+)/);
    if (productPath) return { shopId: productPath[1], itemId: productPath[2] };
    const itemPath = pathname.match(/(?:^|[.-])i\.(\d+)\.(\d+)(?:$|[/?#])/);
    if (itemPath) return { shopId: itemPath[1], itemId: itemPath[2] };
    const shopId = parsed.searchParams.get("shopid") || parsed.searchParams.get("shop_id");
    const itemId = parsed.searchParams.get("itemid") || parsed.searchParams.get("item_id");
    return shopId && itemId ? { shopId, itemId } : undefined;
  } catch {
    return undefined;
  }
};

const csvEscape = (value) => {
  const stringValue = value == null ? "" : String(value);
  return /[",\n\r]/.test(stringValue) ? `"${stringValue.replace(/"/g, '""')}"` : stringValue;
};

const storefrontRowsToCsv = (rows) => {
  const headers = ["platform", "shop_id", "item_id", "product_name", "price", "original_price", "product_url", "affiliate_url", "image_url", "captured_at"];
  return [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => csvEscape(row[header])).join(","))
  ].join("\n") + "\n";
};

const resolveShopeeStorefrontRows = async (rows) => {
  const resolvedRows = new Array(rows.length);
  let nextIndex = 0;

  const resolveNext = async () => {
    while (nextIndex < rows.length) {
      const rowIndex = nextIndex;
      nextIndex += 1;
      const row = rows[rowIndex];

      if (!row.affiliate_url) {
        resolvedRows[rowIndex] = row;
        continue;
      }

      try {
        const response = await fetch(row.affiliate_url, {
          method: "GET",
          redirect: "follow",
          credentials: "omit"
        });
        const resolvedUrl = response.url || row.affiliate_url;
        const ids = parseShopeeIdsFromUrl(resolvedUrl);
        resolvedRows[rowIndex] = ids
          ? {
              ...row,
              shop_id: ids.shopId,
              item_id: ids.itemId,
              product_url: `https://shopee.co.th/i.${ids.shopId}.${ids.itemId}`
            }
          : row;
      } catch {
        resolvedRows[rowIndex] = row;
      }
    }
  };

  const workerCount = Math.min(4, rows.length);
  await Promise.all(Array.from({ length: workerCount }, () => resolveNext()));
  return resolvedRows;
};

function extractProductFromPage() {
  const text = (value) => (value || "").replace(/\s+/g, " ").trim();
  const meta = (name) => {
    const selector = [
      `meta[property="${name}"]`,
      `meta[name="${name}"]`,
      `meta[itemprop="${name}"]`
    ].join(",");
    return text(document.querySelector(selector)?.getAttribute("content"));
  };
  const parsePrice = (value) => {
    if (value == null) return undefined;
    const parsed = Number(String(value).replace(/[^0-9.]/g, ""));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
  };
  const parsePriceTokens = (value) => {
    const source = String(value || "");
    const currencyMatches = Array.from(source.matchAll(/(?:THB|฿|\$|USD)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/gi));
    const matches = currencyMatches.length ? currencyMatches : Array.from(source.matchAll(/([0-9][0-9,]*(?:\.[0-9]{1,2})?)/gi));
    return matches
      .map((match) => parsePrice(match[1]))
      .filter((price) => price && price >= 10);
  };
  const isVisible = (element) => {
    const rect = element.getBoundingClientRect();
    const style = window.getComputedStyle(element);
    return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none" && Number(style.opacity || "1") > 0;
  };
  const hasLineThrough = (element) => {
    let current = element;
    while (current && current !== document.body) {
      const style = window.getComputedStyle(current);
      if (style.textDecorationLine.includes("line-through")) return true;
      current = current.parentElement;
    }
    return false;
  };
  const parseShopeeIds = (url) => {
    try {
      const parsed = new URL(url);
      const pathname = decodeURIComponent(parsed.pathname);
      const productPath = pathname.match(/\/(?:product|opaanlp)\/(\d+)\/(\d+)/);
      if (productPath) return { shopId: productPath[1], itemId: productPath[2] };
      const itemPath = pathname.match(/(?:^|[.-])i\.(\d+)\.(\d+)(?:$|[/?#])/);
      if (itemPath) return { shopId: itemPath[1], itemId: itemPath[2] };
      const shopId = parsed.searchParams.get("shopid") || parsed.searchParams.get("shop_id");
      const itemId = parsed.searchParams.get("itemid") || parsed.searchParams.get("item_id");
      return shopId && itemId ? { shopId, itemId } : undefined;
    } catch {
      return undefined;
    }
  };
  const normalizeShopeeUrl = (url, ids) => {
    if (!ids) return url;
    return `https://shopee.co.th/i.${ids.shopId}.${ids.itemId}`;
  };
  const normalizeShopifyMoney = (value) => {
    const parsed = parsePrice(value);
    if (!parsed) return undefined;
    return parsed > 1000 && Number.isInteger(parsed) ? parsed / 100 : parsed;
  };
  const firstJsonLdProduct = () => {
    const scripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
    for (const script of scripts) {
      try {
        const parsed = JSON.parse(script.textContent || "{}");
        const candidates = Array.isArray(parsed) ? parsed : [parsed, ...(parsed["@graph"] || [])];
        const product = candidates.find((item) => {
          const type = item?.["@type"];
          return type === "Product" || (Array.isArray(type) && type.includes("Product"));
        });
        if (product) return product;
      } catch {
        // Ignore invalid JSON-LD.
      }
    }
    return undefined;
  };
  const findShopifyProductJson = () => {
    const scripts = Array.from(document.scripts).map((script) => script.textContent || "");
    for (const source of scripts) {
      const compare = source.match(/"compare_at_price"\s*:\s*"?([0-9.]+)"?/i)?.[1];
      const price = source.match(/"price"\s*:\s*"?([0-9.]+)"?/i)?.[1];
      if (price || compare) {
        return {
          price: normalizeShopifyMoney(price),
          originalPrice: normalizeShopifyMoney(compare)
        };
      }
    }
    return {};
  };
  const visiblePrice = () => {
    const bodyText = document.body?.innerText || "";
    const matches = Array.from(bodyText.matchAll(/(?:THB|฿|\$|USD)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/gi))
      .map((match) => parsePrice(match[1]))
      .filter(Boolean);
    return matches.length ? Math.min(...matches) : undefined;
  };
  const platformFromHost = () => {
    const host = location.hostname.toLowerCase();
    if (host.includes("sasa")) return "SaSa";
    if (host.includes("central")) return "Central";
    if (host.includes("shopee")) return "Shopee";
    if (host.includes("lazada")) return "Lazada";
    return "Central";
  };
  const visiblePriceCandidates = () => {
    const candidates = [];
    const priceLike = /(?:THB|฿|\$|USD)\s*[0-9][0-9,]*(?:\.[0-9]{1,2})?/i;

    Array.from(document.body?.querySelectorAll("*") || []).forEach((element) => {
      const value = text(element.innerText || element.textContent);
      if (!value || value.length > 180 || !priceLike.test(value) || !isVisible(element)) return;

      const prices = parsePriceTokens(value);
      if (!prices.length) return;

      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      const fontSize = parseFloat(style.fontSize || "0") || 0;
      const lower = value.toLowerCase();
      const penalty = /(ส่ง|shipping|โค้ด|คูปอง|voucher|coin|coins|ผ่อน|installment|cashback|คืน)/i.test(lower) ? 30 : 0;
      const bonus = value.includes("฿") || /THB/i.test(value) ? 8 : 0;
      candidates.push({
        text: value,
        prices,
        top: rect.top,
        lineThrough: hasLineThrough(element),
        score: fontSize + bonus + (rect.top > 0 && rect.top < 1400 ? 8 : 0) - penalty - Math.min(value.length / 30, 8)
      });
    });

    return candidates;
  };
  const shopeeVisiblePrices = () => {
    const candidates = visiblePriceCandidates();
    const finalCandidates = candidates
      .filter((candidate) => !candidate.lineThrough)
      .sort((a, b) => b.score - a.score || a.top - b.top);
    const finalPrice = finalCandidates.length ? Math.min(...finalCandidates[0].prices) : undefined;
    const originalCandidates = candidates
      .filter((candidate) => candidate.lineThrough)
      .flatMap((candidate) => candidate.prices)
      .filter((price) => !finalPrice || price > finalPrice)
      .sort((a, b) => a - b);
    const originalPrice = originalCandidates[0];

    return { price: finalPrice, originalPrice };
  };
  const buildShopeeCapture = () => {
    const ids = parseShopeeIds(location.href);
    const prices = shopeeVisiblePrices();
    const image = meta("og:image") || meta("twitter:image");
    const name = text(meta("og:title") || document.title).replace(/\s*\|.*$/i, "");

    return {
      name,
      brand: "",
      category: "",
      description: text(meta("og:description") || meta("description")),
      imageUrl: image && image.startsWith("//") ? `https:${image}` : image,
      productUrl: normalizeShopeeUrl(location.href, ids),
      affiliateUrl: location.href,
      price: prices.price,
      originalPrice: prices.originalPrice,
      currency: "THB",
      platform: "Shopee",
      sellerName: "Shopee",
      shopId: ids?.shopId,
      itemId: ids?.itemId,
      source: "shopee-visible-page"
    };
  };

  if (location.hostname.toLowerCase().includes("shopee")) {
    return buildShopeeCapture();
  }

  const product = firstJsonLdProduct();
  const offers = Array.isArray(product?.offers) ? product.offers[0] : product?.offers;
  const shopify = findShopifyProductJson();
  const image = Array.isArray(product?.image) ? product.image[0] : product?.image?.url || product?.image || meta("og:image") || meta("twitter:image");
  const price = parsePrice(offers?.price) || parsePrice(meta("og:price:amount")) || parsePrice(meta("product:price:amount")) || shopify.price || visiblePrice();
  const originalPrice = parsePrice(offers?.highPrice) || shopify.originalPrice;
  const name = text(product?.name || meta("og:title") || document.title).replace(/\s+-\s+Sasa Global eShop$/i, "").replace(/\s*\|.*$/i, "");
  const description = text(product?.description || meta("og:description") || meta("description"));
  const brand = text(product?.brand?.name || product?.brand || "");
  const currency = text(offers?.priceCurrency || meta("og:price:currency") || meta("product:price:currency") || (location.hostname.includes("sasa") ? "USD" : "THB"));

  return {
    name,
    brand,
    category: "",
    description,
    imageUrl: image && image.startsWith("//") ? `https:${image}` : image,
    productUrl: location.href,
    price,
    originalPrice: originalPrice && price && originalPrice <= price ? undefined : originalPrice,
    currency,
    platform: platformFromHost(),
    sellerName: platformFromHost()
  };
}

async function extractShopeeStorefrontCsv() {
  const text = (value) => (value || "").replace(/\s+/g, " ").trim();
  const parsePrice = (value) => {
    if (value == null) return undefined;
    const parsed = Number(String(value).replace(/[^0-9.]/g, ""));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
  };
  const parseShopeeIds = (url) => {
    try {
      const parsed = new URL(url, location.href);
      const pathname = decodeURIComponent(parsed.pathname);
      const productPath = pathname.match(/\/(?:product|opaanlp)\/(\d+)\/(\d+)/);
      if (productPath) return { shopId: productPath[1], itemId: productPath[2] };
      const itemPath = pathname.match(/(?:^|[.-])i\.(\d+)\.(\d+)(?:$|[/?#])/);
      if (itemPath) return { shopId: itemPath[1], itemId: itemPath[2] };
      const shopId = parsed.searchParams.get("shopid") || parsed.searchParams.get("shop_id");
      const itemId = parsed.searchParams.get("itemid") || parsed.searchParams.get("item_id");
      return shopId && itemId ? { shopId, itemId } : undefined;
    } catch {
      return undefined;
    }
  };
  const csvEscape = (value) => {
    const stringValue = value == null ? "" : String(value);
    return /[",\n\r]/.test(stringValue) ? `"${stringValue.replace(/"/g, '""')}"` : stringValue;
  };
  const toCsv = (rows) => {
    const headers = ["platform", "shop_id", "item_id", "product_name", "price", "original_price", "product_url", "affiliate_url", "image_url", "captured_at"];
    return [
      headers.join(","),
      ...rows.map((row) => headers.map((header) => csvEscape(row[header])).join(","))
    ].join("\n") + "\n";
  };
  const getUrlSuffix = () => location.pathname.split("/").filter(Boolean)[0] || "";
  const graphql = async (operationName, query, variables) => {
    const response = await fetch(`/api/v3/gql/graphql?q=${encodeURIComponent(operationName)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ operationName, query, variables })
    });
    const payload = await response.json();
    if (!response.ok || payload.errors) throw new Error(payload.errors?.[0]?.message || "Storefront API failed");
    return payload.data;
  };
  const readStorefrontItems = async () => {
    const query = `
      query StorefrontGroupListQuery($urlSuffix: String, $page: LinktreelandingpagePaginationInput, $uuId: String, $deviceId: String, $language: String) {
        storefrontGroupList(urlSuffix: $urlSuffix, page: $page, uuId: $uuId, deviceId: $deviceId, language: $language) {
          groupList {
            groupId
            groupName
            itemList { linkId link linkName image linkType itemId h5Link }
          }
        }
      }
    `;
    const data = await graphql("StorefrontGroupListQuery", query, {
      urlSuffix: getUrlSuffix(),
      page: { offset: "0", limit: "50" },
      uuId: `priceping-${Date.now()}`,
      deviceId: `priceping-${Date.now()}`,
      language: "th"
    });
    return (data.storefrontGroupList?.groupList || []).flatMap((group) => group.itemList || []);
  };
  const visibleCards = () => {
    const priceLike = /฿\s*[0-9][0-9,]*(?:\.[0-9]{1,2})?/;
    const priceOnly = /^฿\s*[0-9][0-9,]*(?:\.[0-9]{1,2})?$/;
    const cards = [];
    const seen = new Set();
    const isVisible = (element) => {
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none" && Number(style.opacity || "1") > 0;
    };
    const hasVisibleImage = (element) => Array.from(element.querySelectorAll("img")).some((image) => {
      const rect = image.getBoundingClientRect();
      return image.src && rect.width >= 40 && rect.height >= 40;
    });
    const isLikelyCard = (element) => {
      if (!element || !isVisible(element) || !hasVisibleImage(element)) return false;
      const rect = element.getBoundingClientRect();
      const cardText = text(element.innerText || element.textContent);
      return rect.width >= 120 && rect.width <= 520 && rect.height >= 140 && rect.height <= 760 && cardText.length >= 20 && cardText.length < 420;
    };
    const cleanProductName = (card) => {
      const lines = String(card.innerText || card.textContent || "")
        .split(/\n+/)
        .map((line) => text(line))
        .filter(Boolean);
      const blocked = /^(Pricepick|สินค้า|หมวดหมู่สินค้า|ยอดนิยม|ล่าสุด|สินค้าขายดี|ราคา|ร้านแนะนำ|ขายแล้ว|screenshot)$/i;
      const candidates = lines
        .map((line) => line
          .replace(/ร้านแนะนำ/g, "")
          .replace(/-\d+%/g, "")
          .replace(/฿\s*[0-9][0-9,]*(?:\.[0-9]{1,2})?.*$/g, "")
          .replace(/ขายแล้ว.*$/g, "")
          .trim())
        .filter((line) => line.length >= 12 && !blocked.test(line) && !priceLike.test(line));
      return (candidates.sort((a, b) => b.length - a.length)[0] || "").slice(0, 180);
    };
    const nearbyLink = (card) => {
      const directLink = card.closest("a[href]")?.href || card.querySelector("a[href]")?.href;
      if (directLink) return directLink;

      const cardRect = card.getBoundingClientRect();
      const cardCenterX = cardRect.left + cardRect.width / 2;
      const cardCenterY = cardRect.top + cardRect.height / 2;
      const candidates = Array.from(document.querySelectorAll("a[href]"))
        .filter((anchor) => isVisible(anchor))
        .map((anchor) => {
          const rect = anchor.getBoundingClientRect();
          const centerX = rect.left + rect.width / 2;
          const centerY = rect.top + rect.height / 2;
          const overlapX = Math.max(0, Math.min(cardRect.right, rect.right) - Math.max(cardRect.left, rect.left));
          const overlapY = Math.max(0, Math.min(cardRect.bottom, rect.bottom) - Math.max(cardRect.top, rect.top));
          const overlapArea = overlapX * overlapY;
          const distance = Math.hypot(cardCenterX - centerX, cardCenterY - centerY);
          return { href: anchor.href, overlapArea, distance };
        })
        .filter((candidate) => candidate.overlapArea > 0 || candidate.distance < 180)
        .sort((a, b) => b.overlapArea - a.overlapArea || a.distance - b.distance);
      return candidates[0]?.href || "";
    };

    Array.from(document.body?.querySelectorAll("*") || []).forEach((element) => {
      const value = text(element.innerText || element.textContent);
      if (!isVisible(element) || !priceLike.test(value)) return;
      const priceText = priceOnly.test(value)
        ? value
        : text(Array.from(element.children || []).find((child) => priceOnly.test(text(child.innerText || child.textContent)))?.textContent || "");
      const price = parsePrice(priceText || value.match(priceLike)?.[0]);
      if (!price || price < 100) return;

      let card;
      let current = element;
      for (let step = 0; step < 10 && current?.parentElement; step += 1) {
        if (isLikelyCard(current)) {
          card = current;
          break;
        }
        current = current.parentElement;
      }

      if (!card || seen.has(card)) return;
      seen.add(card);
      const cardText = text(card.innerText || card.textContent);
      const allPrices = Array.from(cardText.matchAll(/฿\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/g))
        .map((match) => parsePrice(match[1]))
        .filter((itemPrice) => itemPrice && itemPrice >= 100);
      const lineThroughPrices = Array.from(card.querySelectorAll("*"))
        .filter((node) => window.getComputedStyle(node).textDecorationLine.includes("line-through"))
        .flatMap((node) => Array.from(text(node.textContent).matchAll(/฿\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/g)).map((match) => parsePrice(match[1])))
        .filter((itemPrice) => itemPrice && itemPrice > price)
        .sort((a, b) => a - b);

      const link = nearbyLink(card);
      const image = card.querySelector("img")?.src || "";
      const nameLine = cleanProductName(card);
      if (!nameLine) return;
      cards.push({
        product_name: nameLine.slice(0, 180),
        price,
        original_price: lineThroughPrices[0] || allPrices.filter((itemPrice) => itemPrice > price).sort((a, b) => a - b)[0] || "",
        affiliate_url: link,
        image_url: image
      });
    });

    return cards.filter((card, index, list) => {
      const key = `${card.price}-${card.product_name.toLowerCase()}`;
      return list.findIndex((item) => `${item.price}-${item.product_name.toLowerCase()}` === key) === index;
    });
  };

  const capturedAt = new Date().toISOString();
  const apiItems = await readStorefrontItems().catch(() => []);
  const cards = visibleCards();
  const usedApiItems = new Set();
  const normalizedText = (value) => text(value)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  const tokens = (value) => normalizedText(value).split(" ").filter((token) => token.length > 2);
  const imageKey = (value) => {
    const source = String(value || "");
    const key = source.split("/file/").pop()?.split("?")[0] || source.split("/").pop() || "";
    return key.replace(/_tn\.(webp|jpg|jpeg|png)$/i, "").replace(/\.(webp|jpg|jpeg|png)$/i, "");
  };
  const itemScore = (card, item) => {
    let score = 0;
    const cardTokens = new Set(tokens(card.product_name));
    tokens(item.linkName).forEach((token) => {
      if (cardTokens.has(token)) score += 3;
    });
    const cardImage = imageKey(card.image_url);
    const itemImage = imageKey(item.image);
    if (cardImage && itemImage && (cardImage.includes(itemImage) || itemImage.includes(cardImage))) score += 30;
    return score;
  };
  const cardAssignments = new Map();
  const usedCards = new Set();
  const matchCandidates = cards.flatMap((card, cardIndex) => apiItems.map((item, itemIndex) => ({
    cardIndex,
    itemIndex,
    item,
    score: itemScore(card, item)
  })))
    .filter((candidate) => candidate.score > 0)
    .sort((a, b) => b.score - a.score);

  matchCandidates.forEach((candidate) => {
    if (usedCards.has(candidate.cardIndex) || usedApiItems.has(candidate.itemIndex)) return;
    usedCards.add(candidate.cardIndex);
    usedApiItems.add(candidate.itemIndex);
    cardAssignments.set(candidate.cardIndex, candidate.item);
  });
  const toRow = (card = {}, item = {}) => {
    const link = card.affiliate_url || item.link || item.h5Link || "";
    const ids = parseShopeeIds(link);
    return {
      platform: "Shopee",
      shop_id: ids?.shopId || "",
      item_id: ids?.itemId || item.itemId || "",
      product_name: card.product_name || item.linkName || "",
      price: card.price || "",
      original_price: card.original_price || "",
      product_url: ids ? `https://shopee.co.th/i.${ids.shopId}.${ids.itemId}` : "",
      affiliate_url: link,
      image_url: card.image_url || item.image || "",
      captured_at: capturedAt
    };
  };
  const matchedCardRows = cards
    .map((card, cardIndex) => ({ card, item: cardAssignments.get(cardIndex) }))
    .filter(({ item }) => item)
    .map(({ card, item }) => toRow(card, item));
  const unmatchedApiRows = apiItems
    .map((item, index) => ({ item, index }))
    .filter(({ index }) => !usedApiItems.has(index))
    .map(({ item }) => toRow({}, item));
  const fallbackCardRows = apiItems.length ? [] : cards.map((card) => toRow(card, {}));
  const rows = [...matchedCardRows, ...unmatchedApiRows, ...fallbackCardRows]
    .filter((row) => row.item_id || row.affiliate_url);

  return {
    mode: "csv",
    filename: `priceping-shopee-${getUrlSuffix() || "storefront"}-${new Date().toISOString().slice(0, 10)}.csv`,
    csv: toCsv(rows),
    rows
  };
}

captureButton.addEventListener("click", async () => {
  captureButton.disabled = true;
  setStatus("Capturing...");
  previewEl.textContent = "";

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error("No active tab found.");
    const tabUrl = new URL(tab.url || "");

    if (tabUrl.hostname.includes("collshp.com")) {
      const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: extractShopeeStorefrontCsv
      });

      if (!result?.rows?.length) throw new Error("Could not find saved storefront products to export.");
      setStatus("Resolving Shopee product IDs...");
      const resolvedRows = await resolveShopeeStorefrontRows(result.rows);
      const usableRows = resolvedRows.filter((row) => row.shop_id && row.item_id && row.price);
      if (!usableRows.length) throw new Error("Could not resolve Shopee seller and product IDs.");
      downloadCsv(result.filename, storefrontRowsToCsv(usableRows));
      previewEl.textContent = JSON.stringify(usableRows.slice(0, 5), null, 2);
      setStatus(`Exported ${usableRows.length} saved Shopee products to CSV.`);
      return;
    }

    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractProductFromPage
    });

    if (!result?.productUrl || !result?.price) {
      previewEl.textContent = JSON.stringify(result, null, 2);
      throw new Error("Could not find a product price on this page.");
    }

    previewEl.textContent = JSON.stringify(result, null, 2);
    const adminUrl = new URL(adminUrlInput.value);
    adminUrl.searchParams.set("capture", encodePayload(result));
    await chrome.tabs.create({ url: adminUrl.toString() });
    setStatus("Opened PricePing admin.");
  } catch (error) {
    setStatus(error instanceof Error ? error.message : "Capture failed.");
  } finally {
    captureButton.disabled = false;
  }
});
