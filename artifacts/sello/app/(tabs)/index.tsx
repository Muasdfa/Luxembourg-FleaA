import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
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
import { useListings } from "@/context/ListingsContext";

const { width } = Dimensions.get("window");
// Banner and search bar both use 16px horizontal margin → same width
const SIDE = 16;
const BANNER_W = width - SIDE * 2;

const BANNERS = [
  {
    id: "boost",
    icon: "rocket-outline" as const,
    iconBg: "flash-outline" as const,
    title: "Boost Your Listing",
    subtitle: "Put your item in front of more buyers and sell faster.",
    cta: "Boost Now",
    route: "/my-listings",
    bg: "#4F1D96",
    light: "#7C3AED",
  },
  {
    id: "verify",
    icon: "shield-checkmark-outline" as const,
    iconBg: "checkmark-circle-outline" as const,
    title: "Get Verified",
    subtitle: "A verified badge builds trust and gets you more buyers.",
    cta: "Verify Account",
    route: "/verification",
    bg: "#064E3B",
    light: "#059669",
  },
  {
    id: "invite",
    icon: "people-outline" as const,
    iconBg: "gift-outline" as const,
    title: "Invite Friends",
    subtitle: "Know someone who wants to sell? Share your link.",
    cta: "Send Invite",
    route: "/invite",
    bg: "#78350F",
    light: "#D97706",
  },
  {
    id: "free",
    icon: "pricetag-outline" as const,
    iconBg: "cash-outline" as const,
    title: "Free to List",
    subtitle: "No fees, no commission. Every euro goes to you.",
    cta: "Start Selling",
    route: "/(tabs)/sell",
    bg: "#0C4A6E",
    light: "#0284C7",
  },
  {
    id: "safe",
    icon: "location-outline" as const,
    iconBg: "hand-left-outline" as const,
    title: "Local & Secure",
    subtitle: "Meet safely in Luxembourg. Pay cash, no surprises.",
    cta: "Learn More",
    route: "/my-listings",
    bg: "#134E4A",
    light: "#0D9488",
  },
];

const CARD_GAP = 10;
const CARD_W = (width - SIDE * 2 - CARD_GAP) / 2;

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

  const activeListings = listings.filter((l) => l.active);
  const displayListings = [
    ...activeListings.filter((l) => l.boosted),
    ...activeListings.filter((l) => !l.boosted).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
  ];

  const userCity = user?.city || "Luxembourg City";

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
                {user.avatar ? (
                  <Image source={{ uri: user.avatar }} style={{ width: 34, height: 34, borderRadius: 17 }} />
                ) : (
                  <Text style={[styles.avatarText, { color: colors.primaryForeground }]}>
                    {user.name.charAt(0).toUpperCase()}
                  </Text>
                )}
              </Pressable>
            ) : (
              <Pressable onPress={() => router.push("/auth?mode=login")}>
                <Text style={[styles.loginLink, { color: colors.primary }]}>{t.loginShort}</Text>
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
                {/* Large background icon — decorative, right side */}
                <View style={styles.bannerBgIcon}>
                  <Ionicons name={b.icon} size={130} color="rgba(255,255,255,0.10)" />
                </View>

                {/* Content */}
                <View style={styles.bannerContent}>
                  {/* Small icon badge */}
                  <View style={[styles.bannerBadge, { backgroundColor: b.light }]}>
                    <Ionicons name={b.iconBg} size={14} color="#fff" />
                  </View>
                  <Text style={styles.bannerTitle}>{b.title}</Text>
                  <Text style={styles.bannerSubtitle}>{b.subtitle}</Text>
                  <View style={styles.bannerCtaWrap}>
                    <Text style={styles.bannerCta}>{b.cta}</Text>
                    <Ionicons name="arrow-forward" size={12} color="#fff" />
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
            <View style={[styles.emptyIconWrap, { backgroundColor: colors.muted }]}>
              <Ionicons name="bag-handle-outline" size={36} color={colors.mutedForeground} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{t.noListings}</Text>
            <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
              {t.beFirstToSell}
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
    height: 156,
    borderRadius: 18,
    overflow: "hidden",
    position: "relative",
  },
  bannerBgIcon: {
    position: "absolute",
    right: -18,
    bottom: -18,
  },
  bannerContent: { flex: 1, padding: 20, justifyContent: "center", gap: 6 },
  bannerBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  bannerTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: "#fff", letterSpacing: -0.3 },
  bannerSubtitle: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.80)", lineHeight: 17 },
  bannerCtaWrap: {
    marginTop: 4,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  bannerCta: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#fff" },
  dots: { position: "absolute", bottom: 10, right: 14, flexDirection: "row", gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  dotActive: { width: 16 },

  // Grid — each row is constrained to BANNER_W, cards use flex:1
  gridContent: { paddingBottom: 110, paddingTop: 4 },
  row: {
    flexDirection: "row",
    gap: CARD_GAP,
    marginHorizontal: SIDE,
    marginBottom: 6,
  },
  cell: { width: CARD_W },

  // Empty
  emptyState: { alignItems: "center", paddingTop: 80, gap: 12 },
  emptyIconWrap: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
