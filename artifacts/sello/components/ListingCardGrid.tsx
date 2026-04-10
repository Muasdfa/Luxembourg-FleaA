import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { Listing } from "@/context/ListingsContext";

type Props = {
  listing: Listing;
};

export function ListingCardGrid({ listing }: Props) {
  const colors = useColors();
  const router = useRouter();
  const hasImage = listing.images && listing.images.length > 0;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        { opacity: pressed ? 0.93 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
      ]}
      onPress={() => router.push(`/listing/${listing.id}` as any)}
    >
      <View style={[styles.imageWrap, { backgroundColor: colors.muted }]}>
        {hasImage ? (
          <Image source={{ uri: listing.images[0] }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.noImage}>
            <Ionicons name="image-outline" size={28} color={colors.mutedForeground} />
          </View>
        )}
        {listing.boosted && (
          <View style={[styles.boostBadge, { backgroundColor: colors.boost }]}>
            <Text style={[styles.boostText, { color: colors.boostForeground }]}>⚡</Text>
          </View>
        )}
      </View>
      <View style={styles.info}>
        <Text style={[styles.price, { color: colors.text }]}>€{listing.price.toLocaleString()}</Text>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>{listing.title}</Text>
        <View style={styles.meta}>
          <Ionicons name="location-outline" size={10} color={colors.mutedForeground} />
          <Text style={[styles.metaText, { color: colors.mutedForeground }]} numberOfLines={1}>
            {listing.location}
          </Text>
          {listing.sellerVerified && (
            <View style={[styles.verifiedDot, { backgroundColor: colors.verified }]} />
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    margin: 3,
  },
  imageWrap: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 10,
    overflow: "hidden",
    position: "relative",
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
    top: 5,
    right: 5,
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  boostText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
  },
  info: {
    paddingTop: 5,
    paddingHorizontal: 2,
    gap: 2,
  },
  price: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },
  title: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 16,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  metaText: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  verifiedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
