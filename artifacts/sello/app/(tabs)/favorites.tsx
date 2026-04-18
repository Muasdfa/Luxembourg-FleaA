import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Dimensions,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useListings } from "@/context/ListingsContext";
import { useSaved } from "@/context/SavedContext";
import { ListingCardGrid } from "@/components/ListingCardGrid";

const SIDE = 8;
const GAP  = 4;
const CARD_W = (Dimensions.get("window").width - SIDE * 2 - GAP) / 2;

export default function FavoritesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 0 : insets.top;
  const { listings } = useListings();
  const { savedIds } = useSaved();

  const savedListings = listings.filter((l) => savedIds.has(l.id) && l.active);

  const rows: (typeof savedListings)[] = [];
  for (let i = 0; i < savedListings.length; i += 2) {
    rows.push(savedListings.slice(i, i + 2));
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: topInset + 12,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.title, { color: colors.foreground }]}>Favorites</Text>
      </View>

      {savedListings.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="heart-outline" size={52} color={colors.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            No saved items yet
          </Text>
          <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
            Tap the heart on any listing to save it here
          </Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.gridContent}
        >
          {rows.map((row, ri) => (
            <View key={ri} style={styles.row}>
              <View style={styles.cell}>
                <ListingCardGrid listing={row[0]} />
              </View>
              {row[1] ? (
                <View style={styles.cell}>
                  <ListingCardGrid listing={row[1]} />
                </View>
              ) : (
                <View style={styles.cell} />
              )}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 24, fontFamily: "Inter_700Bold" },
  gridContent: { paddingTop: 8, paddingBottom: 110 },
  row: {
    flexDirection: "row",
    gap: GAP,
    marginHorizontal: SIDE,
    marginBottom: GAP,
  },
  cell: { width: CARD_W },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  emptySub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
});
