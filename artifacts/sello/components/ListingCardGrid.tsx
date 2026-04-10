import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { Listing } from "@/context/ListingsContext";
import { VerifiedBadge } from "./VerifiedBadge";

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
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderRadius: colors.radius,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
      onPress={() => router.push(`/listing/${listing.id}` as any)}
    >
      <View style={[styles.imageContainer, { backgroundColor: colors.muted, borderRadius: colors.radius - 2 }]}>
        {hasImage ? (
          <Image source={{ uri: listing.images[0] }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.noImage}>
            <Ionicons name="image-outline" size={32} color={colors.mutedForeground} />
          </View>
        )}
      </View>

      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={2}>
          {listing.title}
        </Text>
        <Text style={[styles.price, { color: colors.primary }]}>€{listing.price.toLocaleString()}</Text>
        <View style={styles.footer}>
          <Text style={[styles.location, { color: colors.mutedForeground }]} numberOfLines={1}>
            {listing.location}
          </Text>
          {listing.sellerVerified && <VerifiedBadge size="sm" />}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    margin: 4,
    borderWidth: 1,
    overflow: "hidden",
  },
  imageContainer: {
    height: 130,
    overflow: "hidden",
  },
  image: { width: "100%", height: "100%" },
  noImage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    padding: 8,
    gap: 3,
  },
  title: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    lineHeight: 17,
  },
  price: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  location: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
});
