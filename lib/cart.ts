import { API_BASE_URL } from "@/config/env";
import { getAccessToken } from "@/lib/auth";

export type CartItem = {
  id: number;
  product: {
    id: number;
    name: string;
    slug: string;
    category_name: string;
    price: number | string;
    compare_price?: number | string | null;
    primary_image?: { image_url: string } | null;
  };
  quantity: number;
  total_price: number | string;
};

export type Cart = {
  id: number;
  items: CartItem[];
  total_items: number;
  subtotal: number | string;
};

export type CheckoutPayload = {
  shipping_first_name: string;
  shipping_last_name: string;
  shipping_email: string;
  shipping_phone: string;
  shipping_address_line1: string;
  shipping_address_line2?: string;
  shipping_city: string;
  shipping_state: string;
  shipping_postal_code: string;
  shipping_country: string;
  billing_first_name?: string;
  billing_last_name?: string;
  billing_address_line1?: string;
  billing_address_line2?: string;
  billing_city?: string;
  billing_state?: string;
  billing_postal_code?: string;
  billing_country?: string;
  customer_notes?: string;
  payment_method?: string;
};


async function authFetch(path: string, options: RequestInit = {}) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("Please log in to continue with checkout");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload?.message || payload?.error || "Request failed. Please try again.");
  }

  return response.json();
}

export async function getCart(): Promise<Cart> {
  const payload = await authFetch("/cart/");
  return payload.data as Cart;
}

export async function addToCart(productId: number, quantity = 1): Promise<Cart> {
  const payload = await authFetch("/cart/", {
    method: "POST",
    body: JSON.stringify({ product_id: productId, quantity }),
  });
  return payload.data as Cart;
}

export async function updateCartItem(itemId: number, quantity: number): Promise<Cart> {
  const payload = await authFetch(`/cart/${itemId}/`, {
    method: "PATCH",
    body: JSON.stringify({ quantity }),
  });
  return payload.data as Cart;
}

export async function removeCartItem(itemId: number): Promise<Cart> {
  const payload = await authFetch(`/cart/${itemId}/`, {
    method: "DELETE",
  });
  return payload.data as Cart;
}

export async function clearCart(): Promise<Cart> {
  const payload = await authFetch("/cart/", {
    method: "DELETE",
  });
  return payload.data as Cart;
}

export async function checkout(payload: CheckoutPayload) {
  return authFetch("/checkout/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

