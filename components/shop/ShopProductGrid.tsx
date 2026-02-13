"use client";

import { useState } from "react";
import { addToCart } from "@/lib/cart";

export type ShopProduct = {
  id: number;
  title: string;
  image: string;
  price: number;
  originalPrice: number;
  category: string;
};

type ShopProductGridProps = {
  products: ShopProduct[];
};

export default function ShopProductGrid({ products }: ShopProductGridProps) {
  const [message, setMessage] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<number | null>(null);

  const handleAddToCart = async (productId: number) => {
    setMessage(null);
    setLoadingId(productId);

    try {
      await addToCart(productId, 1);
      setMessage("Added to cart.");
    } catch (error) {
      if (error instanceof Error && error.message === "Not authenticated") {
        window.location.href = "/my-account";
        return;
      }
      setMessage(error instanceof Error ? error.message : "Unable to add to cart");
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div>
      {message && <p className="text-sm text-blue-600 mb-4">{message}</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {products.map((item) => (
          <div key={item.id} className="group relative bg-white rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-shadow">
            <div className="relative h-[280px] overflow-hidden bg-gray-100">
              <img
                src={item.image}
                alt={item.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              {item.originalPrice > item.price && (
                <div className="absolute top-4 right-4 bg-red-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                  SALE
                </div>
              )}
            </div>

            <div className="p-4">
              <p className="text-xs font-bold text-blue-600 mb-2 uppercase">{item.category}</p>
              <h3 className="text-sm font-semibold text-[#0b2e59] mb-3 line-clamp-2 h-10">{item.title}</h3>

              <div className="flex items-center gap-2 mb-4">
                <span className="text-xl font-bold text-[#0b2e59]">${item.price.toFixed(2)}</span>
                {item.originalPrice > item.price && (
                  <span className="text-xs text-gray-400 line-through">${item.originalPrice.toFixed(2)}</span>
                )}
              </div>

              <button
                className="w-full bg-[#0b2e59] hover:bg-[#0a2246] text-white font-semibold py-2 px-4 rounded text-sm transition-colors disabled:opacity-70"
                onClick={() => handleAddToCart(item.id)}
                disabled={loadingId === item.id}
              >
                {loadingId === item.id ? "ADDING..." : "Add to Cart"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
