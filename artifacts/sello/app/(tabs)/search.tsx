import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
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

const CATEGORIES: Category[] = [
  "electronics","clothing","furniture","vehicles","sports",
  "books","toys","garden","jewelry","art","music",
  "baby_kids","health_beauty","pets","other",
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

type SortOption = "newest" | "price_asc" | "price_desc";

export default function SearchScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { searchListings } = useListings();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [selectedCat, setSelectedCat] = useState<Category | undefined>(undefined);
  const [selectedCity, setSelectedCity] = useState<string | undefined>(undefined);
  const [sort, setSort] = useState<SortOption>("newest");
  const [showFilters, setShowFilters] = useState(false);
  const [showCityModal, setShowCityModal] = useState(false);
  const [citySearch, setCitySearch] = useState("");

  const topInset = Platform.OS === "web" ? 0 : insets.top;

  let results = searchListings(query, selectedCat, selectedCity);
  if (sort === "price_asc") results = [...results].sort((a, b) => a.price - b.price);
  else if (sort === "price_desc") results = [...results].sort((a, b) => b.price - a.price);
  else results = [...results].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const filteredCities = LUXEMBOURG_CITIES_SORTED.filter((c) =>
    c.toLowerCase().includes(citySearch.toLowerCase())
  );

  const activeFilterCount = [selectedCat, selectedCity, sort !== "newest"].filter(Boolean).length;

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
        <View style={styles.searchRow}>
          <View style={[styles.searchBox, { backgroundColor: colors.muted }]}>
            <Ionicons name="search-outline" size={17} color={colors.mutedForeground} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search in Luxembourg…"
              placeholderTextColor={colors.mutedForeground}
              value={query}
              onChangeText={setQuery}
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
            style={[
              styles.filterBtn,
              { backgroundColor: activeFilterCount > 0 ? colors.primary : colors.muted },
            ]}
            onPress={() => {
              Haptics.selectionAsync();
              setShowFilters(!showFilters);
            }}
          >
            <Ionicons
              name="options-outline"
              size={18}
              color={activeFilterCount > 0 ? colors.primaryForeground : colors.mutedForeground}
            />
            {activeFilterCount > 0 && (
              <View style={[styles.filterBadge, { backgroundColor: colors.text }]}>
                <Text style={[styles.filterBadgeText, { color: colors.background }]}>
                  {activeFilterCount}
                </Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      {/* Filters Panel */}
      {showFilters && (
        <View style={[styles.filtersPanel, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          {/* City picker */}
          <Text style={[styles.filterLabel, { color: colors.mutedForeground }]}>CITY</Text>
          <Pressable
            style={[styles.cityPicker, { backgroundColor: colors.muted, borderColor: colors.border }]}
            onPress={() => setShowCityModal(true)}
          >
            <Ionicons name="location-outline" size={15} color={colors.mutedForeground} />
            <Text style={[styles.cityPickerText, { color: selectedCity ? colors.text : colors.mutedForeground }]}>
              {selectedCity ?? "All cities"}
            </Text>
            <Ionicons name="chevron-down" size={14} color={colors.mutedForeground} />
          </Pressable>

          {/* Sort */}
          <Text style={[styles.filterLabel, { color: colors.mutedForeground, marginTop: 14 }]}>SORT BY</Text>
          <View style={styles.chipRow}>
            {(["newest","price_asc","price_desc"] as SortOption[]).map((s) => (
              <Pressable
                key={s}
                style={[
                  styles.chip,
                  { backgroundColor: sort === s ? colors.text : colors.muted },
                ]}
                onPress={() => setSort(s)}
              >
                <Text style={[styles.chipText, { color: sort === s ? colors.background : colors.text }]}>
                  {s === "newest" ? "Newest" : s === "price_asc" ? "Price: Low to High" : "Price: High to Low"}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Categories */}
          <Text style={[styles.filterLabel, { color: colors.mutedForeground, marginTop: 14 }]}>CATEGORY</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
            <Pressable
              style={[
                styles.chip,
                { backgroundColor: !selectedCat ? colors.text : colors.muted },
              ]}
              onPress={() => setSelectedCat(undefined)}
            >
              <Text style={[styles.chipText, { color: !selectedCat ? colors.background : colors.text }]}>
                All
              </Text>
            </Pressable>
            {CATEGORIES.map((cat) => (
              <Pressable
                key={cat}
                style={[
                  styles.chip,
                  { backgroundColor: selectedCat === cat ? colors.text : colors.muted },
                ]}
                onPress={() => setSelectedCat(selectedCat === cat ? undefined : cat)}
              >
                <Text style={[styles.chipText, { color: selectedCat === cat ? colors.background : colors.text }]}>
                  {CAT_LABELS[cat]}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Clear button */}
          {activeFilterCount > 0 && (
            <Pressable
              style={styles.clearBtn}
              onPress={() => {
                setSelectedCat(undefined);
                setSelectedCity(undefined);
                setSort("newest");
              }}
            >
              <Text style={[styles.clearText, { color: colors.destructive }]}>Clear all filters</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Active filter pills */}
      {(selectedCity || selectedCat) && !showFilters && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={[styles.activePills, { backgroundColor: colors.card, borderBottomColor: colors.border }]}
          contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 8, gap: 8 }}
        >
          {selectedCity && (
            <Pressable
              style={[styles.pill, { backgroundColor: colors.muted }]}
              onPress={() => setSelectedCity(undefined)}
            >
              <Ionicons name="location-outline" size={12} color={colors.mutedForeground} />
              <Text style={[styles.pillText, { color: colors.text }]}>{selectedCity}</Text>
              <Ionicons name="close" size={12} color={colors.mutedForeground} />
            </Pressable>
          )}
          {selectedCat && (
            <Pressable
              style={[styles.pill, { backgroundColor: colors.muted }]}
              onPress={() => setSelectedCat(undefined)}
            >
              <Text style={[styles.pillText, { color: colors.text }]}>{CAT_LABELS[selectedCat]}</Text>
              <Ionicons name="close" size={12} color={colors.mutedForeground} />
            </Pressable>
          )}
        </ScrollView>
      )}

      {/* Results */}
      <FlatList
        data={results}
        keyExtractor={(i) => i.id}
        numColumns={2}
        contentContainerStyle={styles.list}
        columnWrapperStyle={styles.columnWrapper}
        renderItem={({ item }) => <ListingCardGrid listing={item} />}
        ListHeaderComponent={
          <Text style={[styles.resultCount, { color: colors.mutedForeground }]}>
            {results.length} {results.length === 1 ? "result" : "results"}
            {selectedCity ? ` in ${selectedCity}` : " in Luxembourg"}
          </Text>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="search-outline" size={44} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No results found</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Try adjusting your search or filters
            </Text>
          </View>
        }
      />

      {/* City Modal */}
      <Modal visible={showCityModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Select City</Text>
            <Pressable onPress={() => setShowCityModal(false)}>
              <Ionicons name="close" size={24} color={colors.text} />
            </Pressable>
          </View>
          <View style={[styles.citySearchBox, { backgroundColor: colors.muted }]}>
            <Ionicons name="search-outline" size={16} color={colors.mutedForeground} />
            <TextInput
              style={[styles.citySearchInput, { color: colors.text }]}
              placeholder="Search cities…"
              placeholderTextColor={colors.mutedForeground}
              value={citySearch}
              onChangeText={setCitySearch}
              autoFocus
            />
          </View>
          <ScrollView contentContainerStyle={styles.cityList}>
            <TouchableOpacity
              style={[styles.cityItem, { borderBottomColor: colors.border }]}
              onPress={() => {
                setSelectedCity(undefined);
                setShowCityModal(false);
                setCitySearch("");
              }}
            >
              <Ionicons
                name={!selectedCity ? "radio-button-on" : "radio-button-off"}
                size={20}
                color={!selectedCity ? colors.primary : colors.mutedForeground}
              />
              <Text style={[styles.cityName, { color: colors.text }]}>All cities</Text>
            </TouchableOpacity>
            {filteredCities.map((city) => (
              <TouchableOpacity
                key={city}
                style={[styles.cityItem, { borderBottomColor: colors.border }]}
                onPress={() => {
                  setSelectedCity(city);
                  setShowCityModal(false);
                  setCitySearch("");
                }}
              >
                <Ionicons
                  name={selectedCity === city ? "radio-button-on" : "radio-button-off"}
                  size={20}
                  color={selectedCity === city ? colors.primary : colors.mutedForeground}
                />
                <Text style={[styles.cityName, { color: colors.text }]}>{city}</Text>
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
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  filterBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  filterBadgeText: { fontSize: 9, fontFamily: "Inter_700Bold" },
  filtersPanel: {
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  filterLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  cityPicker: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  cityPickerText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  catScroll: {},
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    marginRight: 7,
    marginBottom: 2,
  },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  clearBtn: { marginTop: 14, alignSelf: "flex-start" },
  clearText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  activePills: { borderBottomWidth: StyleSheet.hairlineWidth, maxHeight: 46 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pillText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  list: { padding: 10, paddingBottom: 110 },
  columnWrapper: { gap: 6, marginBottom: 6 },
  resultCount: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  empty: { alignItems: "center", paddingTop: 70, gap: 10 },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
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
  cityList: { paddingHorizontal: 16, paddingBottom: 50 },
  cityItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cityName: { fontSize: 15, fontFamily: "Inter_400Regular" },
});
