import { Ionicons } from "@expo/vector-icons";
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
import { useColors } from "@/hooks/useColors";
import { useListings } from "@/context/ListingsContext";

const { width } = Dimensions.get("window");
const SIDE     = 8;
const CARD_GAP = 4;
const CARD_W   = (width - SIDE * 2 - CARD_GAP) / 2;

export default function HomeScreen() {
  const colors = useColors();
  const { listings, refreshListings } = useListings();
  const router  = useRouter();
  const insets  = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const topInset = Platform.OS === "web" ? 0 : insets.top;

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshListings();
    setRefreshing(false);
  };

  const activeListings = listings.filter((l) => l.active);
  const displayListings = [
    ...activeListings.filter((l) => l.boosted),
    ...activeListings
      .filter((l) => !l.boosted)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
  ];

  const rows: (typeof displayListings)[] = [];
  for (let i = 0; i < displayListings.length; i += 2) {
    rows.push(displayListings.slice(i, i + 2));
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* ── Search header ── */}
      <View
        style={[
          styles.header,
          {
            paddingTop: topInset + 10,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable
          style={[styles.searchBar, { backgroundColor: colors.muted }]}
          onPress={() => router.push("/(tabs)/search" as any)}
        >
          <Ionicons name="search-outline" size={18} color={colors.mutedForeground} />
          <Text style={[styles.searchPlaceholder, { color: colors.mutedForeground }]}>
            Search in Luxembourg…
          </Text>
        </Pressable>
      </View>

      {/* ── Listings grid ── */}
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

  header: {
    paddingHorizontal: SIDE,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 30,
  },
  searchPlaceholder: { fontSize: 15, fontFamily: "Inter_400Regular", flex: 1 },

  gridContent: { paddingBottom: 110, paddingTop: 6 },
  row: {
    flexDirection: "row",
    gap: CARD_GAP,
    marginHorizontal: SIDE,
    marginBottom: CARD_GAP,
  },
  cell: { width: CARD_W },

  emptyState: { alignItems: "center", paddingTop: 80, gap: 12 },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
