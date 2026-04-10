import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { Listing } from "@/context/ListingsContext";
import { VerifiedBadge } from "./VerifiedBadge";

type Props = {
  listing: Listing;
  compact?: boolean;
};

export function ListingCard({ listing, compact }: Props) {
  const colors = useColors();
  const router = useRouter();
  const hasImage = listing.images && listing.images.length > 0;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderRadius: colors.radius,
          opacity: pressed ? 0.9 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        compact && styles.compact,
      ]}
      onPress={() => router.push(`/listing/${listing.id}` as any)}
    >
      <View
        style={[
          styles.imageContainer,
          { backgroundColor: colors.muted, borderRadius: colors.radius - 2 },
          compact && styles.compactImage,
        ]}
      >
        {hasImage ? (
          <Image source={{ uri: listing.images[0] }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.noImagePlaceholder}>
            <Ionicons name="image-outline" size={compact ? 24 : 36} color={colors.mutedForeground} />
          </View>
        )}
        <View style={[styles.categoryBadge, { backgroundColor: colors.primary }]}>
          <Text style={[styles.categoryText, { color: colors.primaryForeground }]}>
            {listing.category.replace(/_/g, " ")}
          </Text>
        </View>
      </View>

      <View style={[styles.content, compact && styles.compactContent]}>
        <Text
          style={[styles.title, { color: colors.foreground }, compact && { fontSize: 13 }]}
          numberOfLines={2}
        >
          {listing.title}
        </Text>

        <Text style={[styles.price, { color: colors.primary }]}>
          €{listing.price.toLocaleString()}
        </Text>

        <View style={styles.footer}>
          <View style={styles.sellerRow}>
            <Ionicons name="location-outline" size={12} color={colors.mutedForeground} />
            <Text style={[styles.meta, { color: colors.mutedForeground }]} numberOfLines={1}>
              {listing.location}
            </Text>
          </View>
          {listing.sellerVerified && <VerifiedBadge size="sm" />}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    overflow: "hidden",
    width: 180,
    marginRight: 12,
  },
  compact: {
    width: 150,
  },
  imageContainer: {
    height: 140,
    overflow: "hidden",
    position: "relative",
  },
  compactImage: {
    height: 110,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  noImagePlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  categoryText: {
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    textTransform: "capitalize",
  },
  content: {
    padding: 10,
    gap: 4,
  },
  compactContent: {
    padding: 8,
  },
  title: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    lineHeight: 18,
  },
  price: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sellerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    flex: 1,
  },
  meta: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
});
