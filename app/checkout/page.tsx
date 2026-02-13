"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Cart, CheckoutPayload, checkout, getCart } from "@/lib/cart";

const US_STATES = [
  "Alabama",
  "Alaska",
  "Arizona",
  "Arkansas",
  "California",
  "Colorado",
  "Connecticut",
  "Delaware",
  "Florida",
  "Georgia",
  "Hawaii",
  "Idaho",
  "Illinois",
  "Indiana",
  "Iowa",
  "Kansas",
  "Kentucky",
  "Louisiana",
  "Maine",
  "Maryland",
  "Massachusetts",
  "Michigan",
  "Minnesota",
  "Mississippi",
  "Missouri",
  "Montana",
  "Nebraska",
  "Nevada",
  "New Hampshire",
  "New Jersey",
  "New Mexico",
  "New York",
  "North Carolina",
  "North Dakota",
  "Ohio",
  "Oklahoma",
  "Oregon",
  "Pennsylvania",
  "Rhode Island",
  "South Carolina",
  "South Dakota",
  "Tennessee",
  "Texas",
  "Utah",
  "Vermont",
  "Virginia",
  "Washington",
  "West Virginia",
  "Wisconsin",
  "Wyoming",
];

const INITIAL_FORM: CheckoutPayload = {
  shipping_first_name: "",
  shipping_last_name: "",
  shipping_email: "",
  shipping_phone: "",
  shipping_address_line1: "",
  shipping_address_line2: "",
  shipping_city: "",
  shipping_state: "",
  shipping_postal_code: "",
  shipping_country: "",
  billing_first_name: "",
  billing_last_name: "",
  billing_address_line1: "",
  billing_address_line2: "",
  billing_city: "",
  billing_state: "",
  billing_postal_code: "",
  billing_country: "",
  customer_notes: "",
  payment_method: "cash",
};

