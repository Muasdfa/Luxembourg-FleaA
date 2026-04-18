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

        {listing.boosted && (
          <View style={[styles.boostBadge, { backgroundColor: colors.boost }]}>
            <Text style={styles.boostText}>⚡</Text>
          </View>
        )}

        {suspicious && (
          <View style={styles.scamBadge}>
            <Text style={styles.scamText}>⚠️ Very low</Text>
          </View>
        )}

        <Pressable
          style={[styles.heartBtn, { backgroundColor: "rgba(0,0,0,0.28)" }]}
          onPress={handleHeart}
          hitSlop={8}
        >
          <Ionicons
            name={saved ? "heart" : "heart-outline"}
            size={16}
            color={saved ? "#FF4060" : "#fff"}
          />
        </Pressable>
      </View>

      <View style={styles.info}>
        <View style={styles.metaRow}>
          <Text style={[styles.price, { color: colors.foreground }]} numberOfLines={1}>
            €{listing.price.toLocaleString()}
          </Text>
          <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>
            {listing.title}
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
  boostBadge: {
    position: "absolute",
    top: 6,
    left: 6,
    borderRadius: 50,
    width: 26,
    height: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  boostText: {
    fontSize: 10,
    color: "#fff",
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
    position: "absolute",
    top: 6,
    right: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    paddingTop: 5,
    paddingHorizontal: 4,
    paddingBottom: 8,
  },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  title: {
    flex: 1,
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    lineHeight: 16,
  },
  price: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
    flexShrink: 0,
  },
});
