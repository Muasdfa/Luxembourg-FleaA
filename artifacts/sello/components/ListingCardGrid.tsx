import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Dimensions, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { Listing } from "@/context/ListingsContext";

const CARD_WIDTH = (Dimensions.get("window").width - 32) / 2;

type Props = {
  listing: Listing;
  style?: any;
};

export function ListingCardGrid({ listing, style }: Props) {
  const colors = useColors();
  const router = useRouter();
  const hasImage = listing.images && listing.images.length > 0;

  return (
    <Pressable
      style={({ pressed }) => [styles.card, { opacity: pressed ? 0.92 : 1, width: CARD_WIDTH }, style]}
      onPress={() => router.push(`/listing/${listing.id}` as any)}
    >
      {/* Image — portrait 3:4 ratio like Vinted */}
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
      </View>

      {/* Info */}
      <View style={styles.info}>
        <Text style={[styles.price, { color: colors.foreground }]} numberOfLines={1}>
          €{listing.price.toLocaleString()}
        </Text>
        <Text style={[styles.title, { color: colors.mutedForeground }]} numberOfLines={1}>
          {listing.title}
        </Text>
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
    aspectRatio: 3 / 4,
    overflow: "hidden",
    borderRadius: 12,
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
    right: 6,
    borderRadius: 5,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  boostText: {
    fontSize: 10,
    color: "#fff",
  },
  info: {
    paddingTop: 6,
    paddingHorizontal: 8,
    paddingBottom: 10,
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
});
