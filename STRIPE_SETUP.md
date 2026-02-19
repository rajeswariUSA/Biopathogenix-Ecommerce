# Payment Integration Setup Guide

This guide explains the complete payment processing architecture for BioPathogenix checkout system.

## Architecture Overview

The payment system uses a **two-tier** approach:

1. **Stripe** → Card verification only (validates card is real and active)
2. **QuickBooks Online** → Actual payment processing + invoice generation

### Why This Architecture?

- ✅ **PCI Compliance**: Stripe handles sensitive card data securely
- ✅ **Centralized Accounting**: All transactions flow through QuickBooks
- ✅ **Professional Invoicing**: QuickBooks generates and sends invoices
- ✅ **Fraud Prevention**: Stripe validates cards before processing
- ✅ **Payment Flexibility**: Support cards, bank transfers, and manual invoices

---

## Payment Flow

```
┌─────────────┐
│   Customer  │
│  Checkout   │
└──────┬──────┘
       │
       ▼
┌─────────────────────┐
│ Payment Method?     │
└──────┬──────────────┘
       │
       ├─── CARD ────────────────┐
       │                         ▼
       │              ┌─────────────────────┐
       │              │ Stripe CardElement  │
       │              │ (Verify Card)       │
       │              └──────┬──────────────┘
       │                     │
       │                     ▼
       │              ┌─────────────────────┐
       │              │ QuickBooks Online   │
       │              │ - Process Payment   │
       │              │ - Generate Invoice  │
       │              │ - Send Email        │
       │              └─────────────────────┘
       │
       ├─── BANK TRANSFER ───────┐
       │                         ▼
       │              ┌─────────────────────┐
       │              │ QuickBooks Online   │
       │              │ - Create Invoice    │
       │              │ - Send Email        │
       │              │ - Wait for Payment  │
       │              └─────────────────────┘
       │
       └─── INVOICE ─────────────┐
                                 ▼
                      ┌─────────────────────┐
                      │ QuickBooks Online   │
                      │ - Create Invoice    │
                      │ - Send Email        │
                      │ - Manual Processing │
                      └─────────────────────┘
```

---

## Prerequisites

