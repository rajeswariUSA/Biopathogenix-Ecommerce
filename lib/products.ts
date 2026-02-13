import { API_BASE_URL } from "@/config/env";

export type ProductImage = {
  id: number;
  image_url: string;
  alt_text: string;
  is_primary: boolean;
  sort_order: number;
};

export type ProductListItem = {
  id: number;
  name: string;
  slug: string;
  category_name: string;
  category_slug?: string;
  price: number | string;
  compare_price: number | string | null;
  discount_percentage: number;
  primary_image: ProductImage | null;
};

export type ProductListResult = {
  items: ProductListItem[];
  total: number;
};

const apiOrigin = (() => {
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return "";
  }
})();

const normalizeImageUrl = (url?: string | null) => {
  if (!url) return null;
  if (url.startsWith("http")) return url;
  if (url.startsWith("/")) return `${apiOrigin}${url}`;
  return url;
};

function normalizeProductList(payload: any): ProductListResult {
  const items: ProductListItem[] =
    payload?.results?.data || payload?.data || payload?.results || [];
  const total = typeof payload?.count === "number" ? payload.count : items.length;
  items.forEach((item) => {
    if (item.primary_image) {
      item.primary_image.image_url = normalizeImageUrl(item.primary_image.image_url) || "";
    }
  });
  return { items, total };
}

export async function fetchProducts(params: {
  featured?: boolean;
  pageSize?: number;
  categorySlug?: string;
} = {}): Promise<ProductListResult> {
  const url = new URL(`${API_BASE_URL}/products/`);

  if (params.featured) {
    url.searchParams.set("is_featured", "true");
  }

  if (params.pageSize) {
    url.searchParams.set("page_size", String(params.pageSize));
  }

  if (params.categorySlug) {
    url.searchParams.set("category_slug", params.categorySlug);
  }

  const response = await fetch(url.toString(), {
    next: { revalidate: 60 },
  });

  if (!response.ok) {
    return { items: [], total: 0 };
  }

  const payload = await response.json();
  return normalizeProductList(payload);
}
