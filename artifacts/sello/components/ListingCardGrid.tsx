import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import { Dimensions, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { Listing, useListings } from "@/context/ListingsContext";
import { useSaved } from "@/context/SavedContext";
import { isSuspiciousPrice } from "@/lib/pricingSuggestions";

const GRID_GAP = 4;
const CARD_WIDTH = (Dimensions.get("window").width - GRID_GAP) / 2;

type Props = {
  listing: Listing;
  style?: any;
};

export function ListingCardGrid({ listing, style }: Props) {
  const colors = useColors();
  const router = useRouter();
  const { isSaved, toggleSave, getLikes, getViews } = useSaved();
  const { listings } = useListings();
  const hasImage = listing.images && listing.images.length > 0;
  const saved = isSaved(listing.id);
  const suspicious = isSuspiciousPrice(listing.price, listing.category, listings);

  const handleHeart = (e: any) => {
    e.stopPropagation?.();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleSave(listing.id, listing.likes ?? 0);
  };

  return (
    <Pressable
      style={({ pressed }) => [styles.card, { opacity: pressed ? 0.92 : 1, width: CARD_WIDTH }, style]}
      onPress={() => router.push(`/listing/${listing.id}` as any)}
    >
      {/* Image */}
      <View style={[styles.imageWrap, { backgroundColor: colors.muted }]}>
        {hasImage ? (
          <Image source={{ uri: listing.images[0] }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.noImage}>
            <Ionicons name="image-outline" size={30} color={colors.mutedForeground} />
          </View>
        )}

        {suspicious && (
          <View style={styles.scamBadge}>
            <Text style={styles.scamText}>⚠️ Very low</Text>
          </View>
        )}
      </View>

      <View style={styles.info}>
        <View style={styles.priceRow}>
          <Text style={[styles.price, { color: colors.foreground }]} numberOfLines={1}>
            {Math.round(listing.price).toLocaleString("de-DE")} €
          </Text>
          <Pressable style={styles.heartBtn} onPress={handleHeart} hitSlop={10}>
            <Ionicons
              name={saved ? "heart" : "heart-outline"}
              size={26}
              color={saved ? "#FF4060" : colors.foreground}
            />
          </Pressable>
        </View>
        <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>
          {listing.title}
        </Text>
        <View style={styles.shippingRow}>
          <Ionicons name="car-outline" size={14} color={colors.boost} />
          <Text style={[styles.shippingText, { color: colors.boost }]} numberOfLines={1}>
            Shipping available
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 0,
  },
  imageWrap: {
    width: "100%",
    aspectRatio: 1,
    overflow: "hidden",
    borderRadius: 7,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  noImage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scamBadge: {
    position: "absolute",
    bottom: 6,
    left: 6,
    backgroundColor: "rgba(239,68,68,0.88)",
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  scamText: { fontSize: 9, color: "#fff", fontFamily: "Inter_600SemiBold" },
  heartBtn: {
    width: 34,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    paddingTop: 8,
    paddingHorizontal: 8,
    paddingBottom: 18,
    gap: 3,
  },
  priceRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 },
  title: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    lineHeight: 19,
  },
  price: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    flexShrink: 0,
    letterSpacing: -0.3,
  },
  shippingRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  shippingText: { fontSize: 13, fontFamily: "Inter_600SemiBold", lineHeight: 17 },
});
