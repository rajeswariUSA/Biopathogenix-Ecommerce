# QuickBooks Integration Setup Guide

Complete step-by-step guide to connect your QuickBooks Online account to BioPathogenix.

---

## Overview

This integration allows the system to:
- ✅ Create customers in QuickBooks automatically
- ✅ Generate professional invoices
- ✅ Process payments through QuickBooks
- ✅ Send invoice emails to customers
- ✅ Maintain synchronized payment records

---

## Step 1: Create QuickBooks Developer Account

### 1.1 Sign Up for Developer Account

1. Go to [https://developer.intuit.com](https://developer.intuit.com)
2. Click **"Sign In"** (top right)
3. Use your existing QuickBooks credentials or create new account
4. Complete the developer registration

### 1.2 Accept Developer Terms

- Read and accept the Terms of Service
- Complete any required verification steps

---

## Step 2: Create Your App

### 2.1 Create New App

1. After logging in, click **"My Apps"** in the top menu
2. Click **"Create an app"** button
3. Select **"QuickBooks Online and Payments"**

### 2.2 Configure App Settings

**App Name**: `BioPathogenix Checkout`

**
**: `Payment processing and invoicing for BioPathogenix e-commerce platform`

**App Category**: E-commerce

**Select Scopes**:
- ✅ **Accounting** (required for invoices and customers)
- ✅ **Payment** (required for processing payments)

Click **"Create app"**

---

## Step 3: Configure App Settings

### 3.1 Navigate to Keys & Credentials

1. Open your app dashboard
2. Click **"Keys & credentials"** tab
3. You'll see two sections: **Development** and **Production**

### 3.2 Development Keys (for Testing)

Under **Development Keys**, you'll find:

- **Client ID**: `ABxxxxxxxxxxxxxxxxxxxxxx` (example)
- **Client Secret**: `xxxxxxxxxxxxxxxxxxxxxxxx` (click "Show" to reveal)

**⚠️ Copy these values immediately - you'll need them next**

### 3.3 Set Redirect URI

Still on the **Keys & credentials** page:

1. Scroll to **"Redirect URIs"** section
2. Click **"Add URI"**
3. Enter: `http://localhost:8000/api/quickbooks/callback/`
4. Click **"Save"**

**For Production**, you'll add your live domain:
- `https://yourdomain.com/api/quickbooks/callback/`

---

## Step 4: Configure Backend Environment

### 4.1 Update `.env` File

Open `backend/.env` and update the QuickBooks section:

```bash
# QuickBooks Payment & Invoicing Configuration
QUICKBOOKS_CLIENT_ID=ABxxxxxxxxxxxxxxxxxxxxxx
QUICKBOOKS_CLIENT_SECRET=xxxxxxxxxxxxxxxxxxxxxxxx
QUICKBOOKS_ENVIRONMENT=sandbox
QUICKBOOKS_REDIRECT_URI=http://localhost:8000/api/quickbooks/callback/
QUICKBOOKS_COMPANY_ID=
```

**Replace** `ABxxxxxxxxxxxxxxxxxxxxxx` and `xxxxxxxxxxxxxxxxxxxxxxxx` with your actual credentials from Step 3.2.

**Note**: Leave `QUICKBOOKS_COMPANY_ID` empty for now - we'll get it after connecting.

### 4.2 Install Required Python Packages

```bash
cd backend
pip install intuit-oauth python-quickbooks
```

### 4.3 Restart Backend Server

Stop and restart your Django server to load new environment variables:

```bash
# Stop current server (Ctrl+C)
python manage.py runserver
```

---

## Step 5: Connect Your QuickBooks Account

### 5.1 Test API Endpoints

Open your browser or use a tool like Postman:

**Check Connection Status**:
```
GET http://localhost:8000/api/quickbooks/status/
```

Response:
```json
{
  "status": "success",
  "connected": false,
  "message": "QuickBooks is not connected"
}
```

### 5.2 Get Authorization URL

**Request Authorization URL**:
```
GET http://localhost:8000/api/quickbooks/auth/
Headers: Authorization: Bearer <your_jwt_token>
```

Response:
```json
{
  "status": "success",
  "auth_url": "https://appcenter.intuit.com/connect/oauth2?...",
  "message": "Click the URL to authorize QuickBooks access"
}
```

### 5.3 Authorize QuickBooks

1. **Copy the `auth_url`** from the response
2. **Paste it in your browser** and press Enter
3. **Sign in to QuickBooks** (if not already signed in)
4. **Select the company** you want to connect
5. **Click "Connect"** to authorize the app
6. You'll be redirected back to your application

### 5.4 Get Company ID (Realm ID)

After successful connection, the Realm ID (Company ID) is stored in your session. To make it permanent:

1. Check your Django logs - you'll see:
   ```
   QuickBooks connected successfully for Realm ID: 123456789012345
   ```

2. Copy that Realm ID and update `backend/.env`:
   ```bash
   QUICKBOOKS_COMPANY_ID=123456789012345
   ```

3. Restart the backend server

### 5.5 Verify Connection

Check status again:
```
GET http://localhost:8000/api/quickbooks/status/
```

Response should now show:
```json
{
  "status": "success",
  "connected": true,
  "realm_id": "123456789012345",
  "message": "QuickBooks is connected"
}
```

---

## Step 6: Test Payment Flow

### 6.1 Create Test Order

1. Go to your checkout page: [http://localhost:3000/checkout](http://localhost:3000/checkout)
2. Fill in shipping information
3. Select **"Card"** payment method
4. Enter test card: `4242 4242 4242 4242`
5. Fill in billing address
6. Click **"Place Order"**

### 6.2 Verify in QuickBooks

1. Log into [QuickBooks Online](https://qbo.intuit.com)
2. Go to **Sales** → **Customers**
3. You should see a new customer created
4. Go to **Sales** → **Invoices**
5. You should see a new invoice for the order

### 6.3 Check Invoice Email

- Customer should receive invoice email automatically
- Email includes order details, line items, and payment link

---

## Step 7: Production Setup

### 7.1 Get Production Keys

1. Go back to your app in [developer.intuit.com](https://developer.intuit.com)
2. Go to **Keys & credentials** tab
3. Scroll to **Production Keys** section
4. Copy **Production Client ID** and **Client Secret**

### 7.2 Add Production Redirect URI

1. In **Redirect URIs** section
2. Click **"Add URI"**
3. Enter your production domain: `https://yourdomain.com/api/quickbooks/callback/`
4. Click **"Save"**

### 7.3 Update Production Environment Variables

On your production server, update `.env`:

```bash
QUICKBOOKS_CLIENT_ID=<production_client_id>
QUICKBOOKS_CLIENT_SECRET=<production_client_secret>
QUICKBOOKS_ENVIRONMENT=production
QUICKBOOKS_REDIRECT_URI=https://yourdomain.com/api/quickbooks/callback/
QUICKBOOKS_COMPANY_ID=<your_company_id>
```

### 7.4 Connect Production QuickBooks

Repeat Step 5 on your production environment to connect your live QuickBooks company.

---

## API Endpoints Reference

### Check Connection Status
```http
GET /api/quickbooks/status/
Authorization: Bearer <jwt_token>
```

### Get Authorization URL
```http
GET /api/quickbooks/auth/
Authorization: Bearer <jwt_token>
```

### OAuth Callback (Automatic)
```http
GET /api/quickbooks/callback/?code=xxx&realmId=xxx&state=xxx
```

### Disconnect QuickBooks
```http
POST /api/quickbooks/disconnect/
Authorization: Bearer <jwt_token>
```

---

## Troubleshooting

### Error: "Client ID or Secret not configured"

**Solution**: Make sure `QUICKBOOKS_CLIENT_ID` and `QUICKBOOKS_CLIENT_SECRET` are set in `backend/.env` and restart the server.

### Error: "Redirect URI mismatch"

**Solution**: 
1. Check the redirect URI in QuickBooks Developer Portal matches exactly: `http://localhost:8000/api/quickbooks/callback/`
2. No trailing slashes or extra characters
3. Protocol must match (http vs https)

### Error: "State token mismatch"

**Solution**: This is a security check. Clear your browser cookies and try authorization again.

### Error: "Invalid credentials"

**Solution**: 
1. Verify you're using the correct environment (sandbox vs production)
2. Regenerate keys in QuickBooks Developer Portal
3. Update `.env` file with new keys

### Connection works but payments fail

**Solution**:
1. Check QuickBooks account has payment processing enabled
2. Verify company ID (Realm ID) is correct in `.env`
3. Check Django logs for specific error messages

### Invoice not appearing in QuickBooks

**Solution**:
1. Verify connection status endpoint shows `connected: true`
2. Check Django logs for QuickBooks API errors
3. Ensure QuickBooks account has Accounting scope enabled
4. Verify line items are configured correctly

---

## Security Best Practices

### Token Storage (Important!)

The current implementation stores tokens in session (memory). **For production**, you should:

1. **Store tokens in database** encrypted
2. **Implement token refresh** before expiry
3. **Use environment-specific keys** (never commit to Git)
4. **Rotate client secrets** periodically

### Recommended Implementation

Create a model to store QuickBooks credentials:

```python
# backend/orders/models.py
class QuickBooksConnection(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    access_token = models.TextField(encrypted=True)
    refresh_token = models.TextField(encrypted=True)
    realm_id = models.CharField(max_length=255)
    token_expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
```

---

## Testing Checklist

Before going live, test:

- ✅ Customer creation in QuickBooks
- ✅ Invoice generation with correct line items
- ✅ Invoice email delivery
- ✅ Payment processing for card payments
- ✅ Invoice-only generation for bank transfer
- ✅ Order status updates
- ✅ Multiple payment methods (card, bank, invoice)
- ✅ Token refresh before expiry
- ✅ Error handling and user notifications

---

## Support & Resources

- **QuickBooks API Documentation**: [https://developer.intuit.com/app/developer/qbo/docs/get-started](https://developer.intuit.com/app/developer/qbo/docs/get-started)
- **OAuth 2.0 Guide**: [https://developer.intuit.com/app/developer/qbo/docs/develop/authentication-and-authorization/oauth-2.0](https://developer.intuit.com/app/developer/qbo/docs/develop/authentication-and-authorization/oauth-2.0)
- **QuickBooks API Explorer**: [https://developer.intuit.com/app/developer/qbo/docs/api/accounting/all-entities/customer](https://developer.intuit.com/app/developer/qbo/docs/api/accounting/all-entities/customer)
- **Python QuickBooks Library**: [https://github.com/sidecars/python-quickbooks](https://github.com/sidecars/python-quickbooks)

---

## Next Steps

After QuickBooks is connected:

1. **Test with real orders** in sandbox environment
2. **Implement token refresh** mechanism
3. **Add webhook handlers** for QuickBooks events
4. **Set up UPS shipping calculation** ($20-25 per product)
5. **Integrate tax API** (TaxJar/Avalara)
6. **Add admin dashboard** to view QuickBooks sync status

---

**Last Updated**: February 17, 2026
