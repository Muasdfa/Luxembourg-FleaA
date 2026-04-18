# SELLO — Luxembourg Marketplace App

## Overview
SELLO is a full-featured mobile marketplace app exclusively for Luxembourg, built with Expo/React Native. Peer-to-peer, in-person marketplace with a shared PostgreSQL backend, cross-device auth, and Stripe-powered listing boosts.

## Architecture

### Stack
- **Framework**: Expo / React Native (managed workflow)
- **Router**: Expo Router (file-based)
- **State**: React Context + PostgreSQL via REST API
- **API Server**: Express.js (`artifacts/api-server/`) with Drizzle ORM
- **Database**: Replit PostgreSQL (shared, cross-device)
- **Payments**: Stripe (via Replit integration, Sandbox mode)
- **Styling**: React Native StyleSheet with dynamic theme colors
- **Icons**: @expo/vector-icons (Ionicons, Feather)
- **Fonts**: @expo-google-fonts/inter (400, 500, 600, 700)

### Artifacts
- **Mobile app** — `artifacts/sello/` — Expo/React Native
- **API server** — `artifacts/api-server/` — Express.js on port $PORT
- **DB schema** — `lib/db/` — Drizzle ORM, `pnpm run push` to migrate

### API Routes (`artifacts/api-server/src/routes/`)
- `auth.ts` — `/api/auth/register`, `/api/auth/login`, `/api/auth/profile`, `/api/auth/verification`
- `admin.ts` — `/api/admin/verifications` (GET + PATCH)
- `listings.ts` — `/api/listings` CRUD + `/api/listings/:id/boost`
- `stripe.ts` — `/api/stripe/config`, `/api/stripe/boost-checkout`, `/api/stripe/webhook`

### Database Tables (`lib/db/src/schema/`)
- `sello_users` — id, name, email, passwordHash, phone, city, avatar, verified, verificationStatus, verificationIdImage, verificationSelfieImage, createdAt
- `sello_listings` — id, sellerId, sellerName, sellerVerified, title, description, price, category, condition, images (jsonb), location, active, boosted, boostedUntil, likes, views, createdAt, updatedAt

### Stripe Client (`artifacts/api-server/src/stripeClient.ts`)
- Uses Replit connector (no hardcoded keys) — fetches fresh credentials each request
- `getUncachableStripeClient()` — server-side Stripe SDK
- `getStripePublishableKey()` — for client config endpoint
- `BOOST_PRICES` — basic €2.99/7d, standard €4.99/14d, premium €7.99/30d

## Brand Colors
- Primary: `#5BC984` (green, both light and dark)
- Background light: `#F7F8F7`
- Background dark: `#0E1512`
- Card light: `#FFFFFF` | Card dark: `#151E19`
- Boost/Purple: `#8B5CF6` (light) / `#A78BFA` (dark)

## App Structure

### Screens (`artifacts/sello/app/`)
- `welcome.tsx` — Onboarding welcome (3 slides, Create Account / Log In / Browse)
- `_layout.tsx` — Root layout with all providers (SavedProvider included)
- `(tabs)/` — Tab navigator
  - `index.tsx` — Home (featured + recent listings, category filter, like/view counts)
  - `search.tsx` — Search with filters
  - `sell.tsx` — Create listing (up to 20 images, 15 categories)
  - `chat.tsx` — Chat inbox
  - `more.tsx` — Profile, settings, invite, boost promo, Saved link
- `auth.tsx` — Login / Register (accepts ?mode=login or ?mode=register)
- `account-settings.tsx` — Name, email, phone, password, delete account, logout
- `notifications.tsx` — Push/email notification toggles
- `invite.tsx` — Invite friends + referral code
- `listing/[id].tsx` — Listing detail (images, seller info, save button, views/likes, Boost button for own listings)
- `listing/edit/[id].tsx` — Edit/delete listing
- `my-listings.tsx` — Seller’s own listings in a two-column Wallapop-style marketplace grid with themed search
- `saved.tsx` — Saved/liked listings
- `chat/[id].tsx` — Conversation + offer system
- `boost/[id].tsx` — Boost listing page (€2.99/7d, €4.99/14d, €7.99/30d) → Stripe Checkout
- `verification.tsx` — ID + selfie upload for verified badge
- `admin.tsx` — Admin panel for approving verifications (fullscreen image preview modal)
- `privacy.tsx` — Privacy Policy (GDPR/Luxembourg)
- `terms.tsx` — Terms of Service

