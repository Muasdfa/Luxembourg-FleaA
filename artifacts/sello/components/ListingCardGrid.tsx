import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { Listing } from "@/context/ListingsContext";
import { useSaved } from "@/context/SavedContext";

type Props = {
  listing: Listing;
  style?: any;
};

export function ListingCardGrid({ listing, style }: Props) {
  const colors = useColors();
  const router = useRouter();
  const { isSaved, toggleSave } = useSaved();
  const hasImage = listing.images && listing.images.length > 0;
  const saved = isSaved(listing.id);

  const handleHeart = (e: any) => {
    e.stopPropagation?.();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleSave(listing.id, listing.likes ?? 0);
  };

  return (
    <Pressable
      style={({ pressed }) => [styles.card, { opacity: pressed ? 0.92 : 1 }, style]}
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
        {listing.status === "sold" && (
          <View style={styles.soldOverlay}>
            <Text style={styles.soldText}>SOLD</Text>
          </View>
        )}
        {listing.status === "reserved" && (
          <View style={[styles.reservedBadge]}>
            <Text style={styles.reservedText}>Reserved</Text>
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
              size={22}
              color={saved ? "#FF4060" : colors.mutedForeground}
            />
          </Pressable>
        </View>
        <Text style={[styles.title, { color: colors.mutedForeground }]} numberOfLines={2}>
          {listing.title}
        </Text>
        <View style={styles.shippingRow}>
          <Ionicons
            name={listing.sellerVerified ? "shield-checkmark-outline" : "location-outline"}
            size={13}
            color="#00A693"
          />
          <Text style={styles.shippingText} numberOfLines={1}>
            {listing.sellerVerified ? "Verified Seller" : "Meet locally"}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: "transparent",
  },
  imageWrap: {
    width: "100%",
    aspectRatio: 1,
    overflow: "hidden",
    borderRadius: 8,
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
  info: {
    paddingTop: 7,
    paddingHorizontal: 2,
    paddingBottom: 12,
    gap: 2,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  price: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  heartBtn: {
    padding: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 17,
  },
  shippingRow: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 2 },
  shippingText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    lineHeight: 16,
    color: "#00A693",
  },
  soldOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.52)",
    alignItems: "center",
    justifyContent: "center",
  },
  soldText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    letterSpacing: 2,
  },
  reservedBadge: {
    position: "absolute",
    bottom: 6,
    left: 6,
    backgroundColor: "#F59E0B",
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  reservedText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
});
