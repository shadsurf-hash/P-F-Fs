const PRICE_TTL_MS = 6 * 60 * 60 * 1000;
const MARKETPLACE = "www.amazon.com.au";

type ShopRow = {
  id: string;
  asin: string | null;
  price_amount: number | null;
  price_currency: string | null;
  price_display: string | null;
  price_updated_at: string | null;
};

type OfferPrice = { amount: number; currency: string; display: string };

let cachedToken: { value: string; expiresAt: number } | null = null;

function tokenUrl(version: string) {
  if (version.startsWith("3.1")) return "https://api.amazon.com/auth/o2/token";
  if (version.startsWith("3.2")) return "https://api.amazon.co.uk/auth/o2/token";
  return "https://api.amazon.co.jp/auth/o2/token";
}

function formatPrice(amount: number) {
  return `$${amount.toFixed(2)}`;
}

export function storedPrice(row: ShopRow) {
  if (row.price_display) return row.price_display;
  if (row.price_amount != null) return formatPrice(Number(row.price_amount));
  return "";
}

function priceIsFresh(row: ShopRow) {
  if (!row.price_updated_at || !storedPrice(row)) return false;
  return Date.now() - new Date(row.price_updated_at).getTime() < PRICE_TTL_MS;
}

async function creatorsToken() {
  const clientId = Deno.env.get("AMAZON_CREATORS_CLIENT_ID")?.trim();
  const clientSecret = Deno.env.get("AMAZON_CREATORS_CLIENT_SECRET")?.trim();
  const version = Deno.env.get("AMAZON_CREATORS_CREDENTIAL_VERSION")?.trim() || "3.3";
  if (!clientId || !clientSecret) return null;
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30_000) return cachedToken.value;

  const res = await fetch(tokenUrl(version), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
      scope: "creatorsapi::default",
    }),
  });
  if (!res.ok) return null;
  const body = await res.json().catch(() => ({}));
  if (!body.access_token) return null;
  cachedToken = {
    value: String(body.access_token),
    expiresAt: Date.now() + Number(body.expires_in || 3600) * 1000,
  };
  return cachedToken.value;
}

function listingPrice(item: any): OfferPrice | null {
  const listings = item?.offersV2?.listings ?? [];
  const listing = listings.find((entry: any) => entry?.isBuyBoxWinner && entry?.price?.money) ?? listings.find((entry: any) => entry?.price?.money);
  const money = listing?.price?.money;
  const amount = Number(money?.amount);
  if (!Number.isFinite(amount)) return null;
  return {
    amount,
    currency: String(money?.currency || "AUD"),
    display: String(money?.displayAmount || formatPrice(amount)),
  };
}

async function fetchLivePrices(asins: string[]) {
  const partnerTag = Deno.env.get("AMAZON_ASSOCIATE_TAG")?.trim();
  const token = await creatorsToken();
  if (!partnerTag || !token || !asins.length) return new Map<string, OfferPrice>();

  const res = await fetch("https://creatorsapi.amazon/catalog/v1/getItems", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "x-marketplace": MARKETPLACE,
    },
    body: JSON.stringify({
      itemIds: asins,
      itemIdType: "ASIN",
      marketplace: MARKETPLACE,
      partnerTag,
      resources: ["offersV2.listings.price", "offersV2.listings.isBuyBoxWinner"],
    }),
  });
  if (!res.ok) return new Map<string, OfferPrice>();
  const body = await res.json().catch(() => ({}));
  const items = body?.itemsResult?.items ?? body?.itemResults?.items ?? [];
  const prices = new Map<string, OfferPrice>();
  for (const item of items) {
    const price = listingPrice(item);
    if (item?.asin && price) prices.set(String(item.asin).toUpperCase(), price);
  }
  return prices;
}

export async function withLivePrices<T extends ShopRow>(
  rows: T[],
  save: (id: string, price: OfferPrice) => Promise<void>,
) {
  const stale = rows.filter((row) => row.asin && !priceIsFresh(row));
  if (!stale.length) return rows;

  try {
    const live = await fetchLivePrices(stale.map((row) => String(row.asin).toUpperCase()));
    if (!live.size) return rows;
    const now = new Date().toISOString();
    return await Promise.all(rows.map(async (row) => {
      const price = row.asin ? live.get(String(row.asin).toUpperCase()) : undefined;
      if (!price) return row;
      await save(row.id, price);
      return {
        ...row,
        price_amount: price.amount,
        price_currency: price.currency,
        price_display: price.display.startsWith("$") ? price.display : formatPrice(price.amount),
        price_updated_at: now,
      };
    }));
  } catch {
    return rows;
  }
}
