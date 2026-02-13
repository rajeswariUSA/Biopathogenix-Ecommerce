"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import "./header-icons.css";
import CartDrawer from "./CartDrawer";
import { getCart } from "@/lib/cart";

export default function HeaderIcons() {
  const [cartOpen, setCartOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    getCart()
      .then((data) => setCartCount(data.total_items || 0))
      .catch(() => setCartCount(0));
  }, []);

  return (
    <div className="flex items-center gap-7">

      {/* SEARCH */}
      <button
        aria-label="Search"
        className="header-icon-btn"
      >
        <svg
          viewBox="0 0 24 24"
          className="header-icon"
        >
          <circle
            cx="11"
            cy="11"
            r="9"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M20 20L16.5 16.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {/* ACCOUNT */}
      <Link
        href="/my-account"
        aria-label="Account"
        className="header-icon-btn"
      >
        <svg
          viewBox="0 0 24 24"
          className="header-icon"
        >
          <circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
          <path
            d="M4 21c1.8-4 6-6 8-6s6.2 2 8 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </Link>

      {/* CART */}
      <button
        aria-label="Cart"
        className="relative header-icon-btn"
        onClick={() => setCartOpen(true)}
      >
        <svg
          viewBox="0 0 24 24"
          className="header-icon"
        >
          <path
            d="M6 6h12l-1.5 13h-9z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M9 6V4a3 3 0 0 1 6 0v2"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>

        {/* CART BADGE */}
        {cartCount > 0 && <span className="header-cart-badge">{cartCount}</span>}
      </button>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onCartCountChange={setCartCount}
      />

    </div>
  );
}
