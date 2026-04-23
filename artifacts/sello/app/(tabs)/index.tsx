import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef, useState, useEffect, useCallback } from "react";
import {
  Animated,
  FlatList,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ListingCardGrid } from "@/components/ListingCardGrid";
import { useColors } from "@/hooks/useColors";
import { useListings } from "@/context/ListingsContext";

const SELLO_LOGO = require("../../assets/images/logo.png");

const SIDE = 8;
const GAP  = 4;
const RECENT_KEY = "sello_recent_searches";
const MAX_RECENT = 8;

type SortOption   = "newest" | "price_asc" | "price_desc";
type PriceRange   = "any" | "0_50" | "50_200" | "200_500" | "500_plus";

const SORT_LABELS: Record<SortOption, string> = {
  newest: "Newest",
  price_asc: "Price ↑",
  price_desc: "Price ↓",
};

const PRICE_OPTIONS: { id: PriceRange; label: string }[] = [
  { id: "any",      label: "Any price" },
  { id: "0_50",     label: "Under €50" },
  { id: "50_200",   label: "€50–€200" },
  { id: "200_500",  label: "€200–€500" },
  { id: "500_plus", label: "€500+" },
];

export default function HomeScreen() {
  const colors   = useColors();
  const { listings, searchListings, refreshListings } = useListings();
  const insets   = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 0 : insets.top;

  // Search state
  const [refreshing, setRefreshing]         = useState(false);
  const [isSearchActive, setSearchActive]   = useState(false);
  const [query, setQuery]                   = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const inputRef   = useRef<TextInput>(null);
  const cancelAnim = useRef(new Animated.Value(0)).current;

  // Filter state
  const [showFilters, setShowFilters] = useState(false);
  const [sort, setSort]               = useState<SortOption>("newest");
  const [priceRange, setPriceRange]   = useState<PriceRange>("any");
  const filterAnim = useRef(new Animated.Value(0)).current;

  const activeFilterCount = [sort !== "newest", priceRange !== "any"].filter(Boolean).length;

  // ── Recent searches ────────────────────────────────────────────────────────
  useEffect(() => {
    AsyncStorage.getItem(RECENT_KEY).then((raw) => {
      if (raw) setRecentSearches(JSON.parse(raw));
    }).catch(() => {});
  }, []);

  const saveRecent = useCallback((term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    setRecentSearches((prev) => {
      const next = [trimmed, ...prev.filter((s) => s !== trimmed)].slice(0, MAX_RECENT);
      AsyncStorage.setItem(RECENT_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const removeRecent = (term: string) => {
    setRecentSearches((prev) => {
      const next = prev.filter((s) => s !== term);
      AsyncStorage.setItem(RECENT_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const clearAllRecent = () => {
    setRecentSearches([]);
    AsyncStorage.removeItem(RECENT_KEY).catch(() => {});
  };

  // ── Search activation ──────────────────────────────────────────────────────
  const activateSearch = () => {
    if (isSearchActive) return;
    setSearchActive(true);
    setShowFilters(false);
    Animated.timing(cancelAnim, { toValue: 1, duration: 180, useNativeDriver: true }).start();
  };

  const deactivateSearch = () => {
    setQuery("");
    setSearchActive(false);
    inputRef.current?.blur();
    Animated.timing(cancelAnim, { toValue: 0, duration: 140, useNativeDriver: true }).start();
  };

  const handleSubmit = () => {
    if (query.trim()) saveRecent(query.trim());
  };

  const handleRecentTap = (term: string) => {
    setQuery(term);
    saveRecent(term);
    Haptics.selectionAsync();
  };

  // ── Filters ────────────────────────────────────────────────────────────────
  const toggleFilters = () => {
    Haptics.selectionAsync();
    const next = !showFilters;
    setShowFilters(next);
    Animated.timing(filterAnim, {
      toValue: next ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const clearFilters = () => {
    setSort("newest");
    setPriceRange("any");
  };

  // ── Pull to refresh ────────────────────────────────────────────────────────
  const onRefresh = async () => {
    setRefreshing(true);
    await refreshListings();
    setRefreshing(false);
  };

  // ── Compute display listings ───────────────────────────────────────────────
  const activeListings = listings.filter((l) => l.active);
  let displayListings = [
    ...activeListings.filter((l) => l.boosted),
    ...activeListings.filter((l) => !l.boosted),
  ];

  // Apply price filter
  if (priceRange !== "any") {
    displayListings = displayListings.filter((l) => {
      if (priceRange === "0_50")     return l.price < 50;
      if (priceRange === "50_200")   return l.price >= 50 && l.price < 200;
      if (priceRange === "200_500")  return l.price >= 200 && l.price < 500;
      if (priceRange === "500_plus") return l.price >= 500;
      return true;
    });
  }

  // Apply sort
  if (sort === "price_asc")  displayListings = [...displayListings].sort((a, b) => a.price - b.price);
  else if (sort === "price_desc") displayListings = [...displayListings].sort((a, b) => b.price - a.price);
  else displayListings = displayListings.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Search results
  const searchResults = query.trim().length > 0
    ? searchListings(query.trim(), undefined, undefined)
    : [];

  const filterPanelOpacity = filterAnim;
  const filterPanelTranslate = filterAnim.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] });

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>

      {/* ── Header ── */}
      <View style={[styles.header, { paddingTop: topInset + 10, backgroundColor: colors.background }]}>
        {!isSearchActive && (
          <View style={styles.logoBar}>
            <Image source={SELLO_LOGO} style={styles.logoImg} resizeMode="contain" />
          </View>
        )}
        <View style={styles.searchRow}>

          {/* Search bar */}
          <View style={[styles.searchBar, {
            backgroundColor: colors.muted,
            borderColor: isSearchActive ? colors.primary : "transparent",
            borderWidth: 1.5,
          }]}>
            <Ionicons name="search" size={17} color={isSearchActive ? colors.primary : colors.mutedForeground} />
            <TextInput
              ref={inputRef}
              style={[styles.searchInput, { color: colors.foreground }]}
              placeholder="Search in Luxembourg…"
              placeholderTextColor={colors.mutedForeground}
              value={query}
              onChangeText={setQuery}
              onFocus={activateSearch}
              onSubmitEditing={handleSubmit}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery("")} hitSlop={8}>
                <Ionicons name="close-circle" size={17} color={colors.mutedForeground} />
              </Pressable>
            )}
          </View>

          {/* Filter button — hidden when search is active */}
          {!isSearchActive && (
            <Pressable
              style={[
                styles.filterBtn,
                { backgroundColor: activeFilterCount > 0 ? colors.primary : colors.muted },
              ]}
              onPress={toggleFilters}
            >
              <Ionicons
                name="options-outline"
                size={19}
                color={activeFilterCount > 0 ? "#fff" : colors.mutedForeground}
              />
              {activeFilterCount > 0 && (
                <View style={[styles.filterBadge, { backgroundColor: "#fff" }]}>
                  <Text style={[styles.filterBadgeText, { color: colors.primary }]}>
                    {activeFilterCount}
                  </Text>
                </View>
              )}
            </Pressable>
          )}

          {/* Cancel button — fades in when search is active */}
          {isSearchActive && (
            <Animated.View style={[styles.cancelWrap, { opacity: cancelAnim }]} pointerEvents="auto">
              <Pressable onPress={deactivateSearch} hitSlop={6}>
                <Text style={[styles.cancelText, { color: colors.primary }]}>Cancel</Text>
              </Pressable>
            </Animated.View>
          )}
        </View>

        {/* ── Filter panel ── */}
        {showFilters && !isSearchActive && (
          <Animated.View style={{ opacity: filterPanelOpacity, transform: [{ translateY: filterPanelTranslate }] }}>
            {/* Sort */}
            <Text style={[styles.filterSectionLabel, { color: colors.mutedForeground }]}>Sort by</Text>
            <View style={styles.chipRow}>
              {(["newest", "price_asc", "price_desc"] as SortOption[]).map((s) => (
                <Pressable
                  key={s}
                  style={[styles.chip, { backgroundColor: sort === s ? colors.foreground : colors.muted }]}
                  onPress={() => { setSort(s); Haptics.selectionAsync(); }}
                >
                  <Text style={[styles.chipText, { color: sort === s ? colors.background : colors.foreground }]}>
                    {SORT_LABELS[s]}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Price */}
            <Text style={[styles.filterSectionLabel, { color: colors.mutedForeground, marginTop: 12 }]}>Price</Text>
            <View style={styles.chipRow}>
              {PRICE_OPTIONS.map((p) => (
                <Pressable
                  key={p.id}
                  style={[styles.chip, { backgroundColor: priceRange === p.id ? colors.primary : colors.muted }]}
                  onPress={() => { setPriceRange(p.id); Haptics.selectionAsync(); }}
                >
                  <Text style={[styles.chipText, { color: priceRange === p.id ? "#fff" : colors.foreground }]}>
                    {p.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {activeFilterCount > 0 && (
              <Pressable onPress={clearFilters} style={styles.clearBtn}>
                <Text style={[styles.clearText, { color: colors.destructive }]}>Clear filters</Text>
              </Pressable>
            )}
          </Animated.View>
        )}
      </View>

      {/* ── Search overlay ── */}
      {isSearchActive ? (
        query.trim().length > 0 ? (
          <FlatList
            data={searchResults}
            keyExtractor={(i) => i.id}
            numColumns={2}
            contentContainerStyle={styles.resultsContent}
            columnWrapperStyle={styles.resultsRow}
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={
              searchResults.length > 0 ? (
                <Text style={[styles.resultCount, { color: colors.mutedForeground }]}>
                  {searchResults.length} result{searchResults.length !== 1 ? "s" : ""} in Luxembourg
                </Text>
              ) : null
            }
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={{ fontSize: 40 }}>🔍</Text>
                <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No results</Text>
                <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
                  Try different keywords
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <View style={styles.resultCell}><ListingCardGrid listing={item} /></View>
            )}
          />
        ) : (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.recentContainer}>
            {recentSearches.length > 0 ? (
              <>
                <View style={styles.recentHeader}>
                  <Text style={[styles.recentTitle, { color: colors.foreground }]}>Recent searches</Text>
                  <Pressable onPress={clearAllRecent} hitSlop={8}>
                    <Text style={[styles.clearAll, { color: colors.primary }]}>Clear all</Text>
                  </Pressable>
                </View>
                {recentSearches.map((term) => (
                  <Pressable
                    key={term}
                    style={[styles.recentRow, { borderBottomColor: colors.border }]}
                    onPress={() => handleRecentTap(term)}
                  >
                    <Ionicons name="time-outline" size={18} color={colors.mutedForeground} />
                    <Text style={[styles.recentTerm, { color: colors.foreground }]} numberOfLines={1}>{term}</Text>
                    <Pressable onPress={() => removeRecent(term)} hitSlop={10}>
                      <Ionicons name="close" size={16} color={colors.mutedForeground} />
                    </Pressable>
                  </Pressable>
                ))}
              </>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="search-outline" size={40} color={colors.border} />
                <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>No recent searches</Text>
              </View>
            )}
          </ScrollView>
        )
      ) : (
        /* ── Normal home grid ── */
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.gridContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
        >
          {displayListings.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={[styles.emptyIconWrap, { backgroundColor: colors.muted }]}>
                <Ionicons name="bag-handle-outline" size={36} color={colors.mutedForeground} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No listings yet</Text>
              <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
                Be the first to sell something!
              </Text>
            </View>
          ) : (
            displayListings.reduce<(typeof displayListings)[]>((rows, item, i) => {
              if (i % 2 === 0) rows.push([item]);
              else rows[rows.length - 1].push(item);
              return rows;
            }, []).map((row, ri) => (
              <View key={ri} style={styles.row}>
                <View style={styles.cell}><ListingCardGrid listing={row[0]} /></View>
                {row[1]
                  ? <View style={styles.cell}><ListingCardGrid listing={row[1]} /></View>
                  : <View style={styles.cell} />
                }
              </View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  // Header
  header: { paddingHorizontal: SIDE, paddingBottom: 10, gap: 8 },
  logoBar: { alignItems: "flex-start", paddingLeft: 4, marginBottom: 2 },
  logoImg: { width: 90, height: 32, tintColor: "#5BC984" },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 30,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", padding: 0 },

  // Filter button
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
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

  // Cancel
  cancelWrap: { width: 64, alignItems: "flex-end", justifyContent: "center" },
  cancelText: { fontSize: 15, fontFamily: "Inter_500Medium" },

  // Filter panel
  filterSectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginBottom: 8 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 20 },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  clearBtn: { marginTop: 10, alignSelf: "flex-start" },
  clearText: { fontSize: 13, fontFamily: "Inter_500Medium" },

  // Recent searches
  recentContainer: { paddingTop: 4, paddingBottom: 120 },
  recentHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 12,
  },
  recentTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  clearAll: { fontSize: 13, fontFamily: "Inter_500Medium" },
  recentRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  recentTerm: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },

  // Results
  resultsContent: { paddingHorizontal: 8, paddingTop: 8, paddingBottom: 110 },
  resultsRow: { gap: GAP, marginBottom: GAP },
  resultCell: { flex: 1 },
  resultCount: { fontSize: 13, fontFamily: "Inter_400Regular", paddingHorizontal: 4, paddingBottom: 8 },

  // Home grid
  gridContent: { paddingBottom: 110, paddingTop: 4 },
  row: { flexDirection: "row", gap: GAP, marginHorizontal: SIDE, marginBottom: GAP },
  cell: { flex: 1 },

  // Empty
  emptyState: { alignItems: "center", paddingTop: 80, gap: 12 },
  emptyIconWrap: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
