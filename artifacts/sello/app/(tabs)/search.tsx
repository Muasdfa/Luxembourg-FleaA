import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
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
import { useLanguage } from "@/context/LanguageContext";
import { Category, useListings } from "@/context/ListingsContext";
import { LUXEMBOURG_CITIES_SORTED } from "@/constants/cities";

const { width } = Dimensions.get("window");
const CARD_SIZE = (width - 3 * 12) / 2;

const CATEGORIES: Category[] = [
  "electronics", "clothing", "furniture", "vehicles", "sports",
  "books", "toys", "garden", "jewelry", "art", "music",
  "baby_kids", "health_beauty", "pets", "other",
];

const CAT_LABELS: Record<Category, string> = {
  electronics: "Electronics",
  clothing: "Clothing",
  furniture: "Furniture",
  vehicles: "Vehicles",
  sports: "Sports",
  books: "Books",
  toys: "Toys & Games",
  garden: "Garden",
  jewelry: "Jewelry",
  art: "Art",
  music: "Music",
  baby_kids: "Baby & Kids",
  health_beauty: "Health & Beauty",
  pets: "Pets",
  other: "Other",
};

const CAT_EMOJI: Record<Category, string> = {
  electronics: "📱",
  clothing: "👕",
  furniture: "🛋️",
  vehicles: "🚗",
  sports: "⚽",
  books: "📚",
  toys: "🎮",
  garden: "🌿",
  jewelry: "💎",
  art: "🎨",
  music: "🎸",
  baby_kids: "👶",
  health_beauty: "💄",
  pets: "🐾",
  other: "📦",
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

const PRICE_RANGES: { id: PriceRange; label: string }[] = [
  { id: "any", label: "Any" },
  { id: "0_50", label: "Under €50" },
  { id: "50_200", label: "€50 – €200" },
  { id: "200_500", label: "€200 – €500" },
  { id: "500_plus", label: "€500+" },
];

export default function SearchScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { searchListings } = useListings();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const inputRef = useRef<TextInput>(null);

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
              placeholder="Search in Luxembourg…"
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
                <Text style={[styles.pillText, { color: colors.primary }]}>{CAT_EMOJI[selectedCat]} {CAT_LABELS[selectedCat]}</Text>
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
                <Text style={[styles.pillText, { color: colors.foreground }]}>{PRICE_RANGES.find(p => p.id === priceRange)?.label}</Text>
                <Ionicons name="close" size={12} color={colors.mutedForeground} />
              </Pressable>
            )}
            <Pressable style={[styles.pill, { backgroundColor: "transparent", borderColor: "transparent" }]} onPress={clearAll}>
              <Text style={[styles.pillText, { color: colors.destructive }]}>Clear all</Text>
            </Pressable>
          </ScrollView>
        )}
      </View>

      {/* Filters Panel */}
      {showFilters && (
        <View style={[styles.filtersPanel, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          {/* Sort */}
          <Text style={[styles.filterLabel, { color: colors.mutedForeground }]}>SORT BY</Text>
          <View style={styles.chipRow}>
            {(["newest", "price_asc", "price_desc"] as SortOption[]).map((s) => (
              <Pressable key={s}
                style={[styles.chip, { backgroundColor: sort === s ? colors.foreground : colors.muted }]}
                onPress={() => { setSort(s); Haptics.selectionAsync(); }}>
                <Text style={[styles.chipText, { color: sort === s ? colors.background : colors.foreground }]}>
                  {s === "newest" ? "Newest" : s === "price_asc" ? "Price ↑" : "Price ↓"}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Price Range */}
          <Text style={[styles.filterLabel, { color: colors.mutedForeground, marginTop: 14 }]}>PRICE RANGE</Text>
          <View style={styles.chipRow}>
            {PRICE_RANGES.map((p) => (
              <Pressable key={p.id}
                style={[styles.chip, { backgroundColor: priceRange === p.id ? colors.primary : colors.muted }]}
                onPress={() => { setPriceRange(p.id); Haptics.selectionAsync(); }}>
                <Text style={[styles.chipText, { color: priceRange === p.id ? "#fff" : colors.foreground }]}>{p.label}</Text>
              </Pressable>
            ))}
          </View>

          {/* City */}
          <Text style={[styles.filterLabel, { color: colors.mutedForeground, marginTop: 14 }]}>CITY</Text>
          <Pressable
            style={[styles.cityPicker, { backgroundColor: colors.muted, borderColor: selectedCity ? colors.primary : colors.border }]}
            onPress={() => setShowCityModal(true)}
          >
            <Ionicons name="location-outline" size={15} color={selectedCity ? colors.primary : colors.mutedForeground} />
            <Text style={[styles.cityPickerText, { color: selectedCity ? colors.foreground : colors.mutedForeground }]}>
              {selectedCity ?? "All cities in Luxembourg"}
            </Text>
            <Ionicons name="chevron-down" size={14} color={colors.mutedForeground} />
          </Pressable>

          {activeFilterCount > 0 && (
            <Pressable onPress={clearAll} style={styles.clearBtn}>
              <Text style={[styles.clearText, { color: colors.destructive }]}>Clear all filters</Text>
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
          renderItem={({ item }) => <ListingCardGrid listing={item} />}
          ListHeaderComponent={
            <Text style={[styles.resultCount, { color: colors.mutedForeground }]}>
              {results.length} {results.length === 1 ? "result" : "results"}
              {selectedCat ? ` in ${CAT_LABELS[selectedCat]}` : ""}
              {selectedCity ? ` · ${selectedCity}` : " · Luxembourg"}
            </Text>
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={{ fontSize: 48 }}>🔍</Text>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No results found</Text>
              <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
                Try different keywords or remove some filters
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
          ListHeaderComponent={
            <Text style={[styles.browseTitle, { color: colors.mutedForeground }]}>BROWSE CATEGORIES</Text>
          }
          renderItem={({ item: cat }) => (
            <Pressable
              style={({ pressed }) => [
                styles.catCard,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  opacity: pressed ? 0.85 : 1,
                  width: CARD_SIZE,
                },
              ]}
              onPress={() => handleCategoryPress(cat)}
            >
              <View style={[styles.catEmojiBg, { backgroundColor: CAT_COLORS[cat] + "18" }]}>
                <Text style={styles.catEmoji}>{CAT_EMOJI[cat]}</Text>
              </View>
              <Text style={[styles.catLabel, { color: colors.foreground }]}>{CAT_LABELS[cat]}</Text>
              <Text style={[styles.catCount, { color: colors.mutedForeground }]}>
                {searchListings("", cat, undefined).length} items
              </Text>
            </Pressable>
          )}
        />
      )}

      {/* City Modal */}
      <Modal visible={showCityModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Select City</Text>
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
              <Text style={[styles.cityName, { color: colors.foreground }]}>All cities in Luxembourg</Text>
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
  categoryList: { padding: 12, paddingBottom: 110 },
  categoryRow: { gap: 12, marginBottom: 12 },
  browseTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  catCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    alignItems: "flex-start",
    gap: 10,
  },
  catEmojiBg: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  catEmoji: { fontSize: 26 },
  catLabel: { fontSize: 15, fontFamily: "Inter_700Bold" },
  catCount: { fontSize: 12, fontFamily: "Inter_400Regular" },

  // Results list
  list: { padding: 10, paddingBottom: 110 },
  colWrapper: { gap: 6, marginBottom: 6 },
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
