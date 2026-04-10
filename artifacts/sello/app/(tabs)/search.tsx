import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ListingCardGrid } from "@/components/ListingCardGrid";
import { CategoryChip } from "@/components/CategoryChip";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import { Category, useListings } from "@/context/ListingsContext";

const CATEGORIES: Category[] = [
  "electronics","clothing","furniture","vehicles","sports",
  "books","toys","garden","jewelry","art","music",
  "baby_kids","health_beauty","pets","other",
];

type SortOption = "newest" | "price_asc" | "price_desc";

export default function SearchScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { searchListings } = useListings();
  const insets = useSafeAreaInsets();

  const [query, setQuery] = useState("");
  const [selectedCat, setSelectedCat] = useState<Category | undefined>(undefined);
  const [sort, setSort] = useState<SortOption>("newest");
  const [showFilters, setShowFilters] = useState(false);

  const topInset = Platform.OS === "web" ? 67 : insets.top;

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

  let results = searchListings(query, selectedCat);
  if (sort === "price_asc") results = [...results].sort((a, b) => a.price - b.price);
  else if (sort === "price_desc") results = [...results].sort((a, b) => b.price - a.price);
  else results = [...results].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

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
        <View style={[styles.searchRow, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
          <Ionicons name="search-outline" size={18} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder={t.searchPlaceholder}
            placeholderTextColor={colors.mutedForeground}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            returnKeyType="search"
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")}>
              <Ionicons name="close-circle" size={18} color={colors.mutedForeground} />
            </Pressable>
          )}
        </View>

        <Pressable
          style={[styles.filterBtn, { backgroundColor: showFilters ? colors.primary : colors.secondary, borderRadius: colors.radius }]}
          onPress={() => {
            Haptics.selectionAsync();
            setShowFilters(!showFilters);
          }}
        >
          <Ionicons
            name="options-outline"
            size={18}
            color={showFilters ? colors.primaryForeground : colors.foreground}
          />
        </Pressable>
      </View>

      {/* Filters Panel */}
      {showFilters && (
        <View style={[styles.filters, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <Text style={[styles.filterLabel, { color: colors.mutedForeground }]}>{t.sortBy}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            {(["newest","price_asc","price_desc"] as SortOption[]).map((s) => (
              <Pressable
                key={s}
                style={[
                  styles.sortChip,
                  { backgroundColor: sort === s ? colors.primary : colors.secondary, borderRadius: 20 },
                ]}
                onPress={() => setSort(s)}
              >
                <Text style={[styles.sortText, { color: sort === s ? colors.primaryForeground : colors.foreground }]}>
                  {s === "newest" ? t.newest : s === "price_asc" ? t.priceAsc : t.priceDesc}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <Text style={[styles.filterLabel, { color: colors.mutedForeground }]}>{t.categories}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <CategoryChip label={t.allCategories} selected={!selectedCat} onPress={() => setSelectedCat(undefined)} />
            {CATEGORIES.map((cat) => (
              <CategoryChip
                key={cat}
                label={getCatLabel(cat)}
                selected={selectedCat === cat}
                onPress={() => setSelectedCat(selectedCat === cat ? undefined : cat)}
              />
            ))}
          </ScrollView>
        </View>
      )}

      {/* Results */}
      <FlatList
        data={results}
        keyExtractor={(i) => i.id}
        numColumns={2}
        contentContainerStyle={styles.list}
        columnWrapperStyle={{ gap: 8, marginHorizontal: 8 }}
        renderItem={({ item }) => <ListingCardGrid listing={item} />}
        ListHeaderComponent={
          <Text style={[styles.resultCount, { color: colors.mutedForeground }]}>
            {results.length} {results.length === 1 ? "result" : "results"}
          </Text>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="search-outline" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>{t.noResults}</Text>
          </View>
        }
        scrollEnabled={!!results.length}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
    borderBottomWidth: 1,
  },
  searchRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  filterBtn: { padding: 11 },
  filters: {
    padding: 16,
    borderBottomWidth: 1,
  },
  filterLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 },
  sortChip: { paddingHorizontal: 14, paddingVertical: 7, marginRight: 8 },
  sortText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  list: { padding: 8, paddingBottom: 100 },
  resultCount: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 8, paddingHorizontal: 8 },
  empty: { alignItems: "center", justifyContent: "center", paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 16, fontFamily: "Inter_400Regular" },
});
