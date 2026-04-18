import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import { Dimensions, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { Listing, useListings } from "@/context/ListingsContext";
import { useSaved } from "@/context/SavedContext";
import { isSuspiciousPrice } from "@/lib/pricingSuggestions";

const CARD_GAP = 10;
const SIDE_PADDING = 10;
const CARD_WIDTH = (Dimensions.get("window").width - SIDE_PADDING * 2 - CARD_GAP) / 2;

type Props = {
  listing: Listing;
  style?: any;
};

export function ListingCardGrid({ listing, style }: Props) {
  const colors = useColors();
  const router = useRouter();
  const { isSaved, toggleSave } = useSaved();
  const { listings } = useListings();
  const hasImage = listing.images && listing.images.length > 0;
  const saved = isSaved(listing.id);
  const suspicious = isSuspiciousPrice(listing.price, listing.category, listings);

  const handleHeart = (e: any) => {
    e.stopPropagation?.();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleSave(listing.id, listing.likes ?? 0);
  };

  const price = `${Math.round(listing.price).toLocaleString("de-DE")} €`;

  return (
    <Pressable
      style={({ pressed }) => [styles.card, { opacity: pressed ? 0.9 : 1, width: CARD_WIDTH }, style]}
      onPress={() => router.push(`/listing/${listing.id}` as any)}
    >
      <View style={[styles.imageWrap, { backgroundColor: colors.muted }]}> 
        {hasImage ? (
          <Image source={{ uri: listing.images[0] }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.noImage}>
            <Ionicons name="image-outline" size={34} color="#A0A7AA" />
          </View>
        )}
        {listing.boosted && (
          <View style={styles.boostBadge}>
            <Text style={styles.boostText}>Featured</Text>
          </View>
        )}
        {suspicious && (
          <View style={styles.scamBadge}>
            <Text style={styles.scamText}>Very low</Text>
          </View>
        )}
      </View>

      <View style={styles.info}>
        <View style={styles.priceRow}>
          <Text style={styles.price} numberOfLines={1}>{price}</Text>
          <Pressable style={styles.heartBtn} onPress={handleHeart} hitSlop={10}>
            <Ionicons name={saved ? "heart" : "heart-outline"} size={25} color={saved ? "#8A2F7B" : "#1F2A2D"} />
          </Pressable>
        </View>
        <Text style={styles.title} numberOfLines={1}>{listing.title}</Text>
        <View style={styles.shippingRow}>
          <Ionicons name="car-outline" size={14} color="#7B2E72" />
          <Text style={styles.shippingText} numberOfLines={1}>Shipping available</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 24,
  },
  imageWrap: {
    width: "100%",
    aspectRatio: 1,
    overflow: "hidden",
    borderRadius: 6,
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
  boostBadge: {
    position: "absolute",
    top: 7,
    left: 7,
    borderRadius: 10,
    backgroundColor: "rgba(91,201,132,0.95)",
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  boostText: {
    fontSize: 10,
    color: "#fff",
    fontFamily: "Inter_700Bold",
  },
  scamBadge: {
    position: "absolute",
    bottom: 7,
    left: 7,
    backgroundColor: "rgba(239,68,68,0.9)",
    borderRadius: 7,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  scamText: { fontSize: 9, color: "#fff", fontFamily: "Inter_600SemiBold" },
  info: {
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  priceRow: {
    minHeight: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  price: {
    flex: 1,
    color: "#1E2B2D",
    fontSize: 21,
    lineHeight: 25,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.3,
  },
  heartBtn: {
    width: 31,
    height: 31,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: "#263436",
    fontSize: 15,
    lineHeight: 20,
    fontFamily: "Inter_400Regular",
    letterSpacing: 0.1,
  },
  shippingRow: {
    marginTop: 7,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  shippingText: {
    color: "#7B2E72",
    fontSize: 13,
    lineHeight: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
