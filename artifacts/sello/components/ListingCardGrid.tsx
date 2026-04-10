import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import { Dimensions, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { Listing } from "@/context/ListingsContext";
import { useSaved } from "@/context/SavedContext";

const CARD_WIDTH = (Dimensions.get("window").width - 40) / 2;

type Props = {
  listing: Listing;
  style?: any;
};

export function ListingCardGrid({ listing, style }: Props) {
  const colors = useColors();
  const router = useRouter();
  const { isSaved, toggleSave, getLikes, getViews } = useSaved();
  const hasImage = listing.images && listing.images.length > 0;
  const saved = isSaved(listing.id);
  const likes = getLikes(listing.id, listing.likes ?? 0);
  const views = getViews(listing.id, listing.views ?? 0);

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
      {/* Image — portrait 3:4 ratio like Vinted */}
      <View style={[styles.imageWrap, { backgroundColor: colors.muted }]}>
        {hasImage ? (
          <Image source={{ uri: listing.images[0] }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.noImage}>
            <Ionicons name="image-outline" size={30} color={colors.mutedForeground} />
          </View>
        )}

        {/* Boost badge */}
        {listing.boosted && (
          <View style={[styles.boostBadge, { backgroundColor: colors.boost }]}>
            <Text style={styles.boostText}>⚡</Text>
          </View>
        )}

        {/* Heart button */}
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

      {/* Info */}
      <View style={styles.info}>
        <Text style={[styles.price, { color: colors.foreground }]} numberOfLines={1}>
          €{listing.price.toLocaleString()}
        </Text>
        <Text style={[styles.title, { color: colors.mutedForeground }]} numberOfLines={1}>
          {listing.title}
        </Text>
        {(likes > 0 || views > 0) && (
          <View style={styles.likesRow}>
            {likes > 0 && (
              <>
                <Ionicons name="heart" size={10} color={colors.mutedForeground} />
                <Text style={[styles.likesText, { color: colors.mutedForeground }]}>{likes}</Text>
              </>
            )}
            {views > 0 && (
              <>
                <Ionicons name="eye-outline" size={10} color={colors.mutedForeground} />
                <Text style={[styles.likesText, { color: colors.mutedForeground }]}>{views >= 1000 ? `${(views / 1000).toFixed(1)}k` : views}</Text>
              </>
            )}
          </View>
        )}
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
    paddingTop: 6,
    paddingHorizontal: 4,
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
  likesRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  likesText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
});
