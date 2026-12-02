export const APP_LICENSE_PRODUCTS = {
  'gumballz-ai-studio': { title: 'GumballZ AI Studio', defaultPriceVnd: 299_000 },
  'gumballz-tiktok-shop-manager': { title: 'GumballZ TikTok Shop Manager', defaultPriceVnd: 299_000 },
} as const;

export type AppLicenseProductId = keyof typeof APP_LICENSE_PRODUCTS;
export type AppLicenseCatalog = {
  products: Record<AppLicenseProductId, { enabled: boolean; priceVnd: number }>;
};

export const DEFAULT_APP_LICENSE_CATALOG: AppLicenseCatalog = {
  products: {
    'gumballz-ai-studio': { enabled: true, priceVnd: APP_LICENSE_PRODUCTS['gumballz-ai-studio'].defaultPriceVnd },
    'gumballz-tiktok-shop-manager': { enabled: true, priceVnd: APP_LICENSE_PRODUCTS['gumballz-tiktok-shop-manager'].defaultPriceVnd },
  },
};

export function normalizeAppLicenseCatalog(value: unknown): AppLicenseCatalog | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const products = (value as Record<string, unknown>).products;
  if (!products || typeof products !== 'object' || Array.isArray(products)) return null;

  const normalized = { products: {} } as AppLicenseCatalog;
  for (const id of Object.keys(APP_LICENSE_PRODUCTS) as AppLicenseProductId[]) {
    const product = (products as Record<string, unknown>)[id];
    if (!product || typeof product !== 'object' || Array.isArray(product)) return null;
    const fields = product as Record<string, unknown>;
    if (typeof fields.enabled !== 'boolean'
      || !Number.isSafeInteger(fields.priceVnd)
      || Number(fields.priceVnd) < 1_000
      || Number(fields.priceVnd) > 50_000_000) return null;
    normalized.products[id] = { enabled: fields.enabled, priceVnd: Number(fields.priceVnd) };
  }
  return normalized;
}
