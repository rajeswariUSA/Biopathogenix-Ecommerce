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
  payment_method: "card",
};

export default function CheckoutPage() {
  // Step management (1: Information, 2: Shipping, 3: Payment)
  const [currentStep, setCurrentStep] = useState(1);
  
  const [form, setForm] = useState<CheckoutPayload>(INITIAL_FORM);
  const [cart, setCart] = useState<Cart | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [userType, setUserType] = useState("Laboratory (manually reviewed)");
  const [subtotal, setSubtotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Payment card state
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCVV, setCardCVV] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [cardType, setCardType] = useState<string>("");
  
  // Bank account state
  const [accountNumber, setAccountNumber] = useState("");
  const [routingNumber, setRoutingNumber] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [bankName, setBankName] = useState("");
  
  // Validation error states
  const [cardErrors, setCardErrors] = useState({
    number: "",
    expiry: "",
    cvv: "",
    holder: ""
  });
  const [bankErrors, setBankErrors] = useState({
    routing: "",
    account: ""
  });
  
  // Tax and shipping state
  const [taxAmount, setTaxAmount] = useState(0);
  const [shippingCost, setShippingCost] = useState(0);
  const [taxRate, setTaxRate] = useState(0);
  
  // Billing address state
  const [useSameAddress, setUseSameAddress] = useState(true);
  
  // Stripe card state
  const [stripeCardComplete, setStripeCardComplete] = useState(false);
  const [stripeCardError, setStripeCardError] = useState<string>("");
  
  // Authentication state
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // Luhn Algorithm for card number validation
  const luhnCheck = (cardNumber: string): boolean => {
    const cleaned = cardNumber.replace(/\s/g, '');
    if (!/^\d+$/.test(cleaned)) return false;
    
    let sum = 0;
    let isEven = false;
    
    for (let i = cleaned.length - 1; i >= 0; i--) {
      let digit = parseInt(cleaned[i]);
      
      if (isEven) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      
      sum += digit;
      isEven = !isEven;
    }
    
    return sum % 10 === 0;
  };

  // Detect card type from number
  const detectCardType = (number: string): string => {
    const cleaned = number.replace(/\s/g, '');
    
    if (/^4/.test(cleaned)) return 'Visa';
    if (/^5[1-5]/.test(cleaned)) return 'Mastercard';
    if (/^3[47]/.test(cleaned)) return 'American Express';
    if (/^6(?:011|5)/.test(cleaned)) return 'Discover';
    if (/^35/.test(cleaned)) return 'JCB';
    if (/^(?:2131|1800|30[0-5])/.test(cleaned)) return 'Diners Club';
    
    return '';
  };

  // Validate card number
  const validateCardNumber = (number: string): boolean => {
    const cleaned = number.replace(/\s/g, '');
    return cleaned.length >= 13 && cleaned.length <= 19 && luhnCheck(number);
  };

  // Validate expiry date
  const validateExpiry = (expiry: string): boolean => {
    if (!expiry || expiry.length !== 5) return false;
    
    const [month, year] = expiry.split('/');
    const monthNum = parseInt(month);
    const yearNum = parseInt('20' + year);
    
    if (monthNum < 1 || monthNum > 12) return false;
    
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    
    if (yearNum < currentYear) return false;
    if (yearNum === currentYear && monthNum < currentMonth) return false;
    
    return true;
  };

  // Validate CVV
  const validateCVV = (cvv: string, cardType: string): boolean => {
    if (!cvv) return false;
    const length = cvv.length;
    
    // American Express requires 4 digits, others require 3
    if (cardType === 'American Express') {
      return length === 4;
    }
    return length === 3;
  };

  // Validate routing number (US banks use ABA routing number - 9 digits)
  const validateRoutingNumber = (routing: string): boolean => {
    if (routing.length !== 9 || !/^\d{9}$/.test(routing)) return false;
    
    // ABA routing number checksum validation
    const digits = routing.split('').map(Number);
    const checksum = (3 * (digits[0] + digits[3] + digits[6]) +
                     7 * (digits[1] + digits[4] + digits[7]) +
                     (digits[2] + digits[5] + digits[8])) % 10;
    
    return checksum === 0;
  };

  // Validate account number (basic format check)
  const validateAccountNumber = (account: string): boolean => {
    return account.length >= 4 && account.length <= 17 && /^\d+$/.test(account);
  };

  // Format card number with spaces
  const formatCardNumber = (value: string): string => {
    const cleaned = value.replace(/\D/g, '');
    const limited = cleaned.slice(0, 16);
    const groups = limited.match(/.{1,4}/g);
    return groups ? groups.join(' ') : limited;
  };

  // Format expiry date MM/YY
  const formatExpiry = (value: string): string => {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length >= 2) {
      return cleaned.slice(0, 2) + (cleaned.length > 2 ? '/' + cleaned.slice(2, 4) : '');
    }
    return cleaned;
  };

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCardNumber(e.target.value);
    setCardNumber(formatted);
    const type = detectCardType(formatted);
    setCardType(type);
    
    // Validate on blur or when complete
    if (formatted.replace(/\s/g, '').length >= 13) {
      if (!validateCardNumber(formatted)) {
        setCardErrors(prev => ({ ...prev, number: "Invalid card number" }));
      } else {
        setCardErrors(prev => ({ ...prev, number: "" }));
      }
    } else {
      setCardErrors(prev => ({ ...prev, number: "" }));
    }
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatExpiry(e.target.value);
    setCardExpiry(formatted);
    
    if (formatted.length === 5) {
      if (!validateExpiry(formatted)) {
        setCardErrors(prev => ({ ...prev, expiry: "Invalid or expired date" }));
      } else {
        setCardErrors(prev => ({ ...prev, expiry: "" }));
      }
    } else {
      setCardErrors(prev => ({ ...prev, expiry: "" }));
    }
  };

  const handleCVVChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 4);
    setCardCVV(cleaned);
    
    if (cleaned.length >= 3) {
      if (!validateCVV(cleaned, cardType)) {
        setCardErrors(prev => ({ ...prev, cvv: cardType === 'American Express' ? "AmEx requires 4 digits" : "CVV must be 3 digits" }));
      } else {
        setCardErrors(prev => ({ ...prev, cvv: "" }));
      }
    } else {
      setCardErrors(prev => ({ ...prev, cvv: "" }));
    }
  };

  const handleRoutingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 9);
    setRoutingNumber(cleaned);
    
    if (cleaned.length === 9) {
      if (!validateRoutingNumber(cleaned)) {
        setBankErrors(prev => ({ ...prev, routing: "Invalid routing number" }));
      } else {
        setBankErrors(prev => ({ ...prev, routing: "" }));
      }
    } else {
      setBankErrors(prev => ({ ...prev, routing: "" }));
    }
  };

  const handleAccountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/\D/g, '');
    setAccountNumber(cleaned);
    
    if (cleaned.length >= 4) {
      if (!validateAccountNumber(cleaned)) {
        setBankErrors(prev => ({ ...prev, account: "Invalid account number" }));
      } else {
        setBankErrors(prev => ({ ...prev, account: "" }));
      }
    } else {
      setBankErrors(prev => ({ ...prev, account: "" }));
    }
  };

  // Get card icon SVG based on card type
  const getCardIcon = (type: string) => {
    switch(type) {
      case 'Visa':
        return (
          <svg className="w-10 h-7" viewBox="0 0 48 32" xmlns="http://www.w3.org/2000/svg">
            <rect width="48" height="32" rx="4" fill="#1434CB"/>
            <text x="10" y="21" fill="#FFFFFF" fontSize="12" fontWeight="bold" fontFamily="Arial, Helvetica, sans-serif" letterSpacing="0.5">VISA</text>
          </svg>
        );
      case 'Mastercard':
        return (
          <svg className="w-10 h-7" viewBox="0 0 48 32" xmlns="http://www.w3.org/2000/svg">
            <rect width="48" height="32" rx="4" fill="#ffffff"/>
            <circle cx="18" cy="16" r="8" fill="#EB001B"/>
            <circle cx="30" cy="16" r="8" fill="#F79E1B"/>
            <path d="M24 9.8C22.2 11.3 21 13.5 21 16s1.2 4.7 3 6.2c1.8-1.5 3-3.7 3-6.2s-1.2-4.7-3-6.2z" fill="#FF5F00"/>
          </svg>
        );
      case 'American Express':
        return (
          <svg className="w-10 h-7" viewBox="0 0 48 32" xmlns="http://www.w3.org/2000/svg">
            <rect width="48" height="32" rx="4" fill="#006FCF"/>
            <text x="9" y="21" fill="#FFFFFF" fontSize="10" fontWeight="bold" fontFamily="Arial, Helvetica, sans-serif">AMEX</text>
          </svg>
        );
      case 'Discover':
        return (
          <svg className="w-10 h-7" viewBox="0 0 48 32" xmlns="http://www.w3.org/2000/svg">
            <rect width="48" height="32" rx="4" fill="#FF6000"/>
            <ellipse cx="38" cy="16" rx="8" ry="6" fill="#FFA500" opacity="0.9"/>
            <text x="5" y="21" fill="#000000" fontSize="9" fontWeight="bold" fontFamily="Arial, Helvetica, sans-serif">DISCOVER</text>
          </svg>
        );
      case 'JCB':
        return (
          <svg className="w-10 h-7" viewBox="0 0 48 32" xmlns="http://www.w3.org/2000/svg">
            <rect width="48" height="32" rx="4" fill="#0E4C96"/>
            <rect x="8" y="8" width="8" height="16" rx="3" fill="#FFFFFF"/>
            <rect x="18" y="8" width="8" height="16" rx="3" fill="#1AAF5D"/>
            <rect x="28" y="8" width="8" height="16" rx="3" fill="#ED1C24"/>
            <text x="10" y="19" fill="#0E4C96" fontSize="8" fontWeight="bold" fontFamily="Arial, sans-serif">J</text>
            <text x="20" y="19" fill="#FFFFFF" fontSize="8" fontWeight="bold" fontFamily="Arial, sans-serif">C</text>
            <text x="30" y="19" fill="#FFFFFF" fontSize="8" fontWeight="bold" fontFamily="Arial, sans-serif">B</text>
          </svg>
        );
      case 'Diners Club':
        return (
          <svg className="w-10 h-7" viewBox="0 0 48 32" xmlns="http://www.w3.org/2000/svg">
            <rect width="48" height="32" rx="4" fill="#0079BE"/>
            <circle cx="17" cy="16" r="7" fill="#FFFFFF"/>
            <circle cx="31" cy="16" r="7" fill="#FFFFFF"/>
            <circle cx="17" cy="16" r="5" fill="#0079BE"/>
            <circle cx="31" cy="16" r="5" fill="#0079BE"/>
          </svg>
        );
      default:
        return null;
    }
  };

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
      // Check if user is logged in
      const token = getAccessToken();
      setIsLoggedIn(!!token);
      
      if (!token) {
        setError("Please log in to continue. You must be logged in to place an order.");
        
        // Try to load guest cart for display only
        try {
          const guestCartData = localStorage.getItem('guest_cart');
          if (guestCartData) {
            const guestCart = JSON.parse(guestCartData);
            setCart(guestCart);
            setSubtotal(Number(guestCart.subtotal || 0));
          }
        } catch {
          // Ignore localStorage errors
        }
        return;
      }
      
      try {
        const cart = await getCart();
        setCart(cart);
        setSubtotal(Number(cart.subtotal || 0));
        setError(null);
      } catch (err) {
        // Check if it's an authentication error
        const errorMessage = err instanceof Error ? err.message : String(err);
        
        // Always show login error for checkout page
        setError("Please log in to continue. You must be logged in to place an order.");
        
        // Try to load guest cart for display only
        try {
          const guestCartData = localStorage.getItem('guest_cart');
          if (guestCartData) {
            const guestCart = JSON.parse(guestCartData);
            setCart(guestCart);
            setSubtotal(Number(guestCart.subtotal || 0));
          }
        } catch {
          // Ignore localStorage errors
        }
        
        console.log('Cart loading error:', errorMessage);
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

  // Sync billing address with shipping address when checkbox is checked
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
  }, [useSameAddress, form.shipping_first_name, form.shipping_last_name, form.shipping_address_line1, form.shipping_address_line2, form.shipping_city, form.shipping_state, form.shipping_postal_code, form.shipping_country]);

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

  // Calculate tax and shipping when shipping address changes
  useEffect(() => {
    const calculateTaxAndShipping = async () => {
      // Only calculate if we have complete shipping address
      if (!form.shipping_city || !form.shipping_state || 
          !form.shipping_postal_code || !form.shipping_country || !cart) {
        return;
      }

      try {
        const token = getAccessToken();
        if (!token) return;

        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/orders/calculate-tax-shipping/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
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
        // Silently fail - don't show error to user
      }
    };

    calculateTaxAndShipping();
  }, [form.shipping_city, form.shipping_state, form.shipping_postal_code, form.shipping_country, cart]);

  const handleChange =
    (field: keyof CheckoutPayload) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setForm((prev) => ({ ...prev, [field]: event.target.value }));
    };

  const canSubmit = useMemo(() => {
    return Boolean(
      isLoggedIn &&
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
  }, [isLoggedIn, form]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    // Validate payment method fields
    let hasErrors = false;

    if (form.payment_method === "card") {
      const errors = {
        number: "",
        expiry: "",
        cvv: "",
        holder: ""
      };

      // Check Stripe card completion
      if (!stripeCardComplete) {
        setStripeCardError("Please enter complete card information");
        hasErrors = true;
      }
      
      // Check cardholder name
      if (!cardHolder.trim()) {
        errors.holder = "Cardholder name is required";
        hasErrors = true;
      }

      setCardErrors(errors);
    } else if (form.payment_method === "bank_transfer") {
      const errors = {
        routing: "",
        account: ""
      };

      if (!validateRoutingNumber(routingNumber)) {
        errors.routing = "Invalid routing number";
        hasErrors = true;
      }
      if (!validateAccountNumber(accountNumber)) {
        errors.account = "Invalid account number";
        hasErrors = true;
      }

      setBankErrors(errors);
    }

    if (hasErrors) {
      setError("Please correct the payment information errors.");
      setLoading(false);
      return;
    }

    try {
      const response = await checkout(form);
      setMessage(response?.message || "Order created successfully.");
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Checkout failed";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Step navigation functions
  const goToShipping = () => {
    // Validate information step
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

  // Calculate totals using state variables
  const total = subtotal + shippingCost + taxAmount;

  const formatCurrency = (value: number | string) => {
    const normalized = Number(value || 0);
    return normalized.toFixed(2);
  };

  return (
    <Elements stripe={stripePromise}>
      <main className="max-w-6xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-[#0b2e59]">Checkout</h1>
          <Link href="/cart" className="text-blue-600 hover:underline">Back to cart</Link>
        </div>

      {/* Progress breadcrumb */}
      <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-wide text-[#5b6b7b] mb-8">
        <span className="font-semibold text-[#0b2e59]">Cart</span>
        <span className="h-px w-6 bg-[#dce7f1]" />
        <span className={currentStep >= 1 ? "font-semibold text-[#0b2e59]" : "text-[#9fb1c3]"}>Information</span>
        <span className="h-px w-6 bg-[#dce7f1]" />
        <span className={currentStep >= 2 ? "font-semibold text-[#0b2e59]" : "text-[#9fb1c3]"}>Shipping</span>
        <span className="h-px w-6 bg-[#dce7f1]" />
        <span className={currentStep >= 3 ? "font-semibold text-[#0b2e59]" : "text-[#9fb1c3]"}>Payment</span>
      </div>

      {!isLoggedIn && (
        <div className="bg-yellow-50 border-2 border-yellow-400 rounded-lg p-6 mb-6">
          <div className="flex items-start gap-3">
            <svg className="w-6 h-6 text-yellow-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-yellow-800 mb-2">Login Required</h3>
              <p className="text-yellow-700 mb-4">You must be logged in to place an order. Please log in or create an account to continue.</p>
              <Link 
                href="/my-account" 
                className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-colors"
              >
                Log in or Create Account
              </Link>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 relative">
          <button
            onClick={() => setError(null)}
            className="absolute top-2 right-2 text-red-500 hover:text-red-700 text-xl font-bold"
            aria-label="Dismiss error"
          >
            ×
          </button>
          <p className="text-red-700 font-medium mb-2 pr-8">{error}</p>
          {error.includes("log in") && (
            <Link 
              href="/my-account" 
              className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
            >
              Log in to continue
            </Link>
          )}
        </div>
      )}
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

          {/* Billing Address Section */}
          <div>
            <h3 className="text-lg font-semibold text-[#0b2e59] mb-4">Billing address</h3>
            <div className="mb-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={useSameAddress}
                  onChange={(e) => setUseSameAddress(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <span className="text-sm text-gray-700">Same as shipping address</span>
              </label>
            </div>

            {!useSameAddress && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                      First name <span className="text-red-500">*</span>
                    </label>
                    <input 
                      className="w-full border p-2 rounded" 
                      placeholder="First name" 
                      value={form.billing_first_name} 
                      onChange={handleChange("billing_first_name")} 
                      required={!useSameAddress}
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                      Last name <span className="text-red-500">*</span>
                    </label>
                    <input 
                      className="w-full border p-2 rounded" 
                      placeholder="Last name" 
                      value={form.billing_last_name} 
                      onChange={handleChange("billing_last_name")} 
                      required={!useSameAddress}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                    Street address <span className="text-red-500">*</span>
                  </label>
                  <input 
                    className="w-full border p-2 rounded" 
                    placeholder="House number and street name" 
                    value={form.billing_address_line1} 
                    onChange={handleChange("billing_address_line1")} 
                    required={!useSameAddress}
                  />
                </div>
                <div>
                  <input 
                    className="w-full border p-2 rounded" 
                    placeholder="Apartment, suite, unit, etc. (optional)" 
                    value={form.billing_address_line2} 
                    onChange={handleChange("billing_address_line2")} 
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                    Country / Region <span className="text-red-500">*</span>
                  </label>
                  <select 
                    className="w-full border p-2 rounded" 
                    value={form.billing_country} 
                    onChange={handleChange("billing_country")} 
                    required={!useSameAddress}
                  >
                    <option value="">Select country</option>
                    <option value="United States (US)">United States (US)</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                      Town / City <span className="text-red-500">*</span>
                    </label>
                    <input 
                      className="w-full border p-2 rounded" 
                      placeholder="Town / City" 
                      value={form.billing_city} 
                      onChange={handleChange("billing_city")} 
                      required={!useSameAddress}
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wide text-gray-400 mb-2">
                      State <span className="text-red-500">*</span>
                    </label>
                    <select 
                      className="w-full border p-2 rounded" 
                      value={form.billing_state} 
                      onChange={handleChange("billing_state")} 
                      required={!useSameAddress}
                    >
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
                    <input 
                      className="w-full border p-2 rounded" 
                      placeholder="Zip code" 
                      value={form.billing_postal_code} 
                      onChange={handleChange("billing_postal_code")} 
                      required={!useSameAddress}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Payment Method Section */}
          <div>
            <h3 className="text-xl font-bold text-[#0b2e59] mb-2">Payment</h3>
            <p className="text-sm text-gray-600 mb-6">All transactions are secure and encrypted.</p>
            <div className="space-y-4">
              
              {/* Credit/Debit Card */}
              <div className="space-y-3">
                <label className="flex items-center gap-3 bg-gray-50 border-2 border-gray-300 rounded-lg p-4 cursor-pointer hover:border-blue-400 transition-colors">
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
                  <div className="flex gap-1.5 items-center bg-white p-2 rounded border border-gray-200">
                    {getCardIcon('Visa')}
                    {getCardIcon('Mastercard')}
                    {getCardIcon('American Express')}
                    {getCardIcon('Discover')}
                    {getCardIcon('JCB')}
                    {getCardIcon('Diners Club')}
                  </div>
                </label>
                
                {form.payment_method === "card" && (
                  <div className="bg-gray-50 border-2 border-gray-300 rounded-lg p-6 space-y-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        CARD INFORMATION <span className="text-red-500">*</span>
                      </label>
                      <p className="text-xs text-gray-500 mb-3">
                        Secure payment processing powered by Stripe. Your card details are encrypted and never stored.
                      </p>
                      <StripeCardInput 
                        onChange={(complete, error) => {
                          setStripeCardComplete(complete);
                          setStripeCardError(error || "");
                        }}
                      />
                      {stripeCardError && (
                        <p className="text-red-500 text-xs mt-2">{stripeCardError}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        CARDHOLDER NAME <span className="text-red-500">*</span>
                      </label>
                      <input 
                        type="text" 
                        className={`w-full border-2 bg-white p-3 rounded-md focus:outline-none text-gray-700 ${
                          cardErrors.holder ? 'border-red-500 focus:border-red-500' : 'border-gray-300 focus:border-blue-500'
                        }`}
                        placeholder="Name on card"
                        value={cardHolder}
                        onChange={(e) => setCardHolder(e.target.value)}
                        required={form.payment_method === "card"}
                      />
                      {cardErrors.holder && (
                        <p className="text-red-500 text-xs mt-1">{cardErrors.holder}</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Bank Account Transfer */}
                <label className="flex items-center gap-3 bg-gray-50 border-2 border-gray-300 rounded-lg p-4 cursor-pointer hover:border-blue-400 transition-colors">
                  <input 
                    type="radio" 
                    name="payment_method" 
                    value="bank_transfer"
                    checked={form.payment_method === "bank_transfer"}
                    onChange={handleChange("payment_method")}
                    className="w-5 h-5"
                  />
                  <div className="flex-1">
                    <span className="font-bold text-[#0b2e59] text-base">Bank Transfer</span>
                  </div>
                  <svg className="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                  </svg>
                </label>

                {form.payment_method === "bank_transfer" && (
                  <div className="bg-gray-50 border-2 border-gray-300 rounded-lg p-6 space-y-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Account Holder Name <span className="text-red-500">*</span>
                      </label>
                      <input 
                        type="text" 
                        className="w-full border-2 border-gray-300 bg-white p-3 rounded-md focus:border-blue-500 focus:outline-none text-gray-700" 
                        placeholder="Full name on account"
                        value={accountHolder}
                        onChange={(e) => setAccountHolder(e.target.value)}
                        required={form.payment_method === "bank_transfer"}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Bank Name <span className="text-red-500">*</span>
                      </label>
                      <input 
                        type="text" 
                        className="w-full border-2 border-gray-300 bg-white p-3 rounded-md focus:border-blue-500 focus:outline-none text-gray-700" 
                        placeholder="Name of your bank"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        required={form.payment_method === "bank_transfer"}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Account Number <span className="text-red-500">*</span>
                        </label>
                        <input 
                          type="text" 
                          className={`w-full border-2 bg-white p-3 rounded-md focus:outline-none text-gray-700 ${
                            bankErrors.account ? 'border-red-500 focus:border-red-500' : 'border-gray-300 focus:border-blue-500'
                          }`}
                          placeholder="Account number"
                          value={accountNumber}
                          onChange={handleAccountChange}
                          required={form.payment_method === "bank_transfer"}
                        />
                        {bankErrors.account && (
                          <p className="text-red-500 text-xs mt-1">{bankErrors.account}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Routing Number <span className="text-red-500">*</span>
                        </label>
                        <input 
                          type="text" 
                          className={`w-full border-2 bg-white p-3 rounded-md focus:outline-none text-gray-700 ${
                            bankErrors.routing ? 'border-red-500 focus:border-red-500' : 'border-gray-300 focus:border-blue-500'
                          }`}
                          placeholder="9-digit routing"
                          value={routingNumber}
                          onChange={handleRoutingChange}
                          maxLength={9}
                          required={form.payment_method === "bank_transfer"}
                        />
                        {bankErrors.routing && (
                          <p className="text-red-500 text-xs mt-1">{bankErrors.routing}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Invoice Payment */}
                <label className="flex items-center gap-3 bg-gray-50 border-2 border-gray-300 rounded-lg p-4 cursor-pointer hover:border-blue-400 transition-colors">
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
                  <div className="bg-gray-50 border-2 border-gray-300 rounded-lg p-6">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-5">
                      <div className="flex items-start gap-3">
                        <svg className="w-6 h-6 text-blue-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                        </svg>
                        <div className="text-sm text-blue-900">
                          <strong className="block mb-3 text-base">Invoice Payment Instructions:</strong>
                          <div className="space-y-3 text-sm">
                            <div>
                              <strong className="text-blue-800">How It Works:</strong>
                              <ul className="space-y-1.5 mt-1.5 ml-4 text-xs leading-relaxed">
                                <li>• Click "Place Order" to submit your order request</li>
                                <li>• You'll receive an immediate order confirmation email</li>
                                <li>• A detailed invoice will be sent to your email within 24 hours</li>
                                <li>• Review the invoice including all charges (subtotal, shipping, taxes)</li>
                              </ul>
                            </div>
                            <div>
                              <strong className="text-blue-800">Payment Terms:</strong>
                              <ul className="space-y-1.5 mt-1.5 ml-4 text-xs leading-relaxed">
                                <li>• Payment due within terms specified on the invoice (typically Net 30)</li>
                                <li>• Accepted payment methods will be listed on the invoice</li>
                                <li>• Include invoice number with your payment</li>
                              </ul>
                            </div>
                            <div>
                              <strong className="text-blue-800">Order Fulfillment:</strong>
                              <ul className="space-y-1.5 mt-1.5 ml-4 text-xs leading-relaxed">
                                <li>• Your order will be processed after payment confirmation</li>
                                <li>• Shipping will begin once payment clears</li>
                                <li>• You'll receive tracking information via email</li>
                              </ul>
                            </div>
                            <div className="bg-white rounded-md p-3 mt-3 border border-blue-200">
                              <p className="text-xs text-blue-800">
                                <strong>Note:</strong> Shipping is calculated at $20 per product. 
                                Sales tax is calculated based on your shipping address and applicable state/country rates.
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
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
                  <span className="font-semibold">${formatCurrency(shippingCost)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Tax {taxRate ? `(${taxRate}%)` : ""}</span>
                  <span className="font-semibold">${formatCurrency(taxAmount)}</span>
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
            <p className="text-sm text-amber-600">
              {!isLoggedIn 
                ? "Please log in to place an order." 
                : "Add shipping and billing details before placing the order."}
            </p>
          )}

          <button type="submit" className="w-full bg-[#0b2e59] text-white py-2 rounded disabled:opacity-50 disabled:cursor-not-allowed" disabled={loading || !canSubmit} title={!isLoggedIn ? "Login required" : !canSubmit ? "Complete all required fields" : ""}>
            {loading ? "PLACING ORDER..." : "Place order"}
          </button>
        </section>
      </form>
      </main>
    </Elements>
  );
}
