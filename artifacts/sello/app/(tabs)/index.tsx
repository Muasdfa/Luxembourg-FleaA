import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useRef, useState, useEffect, useCallback } from "react";
import {
  Animated,
  FlatList,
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

const SIDE = 8;
const GAP  = 4;
const RECENT_KEY = "sello_recent_searches";
const MAX_RECENT = 8;

export default function HomeScreen() {
  const colors  = useColors();
  const { listings, searchListings, refreshListings } = useListings();
  const router  = useRouter();
  const insets  = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 0 : insets.top;

  const [refreshing, setRefreshing]       = useState(false);
  const [isSearchActive, setSearchActive] = useState(false);
  const [query, setQuery]                 = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const inputRef = useRef<TextInput>(null);
  const cancelAnim = useRef(new Animated.Value(0)).current;

  // Load recent searches
  useEffect(() => {
    AsyncStorage.getItem(RECENT_KEY).then((raw) => {
      if (raw) setRecentSearches(JSON.parse(raw));
    }).catch(() => {});
  }, []);

  const saveRecent = useCallback(async (term: string) => {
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

  // Animate Cancel button in/out
  const activateSearch = () => {
    setSearchActive(true);
    Animated.spring(cancelAnim, { toValue: 1, useNativeDriver: false, tension: 120, friction: 14 }).start();
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const deactivateSearch = () => {
    setQuery("");
    setSearchActive(false);
    inputRef.current?.blur();
    Animated.spring(cancelAnim, { toValue: 0, useNativeDriver: false, tension: 120, friction: 14 }).start();
  };

  const handleSubmit = () => {
    if (query.trim()) saveRecent(query.trim());
  };

  const handleRecentTap = (term: string) => {
    setQuery(term);
    saveRecent(term);
    Haptics.selectionAsync();
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshListings();
    setRefreshing(false);
  };

  // ── Derive display listings ────────────────────────────────────────────────
  const activeListings = listings.filter((l) => l.active);
  const displayListings = [
    ...activeListings.filter((l) => l.boosted),
    ...activeListings
      .filter((l) => !l.boosted)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
  ];

  const searchResults = query.trim().length > 0
    ? searchListings(query.trim(), undefined, undefined)
    : [];

  const cancelWidth = cancelAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 70] });
  const cancelOpacity = cancelAnim;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>

      {/* ── Search header ── */}
      <View style={[styles.header, { paddingTop: topInset + 12, backgroundColor: colors.background }]}>
        <View style={styles.searchRow}>
          {/* Search box */}
          <Pressable
            style={[styles.searchBar, { backgroundColor: colors.muted, borderColor: isSearchActive ? colors.primary : "transparent", borderWidth: 1.5 }]}
            onPress={activateSearch}
          >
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
          </Pressable>

          {/* Cancel button — animates in */}
          <Animated.View style={{ width: cancelWidth, opacity: cancelOpacity, overflow: "hidden" }}>
            <Pressable onPress={deactivateSearch} hitSlop={6}>
              <Text style={[styles.cancelText, { color: colors.primary }]}>Cancel</Text>
            </Pressable>
          </Animated.View>
        </View>
      </View>

      {/* ── Search active overlay ── */}
      {isSearchActive ? (
        query.trim().length > 0 ? (
          /* Live results */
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
              <View style={styles.resultCell}>
                <ListingCardGrid listing={item} />
              </View>
            )}
          />
        ) : (
          /* Recent searches */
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
                    <Text style={[styles.recentTerm, { color: colors.foreground }]} numberOfLines={1}>
                      {term}
                    </Text>
                    <Pressable onPress={() => removeRecent(term)} hitSlop={10}>
                      <Ionicons name="close" size={16} color={colors.mutedForeground} />
                    </Pressable>
                  </Pressable>
                ))}
              </>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="search-outline" size={40} color={colors.border} />
                <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
                  No recent searches
                </Text>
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
  header: { paddingHorizontal: SIDE, paddingBottom: 10 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 6 },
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
  cancelText: { fontSize: 15, fontFamily: "Inter_500Medium", paddingLeft: 4 },

  // Recent searches
  recentContainer: { paddingTop: 4, paddingBottom: 120 },
  recentHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  recentTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  clearAll: { fontSize: 13, fontFamily: "Inter_500Medium" },
  recentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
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
