import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ListingCardGrid } from "@/components/ListingCardGrid";
import { useColors } from "@/hooks/useColors";
import { useLanguage, Translations } from "@/context/LanguageContext";
import { Category, useListings } from "@/context/ListingsContext";
import { LUXEMBOURG_CITIES_SORTED } from "@/constants/cities";

const { width } = Dimensions.get("window");
const CARD_SIZE = (width - 40) / 2; // 16px padding each side + 8px gap

const CATEGORIES: Category[] = [
  "electronics", "clothing", "furniture", "vehicles", "sports",
  "books", "toys", "garden", "jewelry", "art", "music",
  "baby_kids", "health_beauty", "pets", "other",
];

function getCatLabels(t: Translations): Record<Category, string> {
  return {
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
}

function getPriceRanges(t: Translations) {
  return [
    { id: "any" as const, label: t.priceAny },
    { id: "0_50" as const, label: t.priceUnder50 },
    { id: "50_200" as const, label: "€50 – €200" },
    { id: "200_500" as const, label: "€200 – €500" },
    { id: "500_plus" as const, label: "€500+" },
  ];
}

const CAT_IMAGES: Record<Category, string> = {
  electronics:   "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=180&h=180&fit=crop&q=80&auto=format",
  clothing:      "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=180&h=180&fit=crop&q=80&auto=format",
  furniture:     "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=180&h=180&fit=crop&q=80&auto=format",
  vehicles:      "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=180&h=180&fit=crop&q=80&auto=format",
  sports:        "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=180&h=180&fit=crop&q=80&auto=format",
  books:         "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=180&h=180&fit=crop&q=80&auto=format",
  toys:          "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=180&h=180&fit=crop&q=80&auto=format",
  garden:        "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=180&h=180&fit=crop&q=80&auto=format",
  jewelry:       "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=180&h=180&fit=crop&q=80&auto=format",
  art:           "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=180&h=180&fit=crop&q=80&auto=format",
  music:         "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=180&h=180&fit=crop&q=80&auto=format",
  baby_kids:     "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=180&h=180&fit=crop&q=80&auto=format",
  health_beauty: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=180&h=180&fit=crop&q=80&auto=format",
  pets:          "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=180&h=180&fit=crop&q=80&auto=format",
  other:         "https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=180&h=180&fit=crop&q=80&auto=format",
};

const CAT_COLORS: Record<Category, string> = {
  electronics: "#3B82F6",
  clothing: "#8B5CF6",
  furniture: "#F59E0B",
  vehicles: "#EF4444",
  sports: "#10B981",
  books: "#6366F1",
  toys: "#EC4899",
  garden: "#22C55E",
  jewelry: "#F59E0B",
  art: "#F97316",
  music: "#14B8A6",
  baby_kids: "#FB923C",
  health_beauty: "#E879F9",
  pets: "#84CC16",
  other: "#94A3B8",
};

type SortOption = "newest" | "price_asc" | "price_desc";
type PriceRange = "any" | "0_50" | "50_200" | "200_500" | "500_plus";


export default function SearchScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { searchListings } = useListings();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const inputRef = useRef<TextInput>(null);

  const catLabels = getCatLabels(t);
  const priceRanges = getPriceRanges(t);

  const [query, setQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [selectedCat, setSelectedCat] = useState<Category | undefined>(undefined);
  const [selectedCity, setSelectedCity] = useState<string | undefined>(undefined);
  const [sort, setSort] = useState<SortOption>("newest");
  const [priceRange, setPriceRange] = useState<PriceRange>("any");
  const [showFilters, setShowFilters] = useState(false);
  const [showCityModal, setShowCityModal] = useState(false);
  const [citySearch, setCitySearch] = useState("");

  const topInset = Platform.OS === "web" ? 0 : insets.top;

  const isSearching = query.length > 0 || selectedCat !== undefined;

  let results = searchListings(query, selectedCat, selectedCity);

  // Apply price filter
  if (priceRange !== "any") {
    results = results.filter((l) => {
      if (priceRange === "0_50") return l.price < 50;
      if (priceRange === "50_200") return l.price >= 50 && l.price < 200;
      if (priceRange === "200_500") return l.price >= 200 && l.price < 500;
      if (priceRange === "500_plus") return l.price >= 500;
      return true;
    });
  }

  if (sort === "price_asc") results = [...results].sort((a, b) => a.price - b.price);
  else if (sort === "price_desc") results = [...results].sort((a, b) => b.price - a.price);
  else results = [...results].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const filteredCities = LUXEMBOURG_CITIES_SORTED.filter((c) =>
    c.toLowerCase().includes(citySearch.toLowerCase())
  );

  const activeFilterCount = [
    selectedCat,
    selectedCity,
    sort !== "newest",
    priceRange !== "any",
  ].filter(Boolean).length;

  const handleCategoryPress = (cat: Category) => {
    Haptics.selectionAsync();
    if (selectedCat === cat) {
      setSelectedCat(undefined);
    } else {
      setSelectedCat(cat);
    }
  };

  const clearAll = () => {
    setSelectedCat(undefined);
    setSelectedCity(undefined);
    setSort("newest");
    setPriceRange("any");
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: topInset + 12 }]}>
        <View style={styles.searchRow}>
          <View style={[styles.searchBox, { backgroundColor: colors.muted, borderColor: isFocused ? colors.primary : "transparent", borderWidth: 1.5 }]}>
            <Ionicons name="search-outline" size={18} color={isFocused ? colors.primary : colors.mutedForeground} />
            <TextInput
              ref={inputRef}
              style={[styles.searchInput, { color: colors.foreground }]}
              placeholder={t.searchInLuxembourg}
              placeholderTextColor={colors.mutedForeground}
              value={query}
              onChangeText={setQuery}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              autoCapitalize="none"
              returnKeyType="search"
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery("")}>
                <Ionicons name="close-circle" size={17} color={colors.mutedForeground} />
              </Pressable>
            )}
          </View>
          <Pressable
            style={[styles.filterBtn, { backgroundColor: activeFilterCount > 0 ? colors.primary : colors.muted }]}
            onPress={() => { Haptics.selectionAsync(); setShowFilters(!showFilters); }}
          >
            <Ionicons name="options-outline" size={18} color={activeFilterCount > 0 ? "#fff" : colors.mutedForeground} />
            {activeFilterCount > 0 && (
              <View style={[styles.badge, { backgroundColor: "#fff" }]}>
                <Text style={[styles.badgeText, { color: colors.primary }]}>{activeFilterCount}</Text>
              </View>
            )}
          </Pressable>
        </View>

        {/* Active filter pills */}
        {(selectedCity || selectedCat || priceRange !== "any") && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pills}
          >
            {selectedCat && (
              <Pressable style={[styles.pill, { backgroundColor: colors.primary + "18", borderColor: colors.primary + "40" }]}
                onPress={() => setSelectedCat(undefined)}>
                <Text style={[styles.pillText, { color: colors.primary }]}>{catLabels[selectedCat]}</Text>
                <Ionicons name="close" size={12} color={colors.primary} />
              </Pressable>
            )}
            {selectedCity && (
              <Pressable style={[styles.pill, { backgroundColor: colors.muted, borderColor: colors.border }]}
                onPress={() => setSelectedCity(undefined)}>
                <Ionicons name="location-outline" size={12} color={colors.mutedForeground} />
                <Text style={[styles.pillText, { color: colors.foreground }]}>{selectedCity}</Text>
                <Ionicons name="close" size={12} color={colors.mutedForeground} />
              </Pressable>
            )}
            {priceRange !== "any" && (
              <Pressable style={[styles.pill, { backgroundColor: colors.muted, borderColor: colors.border }]}
                onPress={() => setPriceRange("any")}>
                <Text style={[styles.pillText, { color: colors.foreground }]}>{priceRanges.find(p => p.id === priceRange)?.label}</Text>
                <Ionicons name="close" size={12} color={colors.mutedForeground} />
              </Pressable>
            )}
            <Pressable style={[styles.pill, { backgroundColor: "transparent", borderColor: "transparent" }]} onPress={clearAll}>
              <Text style={[styles.pillText, { color: colors.destructive }]}>{t.clearAll}</Text>
            </Pressable>
          </ScrollView>
        )}
      </View>

      {/* Filters Panel */}
      {showFilters && (
        <View style={[styles.filtersPanel, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          {/* Sort */}
          <Text style={[styles.filterLabel, { color: colors.mutedForeground }]}>{t.sortByLabel}</Text>
          <View style={styles.chipRow}>
            {(["newest", "price_asc", "price_desc"] as SortOption[]).map((s) => (
              <Pressable key={s}
                style={[styles.chip, { backgroundColor: sort === s ? colors.foreground : colors.muted }]}
                onPress={() => { setSort(s); Haptics.selectionAsync(); }}>
                <Text style={[styles.chipText, { color: sort === s ? colors.background : colors.foreground }]}>
                  {s === "newest" ? t.sortNewest : s === "price_asc" ? t.sortPriceUp : t.sortPriceDown}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Price Range */}
          <Text style={[styles.filterLabel, { color: colors.mutedForeground, marginTop: 14 }]}>{t.priceRangeLabel}</Text>
          <View style={styles.chipRow}>
            {priceRanges.map((p) => (
              <Pressable key={p.id}
                style={[styles.chip, { backgroundColor: priceRange === p.id ? colors.primary : colors.muted }]}
                onPress={() => { setPriceRange(p.id); Haptics.selectionAsync(); }}>
                <Text style={[styles.chipText, { color: priceRange === p.id ? "#fff" : colors.foreground }]}>{p.label}</Text>
              </Pressable>
            ))}
          </View>

          {/* City */}
          <Text style={[styles.filterLabel, { color: colors.mutedForeground, marginTop: 14 }]}>{t.cityLabel}</Text>
          <Pressable
            style={[styles.cityPicker, { backgroundColor: colors.muted, borderColor: selectedCity ? colors.primary : colors.border }]}
            onPress={() => setShowCityModal(true)}
          >
            <Ionicons name="location-outline" size={15} color={selectedCity ? colors.primary : colors.mutedForeground} />
            <Text style={[styles.cityPickerText, { color: selectedCity ? colors.foreground : colors.mutedForeground }]}>
              {selectedCity ?? t.allCitiesInLuxembourg}
            </Text>
            <Ionicons name="chevron-down" size={14} color={colors.mutedForeground} />
          </Pressable>

          {activeFilterCount > 0 && (
            <Pressable onPress={clearAll} style={styles.clearBtn}>
              <Text style={[styles.clearText, { color: colors.destructive }]}>{t.clearAllFilters}</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* MAIN CONTENT */}
      {isSearching ? (
        /* Search results */
        <FlatList
          data={results}
          keyExtractor={(i) => i.id}
          numColumns={2}
          contentContainerStyle={styles.list}
          columnWrapperStyle={styles.colWrapper}
          renderItem={({ item }) => <ListingCardGrid listing={item} style={{ width: (width - 3) / 2 }} />}
          ListHeaderComponent={
            results.length > 0 ? (
              <Text style={[styles.resultCount, { color: colors.mutedForeground }]}>
                {results.length} {results.length === 1 ? t.result : t.results}
                {selectedCat ? ` in ${catLabels[selectedCat]}` : ""}
                {selectedCity ? ` · ${selectedCity}` : " · Luxembourg"}
              </Text>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={{ fontSize: 48 }}>🔍</Text>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{t.noResults}</Text>
              <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
                {t.tryDifferentKeywords}
              </Text>
            </View>
          }
        />
      ) : (
        /* Category grid browse */
        <FlatList
          data={CATEGORIES}
          keyExtractor={(c) => c}
          numColumns={2}
          contentContainerStyle={styles.categoryList}
          columnWrapperStyle={styles.categoryRow}
          renderItem={({ item: cat }) => (
            <Pressable
              style={({ pressed }) => [
                styles.catCard,
                { backgroundColor: CAT_COLORS[cat], opacity: pressed ? 0.82 : 1, width: CARD_SIZE },
              ]}
              onPress={() => handleCategoryPress(cat)}
            >
              <Text style={styles.catLabel}>{catLabels[cat]}</Text>
              <Image
                source={{ uri: CAT_IMAGES[cat] }}
                style={styles.catImg}
                resizeMode="cover"
              />
            </Pressable>
          )}
        />
      )}

      {/* City Modal */}
      <Modal visible={showCityModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>{t.selectCity}</Text>
            <Pressable onPress={() => { setShowCityModal(false); setCitySearch(""); }}>
              <Ionicons name="close" size={24} color={colors.foreground} />
            </Pressable>
          </View>
          <View style={[styles.citySearchBox, { backgroundColor: colors.muted }]}>
            <Ionicons name="search-outline" size={16} color={colors.mutedForeground} />
            <TextInput
              style={[styles.citySearchInput, { color: colors.foreground }]}
              placeholder="Search cities…"
              placeholderTextColor={colors.mutedForeground}
              value={citySearch}
              onChangeText={setCitySearch}
              autoFocus
            />
            {citySearch.length > 0 && (
              <Pressable onPress={() => setCitySearch("")}>
                <Ionicons name="close-circle" size={16} color={colors.mutedForeground} />
              </Pressable>
            )}
          </View>
          <ScrollView contentContainerStyle={styles.cityList}>
            <TouchableOpacity
              style={[styles.cityItem, { borderBottomColor: colors.border }]}
              onPress={() => { setSelectedCity(undefined); setShowCityModal(false); setCitySearch(""); }}
            >
              <Ionicons
                name={!selectedCity ? "radio-button-on" : "radio-button-off"}
                size={20}
                color={!selectedCity ? colors.primary : colors.mutedForeground}
              />
              <Text style={[styles.cityName, { color: colors.foreground }]}>{t.allCitiesInLuxembourg}</Text>
            </TouchableOpacity>
            {filteredCities.map((city) => (
              <TouchableOpacity
                key={city}
                style={[styles.cityItem, { borderBottomColor: colors.border }]}
                onPress={() => { setSelectedCity(city); setShowCityModal(false); setCitySearch(""); }}
              >
                <Ionicons
                  name={selectedCity === city ? "radio-button-on" : "radio-button-off"}
                  size={20}
                  color={selectedCity === city ? colors.primary : colors.mutedForeground}
                />
                <Text style={[styles.cityName, { color: colors.foreground }]}>{city}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  filterBtn: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 15,
    height: 15,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { fontSize: 9, fontFamily: "Inter_700Bold" },
  pills: { flexDirection: "row", gap: 7, paddingBottom: 2 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
  },
  pillText: { fontSize: 12, fontFamily: "Inter_500Medium" },

  filtersPanel: {
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  filterLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
  },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  cityPicker: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    borderWidth: 1.5,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  cityPickerText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  clearBtn: { marginTop: 6, alignSelf: "flex-start" },
  clearText: { fontSize: 13, fontFamily: "Inter_500Medium" },

  // Category grid
  categoryList: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 110 },
  categoryRow: { gap: 8, marginBottom: 8 },
  catCard: {
    borderRadius: 14,
    height: 116,
    flexDirection: "column",
    justifyContent: "space-between",
    paddingTop: 14,
    paddingLeft: 15,
    paddingRight: 10,
    paddingBottom: 10,
    overflow: "hidden",
  },
  catImg: {
    width: 80,
    height: 80,
    borderRadius: 12,
    alignSelf: "flex-end",
    opacity: 0.92,
    marginRight: -4,
    marginBottom: -4,
  },
  catLabel: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#FFFFFF" },
  catCount: { fontSize: 12, fontFamily: "Inter_400Regular" },

  // Results list
  list: { paddingBottom: 110 },
  colWrapper: { gap: 3, marginBottom: 3 },
  resultCount: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  emptyBox: { alignItems: "center", paddingTop: 70, gap: 10 },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },

  // City modal
  modal: { flex: 1 },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  citySearchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    margin: 16,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  citySearchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  cityList: { paddingHorizontal: 16, paddingBottom: 60 },
  cityItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cityName: { fontSize: 15, fontFamily: "Inter_400Regular" },
});
