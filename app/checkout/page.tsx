"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { Cart, CheckoutPayload, checkout, getCart } from "@/lib/cart";
import { getAccessToken } from "@/lib/auth";
import StripeCardInput from "@/components/checkout/StripeCardInput";

// Initialize Stripe
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "");

const US_STATES = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware",
  "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky",
  "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota", "Mississippi",
  "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey", "New Mexico",
  "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania",
  "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont",
  "Virginia", "Washington", "West Virginia", "Wisconsin", "Wyoming",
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
  shipping_country: "United States (US)",
  billing_first_name: "",
  billing_last_name: "",
  billing_address_line1: "",
  billing_address_line2: "",
  billing_city: "",
  billing_state: "",
  billing_postal_code: "",
  billing_country: "United States (US)",
  customer_notes: "",
  payment_method: "card",
};

export default function CheckoutPage() {
  const [currentStep, setCurrentStep] = useState(1); // 1: Information, 2: Shipping, 3: Payment
  const [form, setForm] = useState<CheckoutPayload>(INITIAL_FORM);
  const [cart, setCart] = useState<Cart | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [userType, setUserType] = useState("Laboratory (manually reviewed)");
  const [subtotal, setSubtotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [taxAmount, setTaxAmount] = useState(0);
  const [shippingCost, setShippingCost] = useState(0);
  const [taxRate, setTaxRate] = useState(0);
  const [useSameAddress, setUseSameAddress] = useState(true);
  const [stripeCardComplete, setStripeCardComplete] = useState(false);
  const [stripeCardError, setStripeCardError] = useState<string>("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [cardHolder, setCardHolder] = useState("");
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [orderDetails, setOrderDetails] = useState<any>(null);

  useEffect(() => {
    const loadCart = async () => {
      try {
        const token = getAccessToken();
        if (!token) {
          setIsLoggedIn(false);
          setError("Please log in to continue. You must be logged in to place an order.");
          return;
        }

        setIsLoggedIn(true);
        const cartData = await getCart();
        setCart(cartData);
        setSubtotal(Number(cartData.subtotal || 0));
      } catch (err) {
        setIsLoggedIn(false);
        setError("Please log in to continue. You must be logged in to place an order.");
      }
    };

    loadCart();
  }, []);

  useEffect(() => {
    const loadProfile = () => {
      if (typeof window === "undefined") return;
      const storedProfile = window.localStorage.getItem("checkout_profile");
      if (!storedProfile) return;

      try {
        const profile = JSON.parse(storedProfile);
        setForm((prev) => ({ ...prev, ...profile }));
        setCompanyName(profile.Company_name || "");
        setUserType(profile.user_type || "Laboratory (manually reviewed)");
      } catch {}
    };

    loadProfile();
  }, []);

  // Sync billing address with shipping when checkbox enabled
  useEffect(() => {
    if (useSameAddress) {
      setForm((prev) => ({
        ...prev,
        billing_first_name: prev.shipping_first_name,
        billing_last_name: prev.shipping_last_name,
        billing_address_line1: prev.shipping_address_line1,
        billing_address_line2: prev.shipping_address_line2,
        billing_city: prev.shipping_city,
        billing_state: prev.shipping_state,
        billing_postal_code: prev.shipping_postal_code,
        billing_country: prev.shipping_country,
      }));
    }
  }, [useSameAddress, form.shipping_first_name, form.shipping_last_name, form.shipping_address_line1, 
      form.shipping_address_line2, form.shipping_city, form.shipping_state, form.shipping_postal_code, form.shipping_country]);

  // Calculate tax and shipping when address complete
  useEffect(() => {
    const calculateTaxAndShipping = async () => {
      if (!form.shipping_city || !form.shipping_state || !form.shipping_postal_code || 
          !form.shipping_country || !cart) return;

      try {
        const token = getAccessToken();
        if (!token) return;

        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/orders/calculate-tax-shipping/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({
            shipping_city: form.shipping_city,
            shipping_state: form.shipping_state,
            shipping_postal_code: form.shipping_postal_code,
            shipping_country: form.shipping_country
          })
        });

        if (response.ok) {
          const data = await response.json();
          if (data.status === 'success') {
            setTaxAmount(parseFloat(data.data.tax_amount));
            setShippingCost(parseFloat(data.data.shipping_cost));
            setTaxRate(data.data.tax_rate);
          }
        }
      } catch (err) {
        console.error('Tax calculation error:', err);
      }
    };

    calculateTaxAndShipping();
  }, [form.shipping_city, form.shipping_state, form.shipping_postal_code, form.shipping_country, cart]);

  const handleChange = (field: keyof CheckoutPayload) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setForm((prev) => ({ ...prev, [field]: event.target.value }));
    };

  const goToShipping = () => {
    if (!form.shipping_first_name || !form.shipping_last_name || !form.shipping_email ||
        !form.shipping_phone || !form.shipping_address_line1 || !form.shipping_city ||
        !form.shipping_state || !form.shipping_postal_code || !form.shipping_country) {
      setError("Please fill in all required fields");
      return;
    }
    setError(null);
    setCurrentStep(2);
    window.scrollTo(0, 0);
  };

  const goToPayment = () => {
    setCurrentStep(3);
    window.scrollTo(0, 0);
  };

  const goBackToInformation = () => {
    setCurrentStep(1);
    window.scrollTo(0, 0);
  };

  const goBackToShipping = () => {
    setCurrentStep(2);
    window.scrollTo(0, 0);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    // Validate card completion for card payment
    if (form.payment_method === "card" && !stripeCardComplete) {
      setStripeCardError("Please enter complete card information");
      setError("Please enter complete card information");
      setLoading(false);
      return;
    }

    if (form.payment_method === "card" && !cardHolder.trim()) {
      setError("Cardholder name is required");
      setLoading(false);
      return;
    }

    try {
      const response = await checkout(form);
      
      // Store order details for confirmation modal
      setOrderDetails(response?.data || {});
      setOrderSuccess(true);
      
      // Clear cart data
      setCart(null);
      setSubtotal(0);
      
      // Scroll to top
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Checkout failed";
      setError(errorMessage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setLoading(false);
    }
  };

  const total = subtotal + shippingCost + taxAmount;
  const formatCurrency = (value: number | string) => Number(value || 0).toFixed(2);

  return (
    <Elements stripe={stripePromise}>
      <main className="max-w-6xl mx-auto px-6 py-12">
        {/* Processing Overlay */}
        {loading && (
          <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center">
            <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md text-center">
              <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Processing Your Order</h3>
              <p className="text-gray-600">Please wait while we process your order...</p>
              <p className="text-sm text-gray-500 mt-4">Do not close this page</p>
            </div>
          </div>
        )}

        {/* Order Success Modal */}
        {orderSuccess && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              {/* Success Header */}
              <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-8 text-white text-center">
                <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-12 h-12 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h2 className="text-3xl font-bold mb-2">Order Placed Successfully!</h2>
                <p className="text-green-50 text-lg">Thank you for your purchase</p>
              </div>

              {/* Order Details */}
              <div className="p-8">
                <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-6 mb-6">
                  <div className="flex items-center gap-3 mb-4">
                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <h3 className="text-lg font-semibold text-blue-900">Order Information</h3>
                  </div>
                  
                  {orderDetails?.order_number && (
                    <div className="mb-4 pb-4 border-b border-blue-200">
                      <p className="text-sm text-blue-700 mb-1">Order Number</p>
                      <p className="text-2xl font-bold text-blue-900">{orderDetails.order_number}</p>
                    </div>
                  )}

                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Email Confirmation Sent To:</span>
                      <span className="font-semibold text-gray-900">{form.shipping_email}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Payment Method:</span>
                      <span className="font-semibold text-gray-900 capitalize">
                        {form.payment_method === "card" ? "Credit/Debit Card" : form.payment_method}
                      </span>
                    </div>
                    {orderDetails?.total && (
                      <div className="flex justify-between pt-3 border-t border-blue-200">
                        <span className="text-gray-600">Order Total:</span>
                        <span className="text-xl font-bold text-blue-900">${formatCurrency(orderDetails.total)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Next Steps */}
                <div className="bg-gray-50 rounded-lg p-6 mb-6">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    What's Next?
                  </h3>
                  <ul className="space-y-2 text-sm text-gray-700">
                    <li className="flex items-start gap-2">
                      <span className="text-green-500 mt-1">✓</span>
                      <span>A confirmation email has been sent to your email address</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-500 mt-1">✓</span>
                      <span>
                        {form.payment_method === "card" 
                          ? "Your payment has been processed and your order will be shipped soon"
                          : "We will send you an invoice within 24 hours"
                        }
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-500 mt-1">✓</span>
                      <span>You can track your order status in your account dashboard</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-500 mt-1">✓</span>
                      <span>We will notify you when your order ships</span>
                    </li>
                  </ul>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <Link 
                    href="/my-account" 
                    className="flex-1 bg-[#0b2e59] hover:bg-[#0a2547] text-white text-center px-6 py-3 rounded-lg font-semibold transition-colors"
                  >
                    View Order Details
                  </Link>
                  <Link 
                    href="/shop" 
                    className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 text-center px-6 py-3 rounded-lg font-semibold transition-colors"
                  >
                    Continue Shopping
                  </Link>
                </div>

                {/* Support Info */}
                <div className="mt-6 pt-6 border-t text-center text-sm text-gray-600">
                  <p>Need help? Contact us at <a href="mailto:support@biopathogenix.com" className="text-blue-600 hover:underline font-medium">support@biopathogenix.com</a></p>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-[#0b2e59]">Checkout</h1>
          <Link href="/cart" className="text-blue-600 hover:underline">Back to cart</Link>
        </div>

        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-wide text-[#5b6b7b] mb-8">
          <span className="font-semibold text-[#0b2e59]">Cart</span>
          <span className="h-px w-6 bg-[#dce7f1]" />
          <span className={currentStep >= 1 ? "font-semibold text-[#0b2e59]" : "text-[#9fb1c3]"}>Information</span>
          <span className="h-px w-6 bg-[#dce7f1]" />
          <span className={currentStep >= 2 ? "font-semibold text-[#0b2e59]" : "text-[#9fb1c3]"}>Shipping</span>
          <span className="h-px w-6 bg-[#dce7f1]" />
          <span className={currentStep >= 3 ? "font-semibold text-[#0b2e59]" : "text-[#9fb1c3]"}>Payment</span>
        </div>

        {/* Login Warning */}
        {!isLoggedIn && (
          <div className="bg-yellow-50 border-2 border-yellow-400 rounded-lg p-6 mb-6">
            <div className="flex items-start gap-3">
              <svg className="w-6 h-6 text-yellow-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <h3 className="text-lg font-semibold text-yellow-800 mb-2">Login Required</h3>
                <p className="text-yellow-700 mb-4">You must be logged in to place an order.</p>
                <Link href="/my-account" className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg text-sm font-medium">
                  Log in or Create Account
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 relative">
            <button onClick={() => setError(null)} className="absolute top-2 right-2 text-red-500 hover:text-red-700 text-xl font-bold">×</button>
            <p className="text-red-700 font-medium pr-8">{error}</p>
          </div>
        )}

        {/* Success Message */}
        {message && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
            <p className="text-green-700 font-medium">{message}</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          {/* Left Column - Steps */}
          <section className="space-y-6">
            {/* Step 1: Information */}
            {currentStep === 1 && (
              <>
                <button type="button" className="w-full bg-black text-white py-3 rounded text-sm flex items-center justify-center gap-2">
                  Buy with G Pay
                </button>
                <div className="text-center text-xs text-gray-400">OR</div>

                <div>
                  <h2 className="text-lg font-semibold text-[#0b2e59] mb-4">Information</h2>
                  <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                    Email address <span className="text-red-500">*</span>
                  </label>
                  <input 
                    className="w-full border p-3 rounded" 
                    placeholder="Email address" 
                    type="email" 
                    value={form.shipping_email} 
                    onChange={handleChange("shipping_email")} 
                    required 
                  />
                  <p className="text-xs text-gray-400 mt-2">
                    Already have an account? <Link href="/my-account" className="text-blue-600 hover:underline">Log in</Link>
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-[#0b2e59] mb-4">Shipping address</h3>
                  
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                        First name <span className="text-red-500">*</span>
                      </label>
                      <input className="w-full border p-3 rounded" value={form.shipping_first_name} onChange={handleChange("shipping_first_name")} required />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                        Last name <span className="text-red-500">*</span>
                      </label>
                      <input className="w-full border p-3 rounded" value={form.shipping_last_name} onChange={handleChange("shipping_last_name")} required />
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">Company name</label>
                    <input className="w-full border p-3 rounded" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
                  </div>

                  <div className="mb-4">
                    <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                      Street address <span className="text-red-500">*</span>
                    </label>
                    <input className="w-full border p-3 rounded" placeholder="House number and street name" value={form.shipping_address_line1} onChange={handleChange("shipping_address_line1")} required />
                  </div>

                  <div className="mb-4">
                    <input className="w-full border p-3 rounded" placeholder="Apartment, suite, unit, etc. (optional)" value={form.shipping_address_line2} onChange={handleChange("shipping_address_line2")} />
                  </div>

                  <div className="mb-4">
                    <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                      Country / Region <span className="text-red-500">*</span>
                    </label>
                    <select className="w-full border p-3 rounded" value={form.shipping_country} onChange={handleChange("shipping_country")} required>
                      <option value="">Select country</option>
                      <option value="United States (US)">United States (US)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                        Town / City <span className="text-red-500">*</span>
                      </label>
                      <input className="w-full border p-3 rounded" value={form.shipping_city} onChange={handleChange("shipping_city")} required />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                        State <span className="text-red-500">*</span>
                      </label>
                      <select className="w-full border p-3 rounded" value={form.shipping_state} onChange={handleChange("shipping_state")} required>
                        <option value="">Select state</option>
                        {US_STATES.map((state) => (
                          <option key={state} value={state}>{state}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                      Zip code <span className="text-red-500">*</span>
                    </label>
                    <input className="w-full border p-3 rounded" value={form.shipping_postal_code} onChange={handleChange("shipping_postal_code")} required />
                  </div>

                  <div className="mb-4">
                    <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                      Phone (optional)
                    </label>
                    <input className="w-full border p-3 rounded" type="tel" value={form.shipping_phone} onChange={handleChange("shipping_phone")} />
                  </div>

                  <div className="mb-4">
                    <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">User Type</label>
                    <select className="w-full border p-3 rounded" value={userType} onChange={( e) => setUserType(e.target.value)}>
                      <option value="Laboratory (manually reviewed)">Laboratory (manually reviewed)</option>
                      <option value="Student/Academic">Student/Academic</option>
                      <option value="Hospital/Clinical">Hospital/Clinical</option>
                      <option value="Pharmaceutical">Pharmaceutical</option>
                      <option value="Biotechnology">Biotechnology</option>
                      <option value="Government">Government</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <Link href="/cart" className="text-blue-600 hover:underline text-sm">← Return to cart</Link>
                  <button 
                    type="button" 
                    onClick={goToShipping} 
                    className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded text-sm font-medium"
                    disabled={!isLoggedIn}
                  >
                    Continue to shipping
                  </button>
                </div>
              </>
            )}

            {/* Step 2: Shipping */}
            {currentStep === 2 && (
              <>
                {/* Contact Summary */}
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-xs uppercase tracking-wide text-gray-400">Contact</p>
                      <p className="text-sm text-[#0b2e59]">{form.shipping_email}</p>
                    </div>
                    <button type="button" onClick={goBackToInformation} className="text-blue-600 hover:underline text-sm">Change</button>
                  </div>
                </div>

                {/* Ship To Summary */}
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-xs uppercase tracking-wide text-gray-400">Ship to</p>
                      <p className="text-sm text-[#0b2e59]">
                        {form.shipping_address_line1}, {form.shipping_city}, {form.shipping_state} {form.shipping_postal_code}
                      </p>
                    </div>
                    <button type="button" onClick={goBackToInformation} className="text-blue-600 hover:underline text-sm">Change</button>
                  </div>
                </div>

                <div>
                  <h2 className="text-lg font-semibold text-[#0b2e59] mb-4">Shipping Method</h2>
                  <div className="bg-gray-100 border border-gray-300 rounded-lg p-4 cursor-not-allowed opacity-80">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-[#0b2e59]">UPS Ground</span>
                        <span className="text-xs text-gray-500">(Calculated automatically)</span>
                      </div>
                      <span className="text-sm font-semibold">${formatCurrency(shippingCost)}</span>
                    </div>
                    {shippingCost > 0 && (
                      <p className="text-xs text-gray-500 mt-2">
                        Based on number of products in your order
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">Order notes (optional)</label>
                  <textarea 
                    className="w-full border p-3 rounded" 
                    rows={4} 
                    placeholder="Notes about your order, e.g. special notes for delivery."
                    value={form.customer_notes}
                    onChange={handleChange("customer_notes")}
                  />
                </div>

                <div className="flex justify-between items-center">
                  <button type="button" onClick={goBackToInformation} className="text-blue-600 hover:underline text-sm">← Return to information</button>
                  <button 
                    type="button" 
                    onClick={goToPayment} 
                    className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded text-sm font-medium"
                  >
                    Continue to payment
                  </button>
                </div>
              </>
            )}

            {/* Step 3: Payment */}
            {currentStep === 3 && (
              <form onSubmit={handleSubmit}>
                {/* Contact Summary */}
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-xs uppercase tracking-wide text-gray-400">Contact</p>
                      <p className="text-sm text-[#0b2e59]">{form.shipping_email}</p>
                    </div>
                    <button type="button" onClick={goBackToInformation} className="text-blue-600 hover:underline text-sm">Change</button>
                  </div>
                </div>

                {/* Ship To Summary */}
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-xs uppercase tracking-wide text-gray-400">Ship to</p>
                      <p className="text-sm text-[#0b2e59]">
                        {form.shipping_address_line1}, {form.shipping_city}, {form.shipping_state} {form.shipping_postal_code}
                      </p>
                    </div>
                    <button type="button" onClick={goBackToInformation} className="text-blue-600 hover:underline text-sm">Change</button>
                  </div>
                </div>

                {/* Method Summary */}
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-6">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-xs uppercase tracking-wide text-gray-400">Method</p>
                      <p className="text-sm text-[#0b2e59]">UPS · ${formatCurrency(shippingCost)}</p>
                    </div>
                    <button type="button" onClick={goBackToShipping} className="text-blue-600 hover:underline text-sm">Change</button>
                  </div>
                </div>

                {/* Billing Details */}
                <div className="mb-6">
                  <h2 className="text-lg font-semibold text-[#0b2e59] mb-4">Billing details</h2>
                  <div className="space-y-3">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input 
                        type="radio" 
                        name="billing_address" 
                        checked={useSameAddress}
                        onChange={() => setUseSameAddress(true)}
                        className="w-4 h-4"
                      />
                      <span className="text-sm">Same as shipping address</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input 
                        type="radio" 
                        name="billing_address" 
                        checked={!useSameAddress}
                        onChange={() => setUseSameAddress(false)}
                        className="w-4 h-4"
                      />
                      <span className="text-sm">Use a different billing address</span>
                    </label>
                  </div>
                </div>

                {/* Payment */}
                <div className="mb-6">
                  <h2 className="text-lg font-semibold text-[#0b2e59] mb-2">Payment</h2>
                  <p className="text-xs text-gray-500 mb-4">All transactions are secure and encrypted.</p>

                  <div className="space-y-3 mb-6">
                    {/* Card Payment */}
                    <label className="flex items-center gap-3 bg-gray-50 border-2 border-gray-300 rounded-lg p-4 cursor-pointer hover:border-blue-400">
                      <input 
                        type="radio" 
                        name="payment_method" 
                        value="card"
                        checked={form.payment_method === "card"}
                        onChange={handleChange("payment_method")}
                        className="w-5 h-5"
                      />
                      <div className="flex-1">
                        <span className="font-bold text-[#0b2e59] text-base">Card</span>
                      </div>
                      <div className="flex gap-2">
                        <img src="https://cdn-icons-png.flaticon.com/512/349/349221.png" alt="Visa" className="h-6" />
                        <img src="https://cdn-icons-png.flaticon.com/512/349/349228.png" alt="Mastercard" className="h-6" />
                        <img src="https://cdn-icons-png.flaticon.com/512/349/349230.png" alt="Amex" className="h-6" />
                      </div>
                    </label>

                    {form.payment_method === "card" && (
                      <div className="bg-gray-50 border-2 border-gray-300 rounded-lg p-6">
                        <StripeCardInput 
                          onChange={(complete, error) => {
                            setStripeCardComplete(complete);
                            setStripeCardError(error || "");
                          }}
                        />
                        {stripeCardError && <p className="text-red-500 text-xs mt-2">{stripeCardError}</p>}
                        
                        <div className="mt-4">
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Cardholder Name <span className="text-red-500">*</span>
                          </label>
                          <input 
                            type="text" 
                            className="w-full border-2 border-gray-300 bg-white p-3 rounded-md"
                            placeholder="Name on card"
                            value={cardHolder}
                            onChange={(e) => setCardHolder(e.target.value)}
                            required
                          />
                        </div>
                      </div>
                    )}

                    {/* Invoice Payment */}
                    <label className="flex items-center gap-3 bg-gray-50 border-2 border-gray-300 rounded-lg p-4 cursor-pointer hover:border-blue-400">
                      <input 
                        type="radio" 
                        name="payment_method" 
                        value="invoice"
                        checked={form.payment_method === "invoice"}
                        onChange={handleChange("payment_method")}
                        className="w-5 h-5"
                      />
                      <div className="flex-1">
                        <span className="font-bold text-[#0b2e59] text-base">Invoice</span>
                      </div>
                      <svg className="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </label>

                    {form.payment_method === "invoice" && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex items-start gap-3">
                          <svg className="w-5 h-5 text-blue-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                          </svg>
                          <div className="text-sm text-blue-900">
                            <strong className="block mb-2">How Invoice Payment Works:</strong>
                            <ul className="space-y-1.5 text-xs leading-relaxed">
                              <li>• Click "Place Order" to submit your order request</li>
                              <li>• You'll receive an order confirmation email immediately</li>
                              <li>• We'll send a detailed invoice within 24 hours</li>
                              <li>• Payment methods: Bank transfer, check, or wire</li>
                              <li>• Payment due within invoice terms (typically Net 30)</li>
                              <li>• Shipping: $20 per product</li>
                              <li>• Tax calculated based on your location</li>
                              <li>• Your order ships once payment is confirmed</li>
                            </ul>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <p className="text-xs text-gray-500 mb-6">
                  Your personal data will be used to process your order, support your experience throughout this website, and for other purposes described in our privacy policy.
                </p>

                <div className="flex justify-between items-center">
                  <button type="button" onClick={goBackToShipping} className="text-blue-600 hover:underline text-sm">← Return to shipping</button>
                  <button 
                    type="submit" 
                    className="bg-[#0b2e59] hover:bg-[#0a2547] text-white px-8 py-3 rounded text-sm font-medium disabled:opacity-50"
                    disabled={loading || !isLoggedIn}
                  >
                    {loading ? "Placing order..." : "Place order"}
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Right Column - Order Summary */}
          <section className="space-y-6">
            <div className="border rounded-lg p-5">
              <h2 className="text-xl font-semibold text-[#0b2e59] mb-4">Your order</h2>
              <div className="space-y-4">
                {cart?.items?.length ? (
                  cart.items.map((item) => (
                    <div key={item.id} className="flex items-start justify-between gap-4">
                      <div className="flex gap-3">
                        {item.product?.primary_image?.image_url && (
                          <div className="w-16 h-16 bg-gray-100 rounded flex-shrink-0">
                            <img src={item.product.primary_image.image_url} alt={item.product.name} className="w-full h-full object-cover rounded" />
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-sm text-[#0b2e59]">{item.product?.name}</p>
                          <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                        </div>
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
                    <span className="text-gray-500">Shipping</span>
                    <span className="font-semibold">${formatCurrency(shippingCost)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Tax {taxRate ? `(${taxRate.toFixed(2)}%)` : ""}</span>
                    <span className="font-semibold">${formatCurrency(taxAmount)}</span>
                  </div>
                </div>

                <div className="border-t pt-4 flex items-center justify-between">
                  <span className="text-sm font-semibold">Total</span>
                  <span className="text-lg font-bold text-[#0b2e59]">${formatCurrency(total)}</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </Elements>
  );
}
