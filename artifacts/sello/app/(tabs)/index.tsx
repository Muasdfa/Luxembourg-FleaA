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
// Banner and search bar both use 16px horizontal margin → same width
const SIDE = 16;
const BANNER_W = width - SIDE * 2;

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

const CARD_GAP = 8;
const CARD_W = (BANNER_W - CARD_GAP) / 2;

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

  const userCity = user?.city || "Luxembourg City";

  // Show personalized listings if the user has browsed categories,
  // otherwise show everything (boosted first, then newest).
  const displayListings = viewedCats.length > 0
    ? sorted.filter((l) => viewedCats.includes(l.category) && l.sellerId !== user?.id)
    : sorted;

  const rows: (typeof displayListings)[] = [];
  for (let i = 0; i < displayListings.length; i += 2) {
    rows.push(displayListings.slice(i, i + 2));
  }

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

        {/* Search bar — 16px margins each side */}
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
        {/* Banner — same 16px margins as search bar */}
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
                <View style={[styles.decoCircle1, { backgroundColor: b.deco1 }]} />
                <View style={[styles.decoCircle2, { backgroundColor: b.deco2 }]} />
                <View style={[styles.decoCircle3, { backgroundColor: b.accent }]} />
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

        {/* Personalised grid */}
        {displayListings.length === 0 ? (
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
                <View key={item.id} style={styles.cell}>
                  <ListingCardGrid listing={item} />
                </View>
              ))}
              {row.length === 1 && <View style={styles.cell} />}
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
    paddingHorizontal: SIDE,
    paddingBottom: 10,
  },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 4, flex: 1 },
  locationLabel: { fontSize: 10, fontFamily: "Inter_400Regular" },
  locationCity: { fontSize: 13, fontFamily: "Inter_600SemiBold", maxWidth: 120 },
  topRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  avatarBtn: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  loginLink: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  // Search bar
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: SIDE,
    marginBottom: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchPlaceholder: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1 },

  // Banner — marginHorizontal matches search bar exactly
  bannerWrap: {
    marginHorizontal: SIDE,
    marginBottom: 14,
    borderRadius: 20,
    overflow: "hidden",
  },
  bannerCard: {
    height: 160,
    borderRadius: 20,
    overflow: "hidden",
    position: "relative",
  },
  decoCircle1: { position: "absolute", width: 180, height: 180, borderRadius: 90, top: -60, right: -40, opacity: 0.6 },
  decoCircle2: { position: "absolute", width: 120, height: 120, borderRadius: 60, bottom: -40, right: 60, opacity: 0.5 },
  decoCircle3: { position: "absolute", width: 80, height: 80, borderRadius: 40, bottom: 10, right: -20, opacity: 0.4 },
  bannerContent: { flex: 1, padding: 18, justifyContent: "center", gap: 3 },
  bannerEmoji: { fontSize: 28, marginBottom: 2 },
  bannerTitle: { fontSize: 19, fontFamily: "Inter_700Bold", color: "#fff" },
  bannerSubtitle: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.85)", lineHeight: 17 },
  bannerCtaWrap: {
    marginTop: 8,
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.22)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  bannerCta: { fontSize: 12, fontFamily: "Inter_700Bold", color: "#fff" },
  dots: { position: "absolute", bottom: 10, right: 14, flexDirection: "row", gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  dotActive: { width: 16 },

  // Grid — each row is constrained to BANNER_W, cards use flex:1
  gridContent: { paddingBottom: 110 },
  row: {
    flexDirection: "row",
    gap: CARD_GAP,
    marginBottom: CARD_GAP,
    marginHorizontal: SIDE,
  },
  cell: { flex: 1, maxWidth: CARD_W },

  // Empty
  emptyState: { alignItems: "center", paddingTop: 80, gap: 10 },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