### 1. Stripe Account (Card Verification)
- Sign up at [https://stripe.com](https://stripe.com)
- Get test API keys from [Dashboard → API Keys](https://dashboard.stripe.com/apikeys)

### 2. QuickBooks Online Account (Payment & Invoicing)
- Sign up at [https://quickbooks.intuit.com](https://quickbooks.intuit.com)
- Create a QuickBooks Online Developer account
- Get credentials from [Developer Portal](https://developer.intuit.com/app/developer/qbo/docs/get-started)

---

## Frontend Setup

### 1. Environment Variables

The Stripe publishable key has been configured in `.env.local`:

```bash
# .env.local (project root)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_51I1t1PC9c7KeLrim...
NEXT_PUBLIC_API_URL=http://localhost:8000
```

**Your actual Stripe key is already configured.**

### 2. Stripe Elements Integration

The checkout page uses Stripe Elements for secure card verification:

- **File**: `app/checkout/page.tsx`
- **Component**: `components/checkout/StripeCardInput.tsx`
- **Purpose**: Verify card validity WITHOUT charging
- **Features**:
  - Secure card input (PCI compliant)
  - Real-time validation
  - Card brand detection
  - Error messages

### 3. Billing Address Collection

Billing address is collected for verification:
- Checkbox to use shipping address as billing (default: checked)
- Separate billing fields when unchecked
- Used for Address Verification System (AVS)

---

## Backend Setup

### 1. Install Required Packages

```bash
cd backend
pip install stripe intuit-oauth python-quickbooks
```

### 2. Environment Variables

Configure both Stripe and QuickBooks in `backend/.env`:

```bash
# Stripe Card Verification
STRIPE_SECRET_KEY=sk_test_51I1t1PC9c7KeLrim...
STRIPE_PUBLISHABLE_KEY=pk_test_51I1t1PC9c7KeLrim...

# QuickBooks Payment Processing
QUICKBOOKS_CLIENT_ID=your_quickbooks_client_id
QUICKBOOKS_CLIENT_SECRET=your_quickbooks_client_secret
QUICKBOOKS_ENVIRONMENT=sandbox
QUICKBOOKS_REDIRECT_URI=http://localhost:8000/api/quickbooks/callback/
QUICKBOOKS_COMPANY_ID=your_company_id
```

**Stripe keys are already configured. You need to add QuickBooks credentials.**

### 3. Django Settings

Configuration added to `backend/restserver/settings.py`:

```python
# Stripe (card verification only)
STRIPE_SECRET_KEY = os.getenv('STRIPE_SECRET_KEY', '')

# QuickBooks (payment processing & invoicing)
QUICKBOOKS_CLIENT_ID = os.getenv('QUICKBOOKS_CLIENT_ID', '')
QUICKBOOKS_CLIENT_SECRET = os.getenv('QUICKBOOKS_CLIENT_SECRET', '')
QUICKBOOKS_ENVIRONMENT = os.getenv('QUICKBOOKS_ENVIRONMENT', 'sandbox')
QUICKBOOKS_COMPANY_ID = os.getenv('QUICKBOOKS_COMPANY_ID', '')
```

### 4. QuickBooks Service Module

Created `backend/orders/quickbooks_service.py` with:
- Customer management (create/update)
- Invoice generation
- Payment processing
- Email automation

---

## Getting QuickBooks Credentials

### Step 1: Create QuickBooks Developer Account

1. Go to [https://developer.intuit.com](https://developer.intuit.com)
2. Sign in or create account
3. Click "Create an app"

### Step 2: Create App

1. Select "QuickBooks Online and Payments"
2. App name: "BioPathogenix Checkout"
3. Select scopes:
   - ✅ Accounting
   - ✅ Payment

### Step 3: Get Credentials

1. Go to **Keys & credentials** tab
2. Copy **Client ID** and **Client Secret**
3. Set **Redirect URI**: `http://localhost:8000/api/quickbooks/callback/`

### Step 4: Get Company ID

1. Log into your QuickBooks Online account
2. Go to **Settings** → **Account and Settings**
3. Click **Billing & Subscription**
4. Your Company ID (Realm ID) is in the URL or settings

### Step 5: Update .env File

```bash
# backend/.env
QUICKBOOKS_CLIENT_ID=ABQyEnVhJc...YourClientID
QUICKBOOKS_CLIENT_SECRET=p2Kx...YourClientSecret
QUICKBOOKS_ENVIRONMENT=sandbox
QUICKBOOKS_REDIRECT_URI=http://localhost:8000/api/quickbooks/callback/
QUICKBOOKS_COMPANY_ID=123456789012345
```

---

## Testing the Integration

### Test Card Numbers

Stripe provides test card numbers for different scenarios:

| Card Number | Description |
|-------------|-------------|
| `4242 4242 4242 4242` | Successful payment |
| `4000 0025 0000 3155` | Requires 3D Secure authentication |
| `4000 0000 0000 9995` | Card declined (insufficient funds) |
| `4000 0000 0000 0002` | Card declined (generic) |

**Test Card Details:**
- **Expiry Date**: Any future date (e.g., `12/34`)
- **CVV**: Any 3 digits (e.g., `123`)
- **ZIP Code**: Any 5 digits (e.g., `12345`)

### Testing Workflow

1. **Start the servers**:
   ```bash
   # Frontend (port 3000)
   npm run dev
   
   # Backend (port 8000)
   cd backend
   python manage.py runserver
   ```

2. **Add items to cart** at [http://localhost:3000/shop](http://localhost:3000/shop)

3. **Go to checkout** at [http://localhost:3000/checkout](http://localhost:3000/checkout)

4. **Fill in shipping address**

5. **Select "Card" payment method**

6. **Enter test card**: `4242 4242 4242 4242`

7. **Fill in cardholder name**

8. **Place order**

9. **Check Stripe Dashboard**: 
   - Go to **Payments** → **All payments**
   - You should see the test payment

---

## How It Works

### Card Payment Flow (Detailed)

```
1. Customer enters card details
   ↓
2. Stripe CardElement validates format
   ↓
3. Customer clicks "Place Order"
   ↓
4. Frontend: Order created via API
   ↓
5. Backend: Create order in database
   ↓
6. Backend: Create Stripe SetupIntent (card verification)
   ↓
7. Frontend: Stripe confirms card setup
   ↓
8. Frontend: Calls payment verify endpoint
   ↓
9. Backend: Verify Stripe setup succeeded
   ↓
10. Backend: Create QuickBooks customer (if new)
   ↓
11. Backend: Create QuickBooks invoice
   ↓
12. Backend: Process payment in QuickBooks
   ↓
13. Backend: Send invoice email via QuickBooks
   ↓
14. Backend: Update order status to "Processing"
   ↓
15. Frontend: Show success message
```

### Bank Transfer / Invoice Flow

```
1. Customer selects payment method
   ↓
2. Customer clicks "Place Order"
   ↓
3. Backend: Create order in database
   ↓
4. Backend: Create QuickBooks customer (if new)
   ↓
5. Backend: Create QuickBooks invoice
   ↓
6. Backend: Send invoice email via QuickBooks
   ↓
7. Backend: Set order status to "Pending"
   ↓
8. Customer receives invoice email
   ↓
9. Customer pays manually (check/wire/etc)
   ↓
10. Admin marks payment received in QuickBooks
   ↓
11. Order status updated to "Processing"
```

### Key Security Features

1. **PCI Compliance**: Stripe CardElement collects card data securely
2. **Card Verification**: Stripe validates card before QuickBooks processes payment
3. **Tokenization**: Card details never touch your server
4. **Billing Address Verification (AVS)**: Reduces fraud
5. **Stripe Radar**: Automatic fraud detection
6. **QuickBooks Security**: Enterprise-grade payment processing

---

## Production Deployment

### 1. Get Live API Keys

1. Complete Stripe account activation (business verification)
2. Get live keys from [https://dashboard.stripe.com/apikeys](https://dashboard.stripe.com/apikeys)
3. Live keys start with `pk_live_...` and `sk_live_...`

### 2. Update Environment Variables

Replace test keys with live keys in production environment:

```bash
# Production .env.local
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...

# Production backend/.env
STRIPE_SECRET_KEY=sk_live_...
```

### 3. Set Up Webhooks (Recommended)

For production, configure webhooks to handle payment events:

1. Go to **Developers** → **Webhooks** in Stripe Dashboard
2. Add endpoint: `https://yourdomain.com/api/webhooks/stripe/`
3. Select events:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
   - `charge.refunded`
4. Copy webhook signing secret (`whsec_...`) to `STRIPE_WEBHOOK_SECRET`

---

## Troubleshooting

### "Stripe is not defined" Error
- **Cause**: Stripe publishable key not set or invalid
- **Solution**: Check `.env.local` has correct `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`

### "Payment gateway error"
- **Cause**: Backend can't connect to Stripe API
- **Solution**: 
  - Verify `STRIPE_SECRET_KEY` in `backend/.env`
  - Check `pip list | grep stripe` shows stripe package installed
  - Ensure backend server is running

### Card Input Not Showing
- **Cause**: Stripe Elements not loading
- **Solution**: 
  - Check browser console for errors
  - Verify frontend packages installed: `npm list @stripe/stripe-js`
  - Clear browser cache and restart dev server

### "Invalid API Key"
- **Cause**: Wrong key or key for different mode (test vs live)
- **Solution**: 
  - Ensure frontend and backend use matching mode (both test or both live)
  - Verify keys copied correctly (no spaces or extra characters)

---

## Next Steps

After Stripe integration is working:

1. **Implement UPS Shipping Calculation** (Backend)
   - Calculate shipping: `item_count × $20`
   - Update order total before payment

2. **Integrate Tax API** (TaxJar or Avalara)
   - Automatic US state/county tax calculation
   - Update order total with tax

3. **Complete Payment Flow** (Frontend)
   - Call `stripe.confirmCardPayment()` with client_secret
   - Handle payment success/failure
   - Redirect to order confirmation page

4. **Add Invoice Payment** (Backend)
   - Send invoice email to customer
   - Manual payment confirmation workflow

---

## Support & Resources

- **Stripe Documentation**: [https://stripe.com/docs](https://stripe.com/docs)
- **Stripe Testing**: [https://stripe.com/docs/testing](https://stripe.com/docs/testing)
- **Stripe Support**: [https://support.stripe.com](https://support.stripe.com)
- **Stripe Elements**: [https://stripe.com/docs/stripe-js](https://stripe.com/docs/stripe-js)

---

## Summary

✅ **Completed**:
- Stripe Elements integration (card verification)
- Billing address collection with checkbox sync
- QuickBooks service module for payment processing
- QuickBooks invoice generation and email automation
- Three payment methods: Card, Bank Transfer, Invoice
- Two-tier architecture: Stripe verification → QuickBooks processing
- Secure PCI-compliant card handling

⏳ **Configuration Required**:
- QuickBooks Online developer app setup
- QuickBooks OAuth credentials (Client ID, Secret, Company ID)
- QuickBooks OAuth connection flow
- Production Stripe keys (for live environment)

⏳ **Remaining Features**:
- UPS shipping calculation ($20-25 per product)
- Tax API integration (TaxJar/Avalara for US tax rates)
- QuickBooks webhook handling (payment confirmations)
- Frontend payment confirmation UI updates

---

## Architecture Benefits

### Why Stripe for Verification Only?

1. **PCI Compliance**: Stripe handles sensitive card data
2. **Real-time Validation**: Instant feedback on card validity
3. **Fraud Prevention**: Stripe Radar detects suspicious cards
4. **No Charge Until Verified**: SetupIntent validates without charging

### Why QuickBooks for Payment Processing?

1. **Centralized Accounting**: All financial data in one place
2. **Professional Invoices**: Branded, itemized invoices
3. **Automatic Reconciliation**: Payments match invoices automatically
4. **Tax Reporting**: Built-in tax calculation and reporting
5. **Multiple Payment Methods**: Cards, checks, bank transfers, etc.
6. **Customer Records**: Complete customer payment history

---

**Last Updated**: February 17, 2026