export default function CheckoutPage() {
  const [form, setForm] = useState<CheckoutPayload>(INITIAL_FORM);
  const [cart, setCart] = useState<Cart | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [userType, setUserType] = useState("Laboratory (manually reviewed)");
  const [subtotal, setSubtotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mapProfileToForm = (profile: Record<string, any>): Partial<CheckoutPayload> => {
    const shippingFirstName = profile.shipping_first_name || profile.first_name || "";
    const shippingLastName = profile.shipping_last_name || profile.last_name || "";
    const shippingEmail = profile.shipping_email || profile.email || "";
    const shippingPhone = profile.shipping_phone || profile.phone_number || profile.phone || "";
    const shippingAddressLine1 = profile.shipping_address_line1 || profile.Street_Address || "";
    const shippingAddressLine2 = profile.shipping_address_line2 || profile.Address_Line_2 || "";
    const shippingCity = profile.shipping_city || profile.Town_City || "";
    const shippingState = profile.shipping_state || profile.Country_and_State || "";
    const shippingPostalCode = profile.shipping_postal_code || profile.Zip_Code || "";
    const shippingCountry = profile.shipping_country || "";

    if (profile.Company_name) {
      setCompanyName(profile.Company_name);
    }
    if (profile.user_type) {
      setUserType(profile.user_type);
    }

    return {
      shipping_first_name: shippingFirstName,
      shipping_last_name: shippingLastName,
      shipping_email: shippingEmail,
      shipping_phone: shippingPhone,
      shipping_address_line1: shippingAddressLine1,
      shipping_address_line2: shippingAddressLine2,
      shipping_city: shippingCity,
      shipping_state: shippingState,
      shipping_postal_code: shippingPostalCode,
      shipping_country: shippingCountry,
      billing_first_name: profile.billing_first_name || shippingFirstName,
      billing_last_name: profile.billing_last_name || shippingLastName,
      billing_address_line1: profile.billing_address_line1 || shippingAddressLine1,
      billing_address_line2: profile.billing_address_line2 || shippingAddressLine2,
      billing_city: profile.billing_city || shippingCity,
      billing_state: profile.billing_state || shippingState,
      billing_postal_code: profile.billing_postal_code || shippingPostalCode,
      billing_country: profile.billing_country || shippingCountry,
      customer_notes: profile.customer_notes || "",
    };
  };

  useEffect(() => {
    const loadCart = async () => {
      try {
        const cart = await getCart();
        setCart(cart);
        setSubtotal(Number(cart.subtotal || 0));
      } catch (err) {
        if (err instanceof Error && err.message === "Not authenticated") {
          window.location.href = "/my-account";
          return;
        }
        setError(err instanceof Error ? err.message : "Unable to load cart");
      }
    };

    loadCart();
  }, []);


  useEffect(() => {
    const loadProfile = () => {
      if (typeof window === "undefined") return;

      const storedProfile = window.localStorage.getItem("checkout_profile") || window.localStorage.getItem("user_profile");
      if (!storedProfile) return;

      try {
        const profile = JSON.parse(storedProfile);
        const profileForm = mapProfileToForm(profile);
        setForm((prev) => ({ ...prev, ...profileForm }));
      } catch {
        // Ignore malformed profile data.
      }
    };

    loadProfile();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(
      "checkout_profile",
      JSON.stringify({
        ...form,
        Company_name: companyName,
        user_type: userType,
      })
    );
  }, [form, companyName, userType]);

  const handleChange =
    (field: keyof CheckoutPayload) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setForm((prev) => ({ ...prev, [field]: event.target.value }));
    };

  const canSubmit = useMemo(() => {
    return Boolean(
      form.shipping_first_name &&
        form.shipping_last_name &&
        form.shipping_email &&
        form.shipping_phone &&
        form.shipping_address_line1 &&
        form.shipping_city &&
        form.shipping_state &&
        form.shipping_postal_code &&
        form.shipping_country
    );
  }, [form]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const response = await checkout(form);
      setMessage(response?.message || "Order created successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setLoading(false);
    }
  };

  const shipping = 0;
  const taxRate = 10;
  const tax = subtotal * 0.1;
  const total = subtotal + shipping + tax;

  const formatCurrency = (value: number | string) => {
    const normalized = Number(value || 0);
    return normalized.toFixed(2);
  };

  return (
    <main className="max-w-6xl mx-auto px-6 py-12">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-[#0b2e59]">Checkout</h1>
        <Link href="/cart" className="text-blue-600 hover:underline">Back to cart</Link>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-wide text-[#5b6b7b] mb-8">
        <span className="font-semibold text-[#0b2e59]">Cart</span>
        <span className="h-px w-6 bg-[#dce7f1]" />
        <span className="font-semibold text-[#0b2e59]">Information</span>
        <span className="h-px w-6 bg-[#dce7f1]" />
        <span className="text-[#9fb1c3]">Shipping</span>
        <span className="h-px w-6 bg-[#dce7f1]" />
        <span className="text-[#9fb1c3]">Payment</span>
      </div>

      {error && <p className="text-red-600 mb-4">{error}</p>}
      {message && <p className="text-green-600 mb-4">{message}</p>}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <section className="space-y-6">
          <button type="button" className="w-full bg-black text-white py-3 rounded text-sm flex items-center justify-center gap-2">
            Buy with G Pay
          </button>
          <div className="text-center text-xs text-gray-400">OR</div>

          <div>
            <h2 className="text-lg font-semibold text-[#0b2e59] mb-4">Information</h2>
            <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
              Email address <span className="text-red-500">*</span>
            </label>
            <input className="w-full border p-2 rounded" placeholder="Email address" type="email" value={form.shipping_email} onChange={handleChange("shipping_email")} required />
            <p className="text-xs text-gray-400 mt-2">
              Already have an account? <Link href="/my-account" className="text-blue-600 hover:underline">Log in</Link>
            </p>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-[#0b2e59] mb-4">Shipping address</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                  First name <span className="text-red-500">*</span>
                </label>
                <input className="w-full border p-2 rounded" placeholder="First name" value={form.shipping_first_name} onChange={handleChange("shipping_first_name")} required />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                  Last name <span className="text-red-500">*</span>
                </label>
                <input className="w-full border p-2 rounded" placeholder="Last name" value={form.shipping_last_name} onChange={handleChange("shipping_last_name")} required />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                Company name
              </label>
              <input className="w-full border p-2 rounded" placeholder="Company name" value={companyName} onChange={(event) => setCompanyName(event.target.value)} />
            </div>

            <div className="mt-4">
              <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                Street address <span className="text-red-500">*</span>
              </label>
              <input className="w-full border p-2 rounded" placeholder="House number and street name" value={form.shipping_address_line1} onChange={handleChange("shipping_address_line1")} required />
            </div>
            <div className="mt-3">
              <input className="w-full border p-2 rounded" placeholder="Apartment, suite, unit, etc. (optional)" value={form.shipping_address_line2} onChange={handleChange("shipping_address_line2")} />
            </div>

            <div className="mt-4">
              <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                Country / Region <span className="text-red-500">*</span>
              </label>
              <select className="w-full border p-2 rounded" value={form.shipping_country} onChange={handleChange("shipping_country")} required>
                <option value="">Select country</option>
                <option value="United States (US)">United States (US)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              <div>
                <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                  Town / City <span className="text-red-500">*</span>
                </label>
                <input className="w-full border p-2 rounded" placeholder="Town / City" value={form.shipping_city} onChange={handleChange("shipping_city")} required />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                  State <span className="text-red-500">*</span>
                </label>
                <select className="w-full border p-2 rounded" value={form.shipping_state} onChange={handleChange("shipping_state")} required>
                  <option value="">Select state</option>
                  {US_STATES.map((state) => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                  Zip code <span className="text-red-500">*</span>
                </label>
                <input className="w-full border p-2 rounded" placeholder="Zip code" value={form.shipping_postal_code} onChange={handleChange("shipping_postal_code")} required />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">Phone (optional)</label>
              <input className="w-full border p-2 rounded" placeholder="Phone" value={form.shipping_phone} onChange={handleChange("shipping_phone")} required />
            </div>

            <div className="mt-4">
              <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                User type <span className="text-red-500">*</span>
              </label>
              <select className="w-full border p-2 rounded" value={userType} onChange={(event) => setUserType(event.target.value)}>
                <option value="Laboratory (manually reviewed)">Laboratory (manually reviewed)</option>
                <option value="University">University</option>
                <option value="Hospital">Hospital</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between text-sm text-gray-500">
            <Link href="/cart" className="hover:underline">&larr; Return to cart</Link>
            <button type="submit" className="bg-[#1f5fa5] text-white px-6 py-2 rounded" disabled={loading || !canSubmit}>
              {loading ? "Saving..." : "Continue to shipping"}
            </button>
          </div>
        </section>

        <section className="space-y-6">
          <div className="border rounded-lg p-5">
            <h2 className="text-xl font-semibold text-[#0b2e59] mb-4">Your order</h2>
            <div className="space-y-4">
              {cart?.items?.length ? (
                cart.items.map((item) => (
                  <div key={item.id} className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-medium text-sm text-[#0b2e59]">{item.product?.name}</p>
                      <p className="text-xs text-gray-500">Qty {item.quantity}</p>
                    </div>
                    <p className="text-sm font-semibold">${formatCurrency(item.total_price)}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500">Your cart is empty.</p>
              )}

              <div className="border-t pt-4 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Subtotal</span>
                  <span className="font-semibold">${formatCurrency(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Shipping (UPS)</span>
                  <span className="font-semibold">${formatCurrency(shipping)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Tax {taxRate ? `(${taxRate}%)` : ""}</span>
                  <span className="font-semibold">${formatCurrency(tax)}</span>
                </div>
              </div>

              <div className="border-t pt-4 flex items-center justify-between">
                <span className="text-sm font-semibold">Total</span>
                <span className="text-lg font-bold text-[#0b2e59]">${formatCurrency(total)}</span>
              </div>
            </div>
          </div>

          <div className="border rounded-lg p-5">
            <p className="text-sm font-semibold text-[#0b2e59] mb-3">Coupon code</p>
            <div className="flex gap-2">
              <input className="flex-1 border p-2 rounded" placeholder="Enter coupon" />
              <button type="button" className="px-4 py-2 border rounded text-sm">Apply</button>
            </div>
          </div>

          {!canSubmit && (
            <p className="text-sm text-amber-600">Add shipping and billing details before placing the order.</p>
          )}

          <button type="submit" className="w-full bg-[#0b2e59] text-white py-2 rounded" disabled={loading || !canSubmit}>
            {loading ? "PLACING ORDER..." : "Place order"}
          </button>
        </section>
      </form>
    </main>
  );
}
