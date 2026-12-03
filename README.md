# EASYBUY WiFi

A mobile-first captive-portal customer page for selecting Wi-Fi access packages and starting an M-Pesa payment.

## Current status

- Responsive customer-facing portal UI
- Daily, weekly, and monthly package selection
- Kenyan phone-number validation
- Payment form placeholder

**Important:** This first version does not initiate payments or grant internet access. Do not advertise it as a live payment service yet.

## Next integration steps

1. Add a secure backend API for Safaricom Daraja STK Push.
2. Store Daraja credentials as server-side environment variables, never in browser JavaScript.
3. Verify payment callbacks on the backend before marking an order as paid.
4. Integrate the TP-Link Omada Controller API to authorize the customer's device only after confirmed payment.
5. Add transaction status, timeout handling, duplicate-callback protection, and customer support details.

## Local preview

Open `index.html` in a browser, or serve this folder with any static web server.

## Suggested deployment

Deploy the static frontend as a Render Static Site. Deploy the payment and Omada integration separately as a secure backend web service.
