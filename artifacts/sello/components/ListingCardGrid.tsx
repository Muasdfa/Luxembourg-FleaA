import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import { Dimensions, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { Listing, useListings } from "@/context/ListingsContext";
import { useSaved } from "@/context/SavedContext";
import { isSuspiciousPrice, getDealScore } from "@/lib/pricingSuggestions";

const CARD_WIDTH = (Dimensions.get("window").width - 40) / 2;

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return `${Math.floor(days / 7)}w`;
}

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
  const dealScore = getDealScore(listing.price, listing.category, listings);
  const likes = getLikes(listing.id, listing.likes ?? 0);
  const views = getViews(listing.id, listing.views ?? 0);

  const handleHeart = (e: any) => {
    e.stopPropagation?.();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleSave(listing.id, listing.likes ?? 0);
  };

  const fmtCount = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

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

      {/* Info */}
      <View style={styles.info}>
        {/* Title — bigger, bold */}
        <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={2}>
          {listing.title}
        </Text>

        {/* Price + Deal Score */}
        <View style={styles.priceRow}>
          <Text style={[styles.price, { color: colors.primary }]} numberOfLines={1}>
            €{listing.price.toLocaleString()}
          </Text>
          {dealScore && (() => {
            const isGreat = dealScore.label === "Great Deal";
            const isFair  = dealScore.label === "Fair Price";
            const isOver  = dealScore.label === "Overpriced";
            const DIM = "rgba(255,255,255,0.18)";
            return (
              <View style={styles.dealChip}>
                <View style={[styles.dealBar, { backgroundColor: isGreat ? "#10B981" : isFair ? "#10B981" : isOver ? "#EF4444" : DIM }]} />
                <View style={[styles.dealBar, { backgroundColor: isGreat ? "#10B981" : isFair ? "#10B981" : DIM }]} />
                <View style={[styles.dealBar, { backgroundColor: isGreat ? "#10B981" : isFair ? "#F59E0B" : DIM }]} />
                <View style={[styles.dealBar, { backgroundColor: isGreat ? "#10B981" : DIM }]} />
              </View>
            );
          })()}
        </View>

        {/* Bottom row: seller name left | stats right */}
        <View style={styles.bottomRow}>
          <View style={styles.sellerRow}>
            {listing.sellerAvatar ? (
              <Image
                source={{ uri: listing.sellerAvatar }}
                style={[styles.sellerDot, { overflow: "hidden" }]}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.sellerDot, { backgroundColor: colors.primary + "55" }]}>
                <Text style={[styles.sellerInitial, { color: colors.primary }]}>
                  {(listing.sellerName ?? "?").charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            <Text style={[styles.sellerName, { color: colors.mutedForeground }]} numberOfLines={1}>
              {listing.sellerName ?? "Seller"}
            </Text>
          </View>

          <View style={styles.statsRow}>
            {views > 0 && (
              <View style={styles.stat}>
                <Ionicons name="eye-outline" size={10} color={colors.mutedForeground} />
                <Text style={[styles.statText, { color: colors.mutedForeground }]}>{fmtCount(views)}</Text>
              </View>
            )}
            {likes > 0 && (
              <View style={styles.stat}>
                <Ionicons name="heart" size={10} color="#FF4060" />
                <Text style={[styles.statText, { color: colors.mutedForeground }]}>{fmtCount(likes)}</Text>
              </View>
            )}
            <Text style={[styles.timeText, { color: colors.mutedForeground }]}>
              {timeAgo(listing.createdAt)}
            </Text>
          </View>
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
  priceRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  dealChip: { flexDirection: "row", gap: 2, alignItems: "center", backgroundColor: "rgba(0,0,0,0.65)", paddingHorizontal: 6, paddingVertical: 5, borderRadius: 10 },
  dealBar: { width: 5, height: 8, borderRadius: 2 },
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
    paddingTop: 7,
    paddingHorizontal: 2,
    paddingBottom: 10,
    gap: 3,
  },
  title: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    lineHeight: 19,
  },
  price: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
    gap: 4,
  },
  sellerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flex: 1,
    minWidth: 0,
  },
  sellerDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  sellerInitial: {
    fontSize: 9,
    fontFamily: "Inter_700Bold",
  },
  sellerName: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flexShrink: 0,
  },
  stat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  statText: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
  },
  timeText: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
  },
});
