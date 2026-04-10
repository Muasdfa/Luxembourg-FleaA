import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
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
import { useListings } from "@/context/ListingsContext";

const { width } = Dimensions.get("window");
const BANNER_W = width - 32;

const BANNERS = [
  {
    id: "boost",
    emoji: "⚡",
    title: "Boost Your Listing",
    subtitle: "Get 10× more views and sell in days, not weeks.",
    cta: "Boost Now →",
    route: "/my-listings",
    bg: "#6D28D9",
    accent: "#8B5CF6",
    deco1: "#5B21B6",
    deco2: "#7C3AED",
  },
  {
    id: "verify",
    emoji: "🛡️",
    title: "Get Verified",
    subtitle: "Stand out with a verified badge — buyers trust you more.",
    cta: "Verify Now →",
    route: "/verification",
    bg: "#047857",
    accent: "#059669",
    deco1: "#065F46",
    deco2: "#10B981",
  },
  {
    id: "invite",
    emoji: "🎁",
    title: "Invite & Earn",
    subtitle: "Share your invite link. Get a free boost per friend.",
    cta: "Invite Friends →",
    route: "/invite",
    bg: "#B45309",
    accent: "#D97706",
    deco1: "#92400E",
    deco2: "#F59E0B",
  },
  {
    id: "free",
    emoji: "🏷️",
    title: "100% Free to List",
    subtitle: "No fees, no commission. Keep every euro you earn.",
    cta: "Start Selling →",
    route: "/(tabs)/sell",
    bg: "#0369A1",
    accent: "#0284C7",
    deco1: "#075985",
    deco2: "#38BDF8",
  },
  {
    id: "safe",
    emoji: "🤝",
    title: "Safe Local Trading",
    subtitle: "Meet in person in Luxembourg. Cash on pickup only.",
    cta: "Learn More →",
    route: "/my-listings",
    bg: "#0F766E",
    accent: "#0D9488",
    deco1: "#134E4A",
    deco2: "#2DD4BF",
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
  const topInset = Platform.OS === "web" ? 0 : insets.top;

  // Banner auto-scroll
  const bannerRef = useRef<FlatList>(null);
  const [bannerIndex, setBannerIndex] = useState(0);
  const bannerIndexRef = useRef(0);

  useEffect(() => {
    const timer = setInterval(() => {
      const next = (bannerIndexRef.current + 1) % BANNERS.length;
      bannerIndexRef.current = next;
      setBannerIndex(next);
      bannerRef.current?.scrollToIndex({ index: next, animated: true });
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshListings();
    setRefreshing(false);
  };

  const [viewedCats, setViewedCats] = useState<string[]>([]);

  useEffect(() => {
    AsyncStorage.getItem("sello_viewed_cats").then((raw) => {
      if (raw) try { setViewedCats(JSON.parse(raw)); } catch {}
    });
  }, []);

  const activeListings = listings.filter((l) => l.active);
  const sorted = [
    ...activeListings.filter((l) => l.boosted),
    ...activeListings.filter((l) => !l.boosted).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
  ];

  const rows: (typeof sorted)[] = [];
  for (let i = 0; i < sorted.length; i += 2) {
    rows.push(sorted.slice(i, i + 2));
  }

  const userCity = user?.city || "Luxembourg City";

  // For You: listings from viewed categories the user hasn't listed themselves
  const forYouListings = viewedCats.length > 0
    ? sorted.filter((l) => viewedCats.includes(l.category) && l.sellerId !== user?.id).slice(0, 6)
    : [];

  // Near You: listings in same city
  const nearYouListings = sorted
    .filter((l) => l.location?.toLowerCase() === userCity.toLowerCase() && l.sellerId !== user?.id)
    .slice(0, 6);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* ── Header ── */}
      <View style={[styles.header, { paddingTop: topInset + 10, backgroundColor: colors.background }]}>
        <View style={styles.topBar}>
          {/* Location */}
          <Pressable style={styles.locationRow} onPress={() => {}}>
            <Ionicons name="location-sharp" size={14} color={colors.primary} />
            <View>
              <Text style={[styles.locationLabel, { color: colors.mutedForeground }]}>Your Location</Text>
              <Text style={[styles.locationCity, { color: colors.foreground }]} numberOfLines={1}>
                {userCity}
              </Text>
            </View>
            <Ionicons name="chevron-down" size={12} color={colors.mutedForeground} />
          </Pressable>

          {/* Right icons */}
          <View style={styles.topRight}>
            <Pressable
              style={[styles.iconBtn, { backgroundColor: colors.muted }]}
              onPress={() => router.push("/notifications")}
            >
              <Ionicons name="notifications-outline" size={18} color={colors.foreground} />
            </Pressable>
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
      </View>

      {/* ── Main scroll ── */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.gridContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {/* Auto-scrolling banners */}
        <View style={styles.bannerWrap}>
          <FlatList
            ref={bannerRef}
            data={BANNERS}
            keyExtractor={(b) => b.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEnabled
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / BANNER_W);
              bannerIndexRef.current = idx;
              setBannerIndex(idx);
            }}
            getItemLayout={(_, index) => ({ length: BANNER_W, offset: BANNER_W * index, index })}
            renderItem={({ item: b }) => (
              <Pressable
                style={[styles.bannerCard, { backgroundColor: b.bg, width: BANNER_W }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push(b.route as any);
                }}
              >
                {/* Decorative circles */}
                <View style={[styles.decoCircle1, { backgroundColor: b.deco1 }]} />
                <View style={[styles.decoCircle2, { backgroundColor: b.deco2 }]} />
                <View style={[styles.decoCircle3, { backgroundColor: b.accent }]} />

                {/* Content */}
                <View style={styles.bannerContent}>
                  <Text style={styles.bannerEmoji}>{b.emoji}</Text>
                  <Text style={styles.bannerTitle}>{b.title}</Text>
                  <Text style={styles.bannerSubtitle}>{b.subtitle}</Text>
                  <View style={styles.bannerCtaWrap}>
                    <Text style={styles.bannerCta}>{b.cta}</Text>
                  </View>
                </View>
              </Pressable>
            )}
          />
          {/* Dot indicators */}
          <View style={styles.dots}>
            {BANNERS.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  { backgroundColor: i === bannerIndex ? "#fff" : "rgba(255,255,255,0.4)" },
                  i === bannerIndex && styles.dotActive,
                ]}
              />
            ))}
          </View>
        </View>

        {/* For You section */}
        {forYouListings.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>✨ For You</Text>
              <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>Based on your interests</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
              {forYouListings.map((item) => (
                <View key={item.id} style={styles.hCard}>
                  <ListingCardGrid listing={item} />
                </View>
              ))}
            </ScrollView>
          </>
        )}

        {/* Near You section */}
        {nearYouListings.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>📍 Near You</Text>
              <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>{userCity}</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
              {nearYouListings.map((item) => (
                <View key={item.id} style={styles.hCard}>
                  <ListingCardGrid listing={item} />
                </View>
              ))}
            </ScrollView>
          </>
        )}

        {/* Listings grid */}
        {sorted.length === 0 ? (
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
              {row.length === 1 && <View style={{ width: (width - 40) / 2 }} />}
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
  header: { paddingBottom: 8 },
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
  locationLabel: { fontSize: 10, fontFamily: "Inter_400Regular" },
  locationCity: { fontSize: 13, fontFamily: "Inter_600SemiBold", maxWidth: 120 },
  topRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  loginLink: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  sectionHeader: { flexDirection: "row", alignItems: "baseline", gap: 8, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 6 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  sectionSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  hScroll: { paddingHorizontal: 16, gap: 10 },
  hCard: { width: 160 },

  // Search bar
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchPlaceholder: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1 },

  // Banners
  bannerWrap: {
    marginBottom: 16,
    borderRadius: 20,
    overflow: "hidden",
  },
  bannerCard: {
    height: 170,
    borderRadius: 20,
    overflow: "hidden",
    position: "relative",
  },
  decoCircle1: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    top: -60,
    right: -40,
    opacity: 0.6,
  },
  decoCircle2: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    bottom: -40,
    right: 60,
    opacity: 0.5,
  },
  decoCircle3: {
    position: "absolute",
    width: 80,
    height: 80,
    borderRadius: 40,
    bottom: 10,
    right: -20,
    opacity: 0.4,
  },
  bannerContent: {
    flex: 1,
    padding: 20,
    justifyContent: "center",
    gap: 4,
  },
  bannerEmoji: { fontSize: 32, marginBottom: 2 },
  bannerTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#fff" },
  bannerSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.85)", lineHeight: 18 },
  bannerCtaWrap: {
    marginTop: 10,
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.22)",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  bannerCta: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#fff" },
  dots: {
    position: "absolute",
    bottom: 10,
    right: 16,
    flexDirection: "row",
    gap: 5,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  dotActive: { width: 18 },

  // Grid
  gridContent: { paddingHorizontal: 16, paddingBottom: 110 },
  row: { flexDirection: "row", gap: 8, marginBottom: 8 },

  // Empty
  emptyState: { alignItems: "center", paddingTop: 80, gap: 10 },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
