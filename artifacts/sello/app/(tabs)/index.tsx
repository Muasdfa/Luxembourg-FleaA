import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ListingCard } from "@/components/ListingCard";
import { CategoryChip } from "@/components/CategoryChip";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import { Category, useListings } from "@/context/ListingsContext";

const CATEGORY_ICONS: Record<string, string> = {
  electronics: "phone-portrait-outline",
  clothing: "shirt-outline",
  furniture: "bed-outline",
  vehicles: "car-outline",
  sports: "bicycle-outline",
  books: "book-outline",
  toys: "game-controller-outline",
  garden: "flower-outline",
  jewelry: "diamond-outline",
  art: "color-palette-outline",
  music: "musical-notes-outline",
  baby_kids: "baby-outline",
  health_beauty: "heart-outline",
  pets: "paw-outline",
  other: "ellipsis-horizontal-outline",
};

export default function HomeScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { listings, refreshListings } = useListings();
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCat, setSelectedCat] = useState<Category | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshListings();
    setRefreshing(false);
  };

  const activeListings = listings.filter((l) => l.active);
  const featured = activeListings.slice(0, 6);
  const filtered = selectedCat
    ? activeListings.filter((l) => l.category === selectedCat)
    : activeListings;

  const categories: Category[] = [
    "electronics","clothing","furniture","vehicles","sports",
    "books","toys","garden","jewelry","art","music",
    "baby_kids","health_beauty","pets","other",
  ];

  const getCatLabel = (cat: Category): string => {
    const map: Record<Category, string> = {
      electronics: t.catElectronics,
      clothing: t.catClothing,
      furniture: t.catFurniture,
      vehicles: t.catVehicles,
      sports: t.catSports,
      books: t.catBooks,
      toys: t.catToys,
      garden: t.catGarden,
      jewelry: t.catJewelry,
      art: t.catArt,
      music: t.catMusic,
      baby_kids: t.catBabyKids,
      health_beauty: t.catHealthBeauty,
      pets: t.catPets,
      other: t.catOther,
    };
    return map[cat];
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.card,
            borderBottomColor: colors.border,
            paddingTop: topInset + 8,
          },
        ]}
      >
        <View style={styles.headerTop}>
          <View>
            <Text style={[styles.appName, { color: colors.primary }]}>SELLO</Text>
            <Text style={[styles.location, { color: colors.mutedForeground }]}>
              <Ionicons name="location" size={12} color={colors.primary} /> Luxembourg
            </Text>
          </View>
          <View style={styles.headerActions}>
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
              <Pressable
                style={[styles.loginBtn, { borderColor: colors.primary, borderRadius: colors.radius }]}
                onPress={() => router.push("/auth")}
              >
                <Text style={[styles.loginText, { color: colors.primary }]}>{t.login}</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Search bar */}
        <Pressable
          style={[styles.searchBar, { backgroundColor: colors.muted, borderRadius: colors.radius }]}
          onPress={() => router.push("/(tabs)/search")}
        >
          <Ionicons name="search-outline" size={18} color={colors.mutedForeground} />
          <Text style={[styles.searchPlaceholder, { color: colors.mutedForeground }]}>
            {t.searchPlaceholder}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 100 : 100 }}
      >
        {/* Categories */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t.categories}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
            <CategoryChip label={t.allCategories} selected={!selectedCat} onPress={() => setSelectedCat(null)} />
            {categories.map((cat) => (
              <CategoryChip
                key={cat}
                label={getCatLabel(cat)}
                selected={selectedCat === cat}
                onPress={() => {
                  Haptics.selectionAsync();
                  setSelectedCat(selectedCat === cat ? null : cat);
                }}
              />
            ))}
          </ScrollView>
        </View>

        {/* Featured */}
        {!selectedCat && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t.featured}</Text>
              <Pressable onPress={() => router.push("/(tabs)/search")}>
                <Text style={[styles.viewAll, { color: colors.primary }]}>{t.viewAll}</Text>
              </Pressable>
            </View>
            <FlatList
              data={featured}
              keyExtractor={(i) => i.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingLeft: 16, paddingRight: 4 }}
              renderItem={({ item }) => <ListingCard listing={item} />}
              ListEmptyComponent={
                <Text style={[styles.empty, { color: colors.mutedForeground }]}>{t.noListings}</Text>
              }
              scrollEnabled={featured.length > 0}
            />
          </View>
        )}

        {/* All Listings / Filtered */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              {selectedCat ? getCatLabel(selectedCat) : t.recentListings}
            </Text>
            <Text style={[styles.count, { color: colors.mutedForeground }]}>
              {filtered.length}
            </Text>
          </View>

          <View style={styles.grid}>
            {filtered.length === 0 ? (
              <Text style={[styles.empty, { color: colors.mutedForeground }]}>{t.noListings}</Text>
            ) : (
              filtered.map((listing) => (
                <Pressable
                  key={listing.id}
                  style={({ pressed }) => [
                    styles.gridCard,
                    { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius, opacity: pressed ? 0.9 : 1 },
                  ]}
                  onPress={() => router.push(`/listing/${listing.id}` as any)}
                >
                  <View style={[styles.gridImageBox, { backgroundColor: colors.muted }]}>
                    <Ionicons name="image-outline" size={28} color={colors.mutedForeground} />
                  </View>
                  <View style={styles.gridContent}>
                    <Text style={[styles.gridTitle, { color: colors.foreground }]} numberOfLines={2}>
                      {listing.title}
                    </Text>
                    <Text style={[styles.gridPrice, { color: colors.primary }]}>€{listing.price}</Text>
                    <Text style={[styles.gridLoc, { color: colors.mutedForeground }]} numberOfLines={1}>
                      {listing.location}
                    </Text>
                  </View>
                </Pressable>
              ))
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

import { Platform } from "react-native";

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  appName: { fontSize: 24, fontFamily: "Inter_700Bold", letterSpacing: 1.5 },
  location: { fontSize: 12, fontFamily: "Inter_400Regular" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  loginBtn: { borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6 },
  loginText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 8,
  },
  searchPlaceholder: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1 },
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
  viewAll: { fontSize: 13, fontFamily: "Inter_500Medium" },
  count: { fontSize: 13, fontFamily: "Inter_400Regular" },
  catScroll: { paddingLeft: 16 },
  empty: { fontSize: 14, fontFamily: "Inter_400Regular", paddingHorizontal: 16 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 12,
    gap: 8,
  },
  gridCard: {
    width: "47%",
    borderWidth: 1,
    overflow: "hidden",
  },
  gridImageBox: {
    height: 120,
    alignItems: "center",
    justifyContent: "center",
  },
  gridContent: { padding: 10, gap: 3 },
  gridTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", lineHeight: 17 },
  gridPrice: { fontSize: 15, fontFamily: "Inter_700Bold" },
  gridLoc: { fontSize: 11, fontFamily: "Inter_400Regular" },
});
