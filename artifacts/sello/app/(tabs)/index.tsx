import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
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
import { ListingCard } from "@/components/ListingCard";
import { ListingCardGrid } from "@/components/ListingCardGrid";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import { Category, useListings } from "@/context/ListingsContext";

const CATEGORIES: { key: Category | null; label: string; icon: string }[] = [
  { key: null, label: "All", icon: "apps-outline" },
  { key: "electronics", label: "Electronics", icon: "phone-portrait-outline" },
  { key: "clothing", label: "Clothing", icon: "shirt-outline" },
  { key: "furniture", label: "Furniture", icon: "bed-outline" },
  { key: "vehicles", label: "Vehicles", icon: "car-outline" },
  { key: "sports", label: "Sports", icon: "bicycle-outline" },
  { key: "books", label: "Books", icon: "book-outline" },
  { key: "toys", label: "Toys", icon: "game-controller-outline" },
  { key: "garden", label: "Garden", icon: "leaf-outline" },
  { key: "jewelry", label: "Jewelry", icon: "diamond-outline" },
  { key: "art", label: "Art", icon: "color-palette-outline" },
  { key: "music", label: "Music", icon: "musical-notes-outline" },
  { key: "baby_kids", label: "Baby & Kids", icon: "happy-outline" },
  { key: "health_beauty", label: "Beauty", icon: "heart-outline" },
  { key: "pets", label: "Pets", icon: "paw-outline" },
  { key: "other", label: "Other", icon: "ellipsis-horizontal-outline" },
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
  const boostedListings = activeListings.filter((l) => l.boosted);
  const featured = boostedListings.length > 0 ? boostedListings : activeListings.slice(0, 6);
  const filtered = selectedCat
    ? activeListings.filter((l) => l.category === selectedCat)
    : activeListings;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.card,
            borderBottomColor: colors.border,
            paddingTop: topInset + 12,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <Text style={[styles.appName, { color: colors.text }]}>SELLO</Text>
          <View style={styles.headerRight}>
            {user ? (
              <Pressable
                style={[styles.avatar, { backgroundColor: colors.primary }]}
                onPress={() => router.push("/(tabs)/more")}
              >
                <Text style={[styles.avatarText, { color: colors.primaryForeground }]}>
                  {user.name.charAt(0).toUpperCase()}
                </Text>
              </Pressable>
            ) : (
              <Pressable
                style={[styles.loginBtn, { borderColor: colors.border }]}
                onPress={() => router.push("/auth?mode=login")}
              >
                <Text style={[styles.loginText, { color: colors.text }]}>Log in</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Search bar */}
        <Pressable
          style={[styles.searchBar, { backgroundColor: colors.muted }]}
          onPress={() => router.push("/(tabs)/search")}
        >
          <Ionicons name="search-outline" size={17} color={colors.mutedForeground} />
          <Text style={[styles.searchText, { color: colors.mutedForeground }]}>
            Search in Luxembourg…
          </Text>
        </Pressable>

        {/* Categories row */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catsRow}
        >
          {CATEGORIES.map((c) => {
            const active = selectedCat === c.key;
            return (
              <Pressable
                key={String(c.key)}
                style={[
                  styles.catChip,
                  {
                    backgroundColor: active ? colors.text : colors.muted,
                  },
                ]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setSelectedCat(c.key);
                }}
              >
                <Ionicons
                  name={c.icon as any}
                  size={13}
                  color={active ? colors.background : colors.mutedForeground}
                />
                <Text
                  style={[
                    styles.catLabel,
                    { color: active ? colors.background : colors.text },
                  ]}
                >
                  {c.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
      >
        {/* Featured / Boosted */}
        {!selectedCat && featured.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Featured</Text>
              <Pressable onPress={() => router.push("/(tabs)/search")}>
                <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
              </Pressable>
            </View>
            <FlatList
              data={featured}
              keyExtractor={(i) => i.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
              renderItem={({ item }) => <ListingCard listing={item} />}
              scrollEnabled
            />
          </View>
        )}

        {/* All / Filtered */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {selectedCat
                ? CATEGORIES.find((c) => c.key === selectedCat)?.label ?? "Listings"
                : "Recent listings"}
            </Text>
            <Text style={[styles.count, { color: colors.mutedForeground }]}>
              {filtered.length}
            </Text>
          </View>

          {filtered.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="search-outline" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No listings yet</Text>
            </View>
          ) : (
            <View style={styles.grid}>
              {filtered.map((item) => (
                <View key={item.id} style={styles.gridItem}>
                  <ListingCardGrid listing={item} />
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  appName: { fontSize: 22, fontFamily: "Inter_700Bold", letterSpacing: 1.2 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 15, fontFamily: "Inter_700Bold" },
  loginBtn: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  loginText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  searchText: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1 },
  catsRow: { paddingRight: 16, gap: 7 },
  catChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  catLabel: { fontSize: 12, fontFamily: "Inter_500Medium" },
  scroll: { flex: 1 },
  section: { marginTop: 20 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  seeAll: { fontSize: 13, fontFamily: "Inter_500Medium" },
  count: { fontSize: 13, fontFamily: "Inter_400Regular" },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 12,
  },
  gridItem: { width: "50%", padding: 3 },
  emptyBox: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 50,
    gap: 10,
  },
  emptyText: { fontSize: 15, fontFamily: "Inter_400Regular" },
});
