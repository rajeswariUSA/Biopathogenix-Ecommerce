"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Cart, clearCart, getCart, removeCartItem, updateCartItem } from "@/lib/cart";

const FALLBACK_IMAGE = "/images/shop/96-Well-PCR-Plate-1-scaled.jpg";

export default function CartPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadCart = async () => {
    setLoading(true);
    try {
      const data = await getCart();
      setCart(data);
    } catch (err) {
      if (err instanceof Error && err.message === "Not authenticated") {
        window.location.href = "/my-account";
        return;
      }
      setError(err instanceof Error ? err.message : "Unable to load cart");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
  }, []);

  const handleQuantityChange = async (itemId: number, quantity: number) => {
    try {
      const data = await updateCartItem(itemId, quantity);
      setCart(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update cart");
    }
  };

  const handleRemove = async (itemId: number) => {
    try {
      const data = await removeCartItem(itemId);
      setCart(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to remove item");
    }
  };

  const handleClear = async () => {
    try {
      const data = await clearCart();
      setCart(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to clear cart");
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading cart...</div>;
  }

  const items = cart?.items || [];

  const subtotal = Number(cart?.subtotal || 0);
  const tax = 0;
  const total = subtotal + tax;

  return (
    <main className="max-w-6xl mx-auto px-6 py-12 text-[#0b2e59]">
      <h1 className="text-4xl font-semibold mb-6">Cart</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="col-span-2">
          <div className="flex items-center gap-4 text-xs uppercase tracking-wide text-[#5b6b7b]">
            <div className="flex items-center gap-2">
              <span className="h-6 w-6 rounded-full border border-[#0b2e59] flex items-center justify-center text-[11px] font-semibold text-[#0b2e59]">1</span>
              <span className="font-semibold text-[#0b2e59]">Shopping Cart</span>
            </div>
            <div className="h-px flex-1 bg-[#dce7f1]" />
            <div className="flex items-center gap-2">
              <span className="h-6 w-6 rounded-full border border-[#dce7f1] flex items-center justify-center text-[11px]">2</span>
              <span>Shipping and Checkout</span>
            </div>
            <div className="h-px flex-1 bg-[#dce7f1]" />
            <div className="flex items-center gap-2">
              <span className="h-6 w-6 rounded-full border border-[#dce7f1] flex items-center justify-center text-[11px]">3</span>
              <span>Confirmation</span>
            </div>
          </div>
        </div>
      </div>

      {error && <p className="text-red-600 mb-4">{error}</p>}

      {items.length === 0 ? (
        <div className="bg-white border border-[#e6eef5] rounded p-6">
          <p className="text-gray-700">Your cart is empty.</p>
          <Link href="/shop" className="inline-block mt-4 text-blue-600 hover:underline">
            Continue shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-[#f3f8fc] rounded-lg p-5 text-xs uppercase font-semibold text-[#1b3b5d]">
              <div className="grid grid-cols-12 gap-4">
                <div className="col-span-6">Product</div>
                <div className="col-span-2">Price</div>
                <div className="col-span-2">Quantity</div>
                <div className="col-span-2 text-right">Subtotal</div>
              </div>
            </div>

            {items.map((item) => (
              <div key={item.id} className="bg-white border border-[#e6eef5] rounded-lg p-5">
                <div className="grid grid-cols-12 gap-4 items-center">
                  <div className="col-span-6 flex items-center gap-4">
                    <img
                      src={item.product.primary_image?.image_url || FALLBACK_IMAGE}
                      alt={item.product.name}
                      className="w-16 h-16 object-cover rounded"
                    />
                    <div>
                      <h2 className="font-semibold text-[#0b2e59]">{item.product.name}</h2>
                      <button
                        className="text-xs text-[#9aa8b5] mt-1 hover:text-red-600"
                        onClick={() => handleRemove(item.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <div className="col-span-2 text-sm">
                    ${Number(item.product.price).toFixed(2)}
                  </div>
                  <div className="col-span-2">
                    <div className="inline-flex border border-[#dce7f1] rounded">
                      <button
                        className="px-3 py-1 text-sm"
                        onClick={() => handleQuantityChange(item.id, Math.max(1, item.quantity - 1))}
                      >
                        -
                      </button>
                      <span className="px-3 py-1 text-sm border-l border-r border-[#dce7f1]">
                        {item.quantity}
                      </span>
                      <button
                        className="px-3 py-1 text-sm"
                        onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="col-span-2 text-right font-semibold">
                    ${Number(item.total_price).toFixed(2)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <aside className="bg-white border border-[#e6eef5] rounded-lg p-6 h-fit">
            <h3 className="text-sm font-semibold uppercase mb-6">Cart Totals</h3>
            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <span>Subtotal</span>
                <span className="font-semibold">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Tax</span>
                <span className="font-semibold">${tax.toFixed(2)}</span>
              </div>
              <p className="text-xs text-[#5b6b7b] italic">
                Taxes and shipping are calculated at checkout.
              </p>
              <div className="flex items-center justify-between border-t border-[#e6eef5] pt-4">
                <span className="font-semibold">Total</span>
                <span className="font-semibold">${total.toFixed(2)}</span>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2">
              <input
                type="text"
                placeholder="Coupon code"
                className="flex-1 rounded border border-[#e6eef5] px-3 py-2 text-sm"
              />
              <button className="rounded bg-[#e5edf4] px-4 py-2 text-xs font-semibold uppercase text-[#0b2e59]">
                Apply
              </button>
            </div>

            <Link
              href="/checkout"
              className="mt-6 block text-center rounded bg-[#3b82c4] py-3 text-sm font-semibold uppercase text-white"
            >
              Proceed to Checkout
            </Link>

            <button
              className="mt-4 text-xs text-[#8a99a8] hover:text-[#0b2e59]"
              onClick={handleClear}
            >
              Clear cart
            </button>
          </aside>
        </div>
      )}
    </main>
  );
}
