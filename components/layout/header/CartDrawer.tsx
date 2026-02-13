"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fetchCategories, sortCategories, CATEGORY_FALLBACK, type Category } from "@/lib/categories";
import { getCart, type Cart } from "@/lib/cart";
import "./cart-drawer.css";

type CartDrawerProps = {
  open: boolean;
  onClose: () => void;
  onCartCountChange?: (count: number) => void;
};

export default function CartDrawer({ open, onClose, onCartCountChange }: CartDrawerProps) {
  const [categories, setCategories] = useState<Category[]>(CATEGORY_FALLBACK);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || categoriesLoaded) return;

    fetchCategories().then((data) => {
      const sorted = sortCategories(data.length ? data : CATEGORY_FALLBACK);
      setCategories(sorted);
      setCategoriesLoaded(true);
    });
  }, [open, categoriesLoaded]);

  useEffect(() => {
    if (!open) return;

    setLoading(true);
    setError(null);
    getCart()
      .then((data) => {
        setCart(data);
        onCartCountChange?.(data.total_items || 0);
      })
      .catch(() => {
        setCart(null);
        onCartCountChange?.(0);
      })
      .finally(() => setLoading(false));
  }, [open, onCartCountChange]);

  const cartCount = cart?.total_items ?? 0;
  const cartSubtotal = cart?.subtotal ?? 0;

  const cartTitle = useMemo(() => {
    if (loading) return "Loading cart...";
    if (cartCount === 0) return "Your Shopping Cart 0";
    return `Your Shopping Cart ${cartCount}`;
  }, [loading, cartCount]);

  if (!open) return null;

  return (
    <div className="cart-drawer-overlay" role="dialog" aria-modal="true">
      <div className="cart-drawer-backdrop" onClick={onClose} />
      <aside className="cart-drawer-panel">
        <button className="cart-drawer-close" onClick={onClose} aria-label="Close cart">
          ×
        </button>

        <div className="cart-drawer-header">
          <h3>{cartTitle}</h3>
          {cartCount > 0 && <div className="cart-drawer-subtotal">Subtotal: ${cartSubtotal}</div>}
        </div>

        <div className="cart-drawer-body">
          {loading && <p>Loading...</p>}
          {!loading && cartCount === 0 && (
            <p className="cart-drawer-empty">No products in the cart.</p>
          )}
          {!loading && cartCount > 0 && (
            <div className="cart-drawer-items">
              {cart?.items?.map((item) => (
                <div key={item.id} className="cart-drawer-item">
                  <div className="cart-drawer-item-name">{item.product.name}</div>
                  <div className="cart-drawer-item-meta">
                    Qty: {item.quantity} · ${item.total_price}
                  </div>
                </div>
              ))}
              <div className="cart-drawer-actions">
                <Link className="cart-drawer-link" href="/cart">
                  View cart
                </Link>
                <Link className="cart-drawer-link" href="/checkout">
                  Checkout
                </Link>
              </div>
            </div>
          )}

          {error && <p className="cart-drawer-error">{error}</p>}

          <div className="cart-drawer-category">
            <h4>Shop by Category</h4>
            <ul>
              {categories.map((category) => (
                <li key={category.slug}>
                  <Link href={`/product-category/${category.slug}`}>
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
            <Link className="cart-drawer-shop" href="/shop">
              Shop All
            </Link>
          </div>
        </div>
      </aside>
    </div>
  );
}
