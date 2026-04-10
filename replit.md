# SELLO — Luxembourg Marketplace App

## Overview
SELLO is a full-featured mobile marketplace app exclusively for Luxembourg, built with Expo/React Native. It's a peer-to-peer, cash-only, in-person marketplace.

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

## App Structure

### Screens (`artifacts/sello/app/`)
- `_layout.tsx` — Root layout with all providers
- `(tabs)/` — Tab navigator
  - `index.tsx` — Home (featured + recent listings, category filter)
  - `search.tsx` — Search with filters
  - `sell.tsx` — Create listing (up to 20 images, 15 categories)
  - `chat.tsx` — Chat inbox
  - `more.tsx` — Profile, settings, language, theme, legal
- `auth.tsx` — Login / Register modal
- `listing/[id].tsx` — Listing detail (images, seller info, offer button)
- `listing/edit/[id].tsx` — Edit/delete listing
- `chat/[id].tsx` — Conversation + offer system
- `verification.tsx` — ID + selfie upload for verified badge
- `admin.tsx` — Admin panel for approving verifications
- `privacy.tsx` — Privacy Policy (GDPR/Luxembourg)
- `terms.tsx` — Terms of Service (cash-only disclaimer)

### Contexts (`artifacts/sello/context/`)
- `ThemeContext.tsx` — light/dark/system theme
- `LanguageContext.tsx` — EN/FR/DE/Luxembourgish translations
- `AuthContext.tsx` — login, register, logout, profile, verification status
- `ListingsContext.tsx` — CRUD listings, seed data, AsyncStorage persistence
- `ChatContext.tsx` — conversations, messages, offers (accept/decline)

### Components (`artifacts/sello/components/`)
- `VerifiedBadge` — teal checkmark badge for verified sellers
- `ListingCard` — horizontal card for featured listings
- `ListingCardGrid` — grid card for search/recent
- `CategoryChip` — scrollable category filter chips
- `InputField` — themed text input
- `Button` — primary/secondary/destructive buttons
- `ErrorBoundary` — app-level error catching

### Colors (`artifacts/sello/constants/colors.ts`)
- Primary: coral-orange (#E8521A light / #FF6B35 dark)
- Full dark mode support
- Brand radius: 12

## Key Features
- **Cash-only**: No payments, all in-person with cash. Prominently shown.
- **Luxembourg-exclusive**: Flag badge, local city names (Luxembourg City, Esch-sur-Alzette, Differdange, Diekirch, etc.)
- **15 categories**: Electronics, Clothing, Furniture, Vehicles, Sports, Books, Toys & Games, Garden, Jewelry, Art, Music, Baby & Kids, Tools, Pets, Other
- **Verification**: Users upload ID + selfie → admin approves → verified badge shown
- **Admin**: Login as `admin@sello.lu` (any password) to access admin panel

## Dependencies
- expo-image-picker — photo uploads for listings/verification
- @react-native-async-storage/async-storage — local data persistence
- expo-blur — iOS tab bar blur effect
- expo-haptics — tactile feedback
- react-native-gesture-handler — swipe gestures
- react-native-safe-area-context — safe area handling
