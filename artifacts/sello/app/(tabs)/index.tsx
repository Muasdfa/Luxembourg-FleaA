import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Dimensions,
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
  // Boosted float to top, then newest
  const sorted = [
    ...activeListings.filter((l) => l.boosted),
    ...activeListings.filter((l) => !l.boosted).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
  ];
  const filtered = selectedCat ? sorted.filter((l) => l.category === selectedCat) : sorted;

  // Pair items into rows of 2 for ScrollView rendering
  const rows: (typeof filtered)[] = [];
  for (let i = 0; i < filtered.length; i += 2) {
    rows.push(filtered.slice(i, i + 2));
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* ── Header ── */}
      <View style={[styles.header, { paddingTop: topInset + 10, backgroundColor: colors.background }]}>
        <View style={styles.topBar}>
          <Text style={[styles.brand, { color: colors.foreground }]}>SELLO</Text>
          <View style={styles.topRight}>
            <Pressable
              style={[styles.iconBtn, { backgroundColor: colors.muted }]}
              onPress={() => router.push("/(tabs)/search")}
            >
              <Ionicons name="search-outline" size={18} color={colors.foreground} />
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

        {/* Category scroll — Vinted underline style */}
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

      {/* ── Grid ── */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.gridContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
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
              {/* Fill empty cell if odd number */}
              {row.length === 1 && <View style={{ width: (width - 3) / 2 }} />}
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
  header: {
    paddingBottom: 0,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  brand: {
    fontSize: 21,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1.5,
  },
  topRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  loginLink: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  // Categories — underline style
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

  // Grid
  gridContent: { paddingBottom: 110 },
  row: {
    flexDirection: "row",
    gap: 3,
    marginBottom: 3,
  },

  // Empty
  emptyState: {
    alignItems: "center",
    paddingTop: 100,
    gap: 10,
  },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
