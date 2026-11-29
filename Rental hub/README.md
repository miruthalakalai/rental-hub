# Rental Hub – Rent Anything, Anytime

**Rent Smart. Save More. Earn More.**

Rental Hub is a modern, responsive, multi-role smart rental marketplace web application built with modular HTML, CSS, and JavaScript. It works immediately by opening `index.html` in a browser or serving via any static HTTP server, with zero build steps required.

---

## Quick Start

1. Unzip `rental-hub.zip` (notice `index.html` is at the archive root).
2. Open `index.html` in any modern desktop or mobile browser, **or** run a local static server:
   ```bash
   npx serve .
   # or
   python -m http.server 8080
   ```
3. Use the **Reset Demo Data** button in the top banner anytime to restore the initial demo seed state.

---

## Demo Accounts (Local Demo Authentication)

> **Important:** Owner, Renter, and Admin accounts are strictly separated and enforce role-based route protection.

| Role | Email | Mobile | Password | Redirects To |
| :--- | :--- | :--- | :--- | :--- |
| **Owner** | `owner@rentalhub.demo` | `+91 98400 11223` | `Password123` | `owner-dashboard.html` |
| **Renter** | `renter@rentalhub.demo` | `+91 98840 77889` | `Password123` | `renter-dashboard.html` |
| **Admin** | `admin@rentalhub.demo` | `+91 90000 00001` | `AdminPassword123` | `admin-dashboard.html` |

---

## Key Features Implemented

- **Landing Page (`index.html`)**: Hero banner, floating multi-filter search bar (keyword, 13 categories, cascading Country → State → District → Area, start/end dates), Popular Categories, Featured Rentals, Recently Added Items, Top Rated Owners, 8-step Workflow (`List → Discover → Compare → Book → Pay → Use → Return → Review`), Benefits, Testimonials, Footer modals.
- **13 Rental Categories**: Houses & Apartments, Cars, Bikes & Scooters, Agricultural Equipment, Construction Equipment, Electronics, Laptops & Computers, Cameras, Furniture, Tools & Machinery, Event Equipment, Sports Equipment, Others — each with custom icon and lightweight vector artwork.
- **Separate Role Portals**:
  - `owner-auth.html` → `owner-dashboard.html` (14 sidebar sections, 7-step Add New Rental wizard, Booking Requests with double-booking guard, Active Rentals lifecycle controls, Interactive Rental Calendar with block/unblock dates, Earnings & Demo Payments ledger, Messages, Reviews, Notifications, Profile & Verification requests).
  - `renter-auth.html` → `renter-dashboard.html` (12 sidebar sections, Smart Rental Recommendations, Explore Rentals with full filters & Smart Price Comparison modal, My Bookings with lifecycle stepper & Demo Payment checkout & Verified Review submission, Wishlist, Messages, Notifications, Profile & Complaints).
  - `admin-auth.html` → `admin-dashboard.html` (14 sidebar sections, User/Owner/Renter suspend & activate, Listing approval & featuring, Category management, Reports & Complaints moderation, Owner Verification badge approval, live configurable Platform Fee % & Tax %).
- **Rental Details & Booking (`rental-details.html`)**: Image gallery, specs, availability calendar with alternative date suggestions, automatic price breakdown, double-booking prevention, Rental Protection policies, and verified reviews.
- **Multi-Language Support**: English, Tamil (`தமிழ்`), Hindi (`हिन्दी`), Telugu (`తెలుగు`), Kannada (`ಕನ್ನಡ`), Malayalam (`മലയാളം`).
- **Low-Bandwidth Optimization**: Client-side HTML5 Canvas photo compression for uploads and lightweight local SVG visuals (`assets/images/`).

---

## Project Structure

```text
├── index.html
├── owner-auth.html
├── renter-auth.html
├── admin-auth.html
├── owner-dashboard.html
├── renter-dashboard.html
├── admin-dashboard.html
├── rental-details.html
├── README.md
├── css/
│   ├── styles.css
│   └── dashboard.css
├── js/
│   ├── data.js
│   ├── store.js
│   ├── location.js
│   ├── i18n.js
│   ├── auth.js
│   ├── listings.js
│   ├── booking.js
│   ├── payments.js
│   ├── messaging.js
│   ├── notifications.js
│   ├── reviews.js
│   ├── analytics.js
│   ├── firebase-ready.js
│   ├── ui.js
│   ├── landing.js
│   ├── owner-dashboard.js
│   ├── renter-dashboard.js
│   ├── admin-dashboard.js
│   └── rental-details.js
└── assets/images/
    ├── logo.svg
    ├── placeholder.svg
    ├── hero-banner.svg
    └── cat-*.svg (13 category illustrations)
```

---

## Demo Notice & Firebase Readiness

- **Demo Mode Labels**: Payments, analytics charts, and ID/Business verification badges in this client-side prototype are clearly labeled as **DEMO** and persisted in browser `localStorage`/`sessionStorage`.
- **Firebase & Gateways**: `js/firebase-ready.js` provides clean integration stubs for Firebase Authentication, Firestore Database, Firebase Storage, Stripe/Razorpay payments, Email, and WhatsApp/SMS notifications.
