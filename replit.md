# SELLO — Luxembourg Marketplace App

## Overview
SELLO is a full-featured mobile marketplace app exclusively for Luxembourg, built with Expo/React Native. Peer-to-peer, cash-only, in-person marketplace.

## Architecture

### Stack
- **Framework**: Expo / React Native (managed workflow)
- **Router**: Expo Router (file-based)
- **State**: React Context + AsyncStorage (no backend)
- **Styling**: React Native StyleSheet with dynamic theme colors
- **Icons**: @expo/vector-icons (Ionicons, Feather)
- **Fonts**: @expo-google-fonts/inter (400, 500, 600, 700)

### Artifact
- **Kind**: mobile
- **Dir**: `artifacts/sello/`
- **Workflow**: `artifacts/sello: expo`

## Brand Colors
- Primary: `#5BC984` (green, both light and dark)
- Background light: `#F7F8F7`
- Background dark: `#0E1512`
- Card light: `#FFFFFF` | Card dark: `#151E19`
- Boost/Purple: `#8B5CF6` (light) / `#A78BFA` (dark)

## App Structure

### Screens (`artifacts/sello/app/`)
- `welcome.tsx` — Onboarding welcome (3 slides, Create Account / Log In / Browse)
- `_layout.tsx` — Root layout with all providers
- `(tabs)/` — Tab navigator
  - `index.tsx` — Home (featured + recent listings, category filter)
  - `search.tsx` — Search with filters
  - `sell.tsx` — Create listing (up to 20 images, 15 categories)
  - `chat.tsx` — Chat inbox
  - `more.tsx` — Profile, settings, invite, boost promo
- `auth.tsx` — Login / Register (accepts ?mode=login or ?mode=register)
- `account-settings.tsx` — Name, email, phone, password, delete account, logout
- `notifications.tsx` — Push/email notification toggles
- `invite.tsx` — Invite friends + referral code for free boosts
- `listing/[id].tsx` — Listing detail (images, seller info, Boost button for own listings)
- `listing/edit/[id].tsx` — Edit/delete listing
- `chat/[id].tsx` — Conversation + offer system
- `boost/[id].tsx` — Boost listing page (3-day €2.99, 7-day €4.99, 14-day €7.99)
- `verification.tsx` — ID + selfie upload for verified badge
- `admin.tsx` — Admin panel for approving verifications
- `privacy.tsx` — Privacy Policy (GDPR/Luxembourg)
- `terms.tsx` — Terms of Service (cash-only disclaimer)

### Contexts (`artifacts/sello/context/`)
- `ThemeContext.tsx` — light/dark/system theme
- `LanguageContext.tsx` — EN/FR/DE/Luxembourgish translations
- `AuthContext.tsx` — login, register, logout, deleteAccount, updateProfile, notifications prefs
- `ListingsContext.tsx` — CRUD listings, seed data, AsyncStorage persistence
- `ChatContext.tsx` — conversations, messages, offers (accept/decline)

### Components (`artifacts/sello/components/`)
- `VerifiedBadge` — green checkmark badge for verified sellers
- `ListingCard` — horizontal card for featured listings
- `ListingCardGrid` — grid card for search/recent
- `CategoryChip` — scrollable category filter chips
- `InputField` — themed text input
- `Button` — primary/secondary/destructive buttons
- `ErrorBoundary` — app-level error catching

## Key Features
- **Welcome page** — 3-slide onboarding with Create Account / Log In / Browse options
- **Auth** — Dedicated login & signup screens with validation, error messages, forgot password link
- **Cash-only**: No payments, all in-person. Prominently shown throughout.
- **Luxembourg-exclusive**: 🇱🇺 flag, local city names
- **15 categories**: Electronics, Clothing, Furniture, Vehicles, Sports, Books, Toys & Games, Garden, Jewelry, Art, Music, Baby & Kids, Health & Beauty, Pets, Other
- **Boost Listing**: Pay €2.99 / €4.99 / €7.99 to push listing to top
- **Invite Friends**: Referral code system with free boost rewards
- **Notifications**: Toggle Push and Email notifications per type
- **Account Settings**: Change name, email, phone, password; delete account
- **Verification**: Users upload ID + selfie → admin approves → verified badge shown
- **Admin**: Login as `admin@sello.lu` (any password) to access admin panel
- **Dark/Light/System theme** with full dark mode support
- **4 languages**: English, French, German, Luxembourgish

## Dependencies
- expo-image-picker — photo uploads
- @react-native-async-storage/async-storage — local persistence
- expo-blur — iOS tab bar blur
- expo-haptics — tactile feedback
- react-native-gesture-handler — swipe gestures
- react-native-safe-area-context — safe area handling