### Contexts (`artifacts/sello/context/`)
- `ThemeContext.tsx` — light/dark/system theme
- `LanguageContext.tsx` — EN/FR/DE/Luxembourgish translations
- `AuthContext.tsx` — login/register/logout via API; user stored in AsyncStorage
- `ListingsContext.tsx` — CRUD via API; DB listings merged with local SEED_LISTINGS for demo content; seed IDs start with "seed_"
- `ChatContext.tsx` — conversations, messages, offers (accept/decline)
- `SavedContext.tsx` — saved/liked listing IDs (AsyncStorage)

### Shared Components
- `components/ListingCardGrid.tsx` — Wallapop-style listing card used by listing grids: square image, price row with heart, title, and shipping line; respects light/dark theme.

### API Client (`artifacts/sello/lib/api.ts`)
- All calls go through `https://${EXPO_PUBLIC_DOMAIN}/api`
- Auth: `apiRegister`, `apiLogin`, `apiUpdateProfile`, `apiSubmitVerification`, `apiGetVerifications`, `apiUpdateVerification`
- Listings: `apiGetListings`, `apiCreateListing`, `apiUpdateListing`, `apiDeleteListing`, `apiBoostListing`
- Stripe: `apiCreateBoostCheckout` → returns Stripe Checkout URL

## Key Features
- **Welcome page** — 3-slide onboarding with Create Account / Log In / Browse options
- **Cross-device auth** — PostgreSQL-backed user accounts accessible from any device
- **Shared listings DB** — All user listings persist cross-device via PostgreSQL
- **Live listings only** — All listings are real user-created entries stored in PostgreSQL
- **Boost Listing** — Stripe Checkout for €2.99/€4.99/€7.99 boosts; webhook marks listing as boosted in DB
- **Likes/Views** — Heart button on cards, view count incremented on detail open
- **Saved listings** — Save any listing from detail screen; view in More > Saved
- **Invite Friends** — Referral code system
- **Notifications** — Toggle Push and Email notifications per type
- **Account Settings** — Change name, email, phone, password; delete account
- **Verification** — Users upload ID + selfie → admin panel → verified badge
- **Admin** — Login as `admin@sello.lu` (any password) → admin panel with fullscreen image preview
- **Dark/Light/System theme** with full dark mode
- **4 languages**: English, French, German, Luxembourgish
- **15 categories**: Electronics, Clothing, Furniture, Vehicles, Sports, Books, Toys & Games, Garden, Jewelry, Art, Music, Baby & Kids, Health & Beauty, Pets, Other

## Dev Notes
- Admin mock: `admin@sello.lu` bypasses DB check (MOCK_ADMIN in AuthContext)
- AI support/pricing routes import OpenAI lazily so core marketplace APIs still start if the optional AI integration is not provisioned.
- Stripe: Sandbox mode; test card 4242 4242 4242 4242 works for boost checkout
- Webhook: `/api/stripe/webhook` — needs `STRIPE_WEBHOOK_SECRET` env var for production
- Raw body middleware registered at `/api/stripe/webhook` BEFORE `express.json()`

## Dependencies
- expo-image-picker — photo uploads
- @react-native-async-storage/async-storage — local persistence (auth token, saved items)
- expo-blur — iOS tab bar blur
- expo-haptics — tactile feedback
- react-native-gesture-handler — swipe gestures
- react-native-safe-area-context — safe area handling
- stripe — Stripe SDK (workspace root)
- stripe-replit-sync — Replit Stripe sync (workspace root)
- drizzle-orm + pg — PostgreSQL ORM
