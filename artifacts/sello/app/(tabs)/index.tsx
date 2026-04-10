import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Dimensions,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ListingCardGrid } from "@/components/ListingCardGrid";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import { Category, useListings } from "@/context/ListingsContext";

const { width } = Dimensions.get("window");

const CATS: { key: Category | null; label: string }[] = [
  { key: null, label: "All" },
  { key: "electronics", label: "Electronics" },
  { key: "clothing", label: "Clothing" },
  { key: "furniture", label: "Furniture" },
  { key: "vehicles", label: "Vehicles" },
  { key: "sports", label: "Sports" },
  { key: "books", label: "Books" },
  { key: "toys", label: "Toys" },
  { key: "garden", label: "Garden" },
  { key: "jewelry", label: "Jewelry" },
  { key: "art", label: "Art" },
  { key: "music", label: "Music" },
  { key: "baby_kids", label: "Baby & Kids" },
  { key: "health_beauty", label: "Beauty" },
  { key: "pets", label: "Pets" },
  { key: "other", label: "Other" },
];

const BANNERS = [
  {
    id: "boost",
    emoji: "⚡",
    title: "Boost Your Listing",
    subtitle: "Reach 10× more buyers for just €2.99",
    bg: "#7C3AED",
    cta: "Boost Now",
    route: "/my-listings",
  },
  {
    id: "verify",
    emoji: "🛡️",
    title: "Get Verified",
    subtitle: "Build trust with buyers and sell faster",
    bg: "#059669",
    cta: "Verify Now",
    route: "/verification",
  },
  {
    id: "invite",
    emoji: "🎁",
    title: "Invite Friends",
    subtitle: "Earn free boosts for every friend you refer",
    bg: "#D97706",
    cta: "Invite Now",
    route: "/invite",
  },
];

export default function HomeScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { listings, refreshListings } = useListings();
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCat, setSelectedCat] = useState<Category | null>(null);
  const topInset = Platform.OS === "web" ? 0 : insets.top;

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshListings();
    setRefreshing(false);
  };

  const activeListings = listings.filter((l) => l.active);
  const sorted = [
    ...activeListings.filter((l) => l.boosted),
    ...activeListings.filter((l) => !l.boosted).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
  ];
  const filtered = selectedCat ? sorted.filter((l) => l.category === selectedCat) : sorted;

  const rows: (typeof filtered)[] = [];
  for (let i = 0; i < filtered.length; i += 2) {
    rows.push(filtered.slice(i, i + 2));
  }

  const userCity = user?.city || "Luxembourg City";

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* ── Header ── */}
      <View style={[styles.header, { paddingTop: topInset + 10, backgroundColor: colors.background }]}>

        {/* Top bar: location left, logo center, avatar right */}
        <View style={styles.topBar}>
          <Pressable style={styles.locationRow} onPress={() => {}}>
            <Ionicons name="location-sharp" size={14} color={colors.primary} />
            <View>
              <Text style={[styles.locationLabel, { color: colors.mutedForeground }]}>Your Location</Text>
              <Text style={[styles.locationCity, { color: colors.foreground }]} numberOfLines={1}>
                {userCity}
              </Text>
            </View>
          </Pressable>

          <Image source={require("@/assets/images/logo.png")} style={styles.logoImg} resizeMode="contain" />

          {user ? (
            <Pressable
              style={[styles.avatarBtn, { backgroundColor: colors.primary }]}
              onPress={() => router.push("/(tabs)/more")}
            >
              <Text style={[styles.avatarText, { color: colors.primaryForeground }]}>
                {user.name.charAt(0).toUpperCase()}
              </Text>
            </Pressable>
          ) : (
            <Pressable onPress={() => router.push("/auth?mode=login")}>
              <Text style={[styles.loginLink, { color: colors.primary }]}>Log in</Text>
            </Pressable>
          )}
        </View>

        {/* Search bar */}
        <Pressable
          style={[styles.searchBar, { backgroundColor: colors.muted, borderColor: colors.border }]}
          onPress={() => router.push("/(tabs)/search")}
        >
          <Ionicons name="search-outline" size={16} color={colors.mutedForeground} />
          <Text style={[styles.searchPlaceholder, { color: colors.mutedForeground }]}>
            Search in Luxembourg…
          </Text>
        </Pressable>

        {/* Category scroll */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catRow}
          style={styles.catScroll}
        >
          {CATS.map((c) => {
            const active = selectedCat === c.key;
            return (
              <Pressable
                key={String(c.key)}
                style={styles.catBtn}
                onPress={() => {
                  Haptics.selectionAsync();
                  setSelectedCat(c.key);
                }}
              >
                <Text style={[styles.catText, { color: active ? colors.primary : colors.mutedForeground }]}>
                  {c.label}
                </Text>
                {active && <View style={[styles.catUnderline, { backgroundColor: colors.primary }]} />}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* ── Main scroll ── */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.gridContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {/* Promo banners */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.bannerRow}
          style={styles.bannerScroll}
          decelerationRate="fast"
          snapToInterval={width - 48}
          snapToAlignment="start"
        >
          {BANNERS.map((b) => (
            <Pressable
              key={b.id}
              style={[styles.bannerCard, { backgroundColor: b.bg }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push(b.route as any);
              }}
            >
              <Text style={styles.bannerEmoji}>{b.emoji}</Text>
              <View style={styles.bannerText}>
                <Text style={styles.bannerTitle}>{b.title}</Text>
                <Text style={styles.bannerSubtitle}>{b.subtitle}</Text>
              </View>
              <View style={styles.bannerCta}>
                <Text style={styles.bannerCtaText}>{b.cta}</Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>

        {/* Listings grid */}
        {filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={{ fontSize: 40 }}>🛍️</Text>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No listings yet</Text>
            <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
              Be the first to sell something!
            </Text>
          </View>
        ) : (
          rows.map((row, ri) => (
            <View key={ri} style={styles.row}>
              {row.map((item) => (
                <ListingCardGrid key={item.id} listing={item} />
              ))}
              {row.length === 1 && <View style={{ width: (width - 32) / 2 }} />}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  // Header
  header: { paddingBottom: 0 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flex: 1,
  },
  locationLabel: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
  },
  locationCity: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    maxWidth: 110,
  },
  logoImg: { width: 72, height: 28 },
  avatarBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  loginLink: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  // Search bar
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchPlaceholder: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },

  // Categories
  catScroll: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#E5E7EB" },
  catRow: { paddingHorizontal: 12, gap: 0 },
  catBtn: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    alignItems: "center",
    position: "relative",
  },
  catText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  catUnderline: {
    position: "absolute",
    bottom: 0,
    left: 10,
    right: 10,
    height: 2,
    borderRadius: 1,
  },

  // Promo banners
  bannerScroll: { marginBottom: 12 },
  bannerRow: { paddingHorizontal: 16, gap: 10, paddingVertical: 12 },
  bannerCard: {
    width: width - 48,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  bannerEmoji: { fontSize: 28 },
  bannerText: { flex: 1, gap: 2 },
  bannerTitle: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#fff" },
  bannerSubtitle: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.85)" },
  bannerCta: {
    backgroundColor: "rgba(255,255,255,0.25)",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  bannerCtaText: { fontSize: 12, fontFamily: "Inter_700Bold", color: "#fff" },

  // Grid
  gridContent: { paddingHorizontal: 12, paddingBottom: 110, gap: 0 },
  row: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },

  // Empty
  emptyState: { alignItems: "center", paddingTop: 80, gap: 10 },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
