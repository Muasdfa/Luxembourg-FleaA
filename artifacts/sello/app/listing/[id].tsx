import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/context/ChatContext";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import { useListings } from "@/context/ListingsContext";
import { useSaved } from "@/context/SavedContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getDealScore } from "@/lib/pricingSuggestions";

const { width } = Dimensions.get("window");

const CITY_COORDS: Record<string, [number, number]> = {
  "luxembourg city": [49.6116, 6.1319],
  "luxembourg": [49.6116, 6.1319],
  "esch-sur-alzette": [49.4950, 5.9806],
  "esch sur alzette": [49.4950, 5.9806],
  "differdange": [49.5231, 5.8903],
  "dudelange": [49.4803, 6.0872],
  "ettelbruck": [49.8478, 6.1036],
  "diekirch": [49.8672, 6.1597],
  "wiltz": [49.9661, 5.9333],
  "echternach": [49.8119, 6.4214],
  "remich": [49.5447, 6.3664],
  "grevenmacher": [49.6783, 6.4400],
  "mersch": [49.7483, 6.1047],
  "clervaux": [50.0547, 6.0289],
  "vianden": [49.9336, 6.2025],
  "bettembourg": [49.5183, 6.1022],
  "mondorf-les-bains": [49.5044, 6.2875],
  "rodange": [49.5481, 5.8394],
  "petange": [49.5558, 5.8794],
  "pétange": [49.5558, 5.8794],
  "hesperange": [49.5717, 6.1647],
  "bertrange": [49.6133, 6.0794],
  "strassen": [49.6117, 6.0817],
  "mamer": [49.6256, 6.0206],
};

function getCityCoords(location: string): [number, number] {
  const key = location.toLowerCase().trim();
  return CITY_COORDS[key] ?? [49.6116, 6.1319]; // default to Luxembourg City
}

function staticMapUrl(lat: number, lon: number, w: number): string {
  const px = Math.min(Math.round(w), 640);
  const py = 180;
  // Yandex Static Maps (free, CORS-friendly)
  return `https://static-maps.yandex.ru/1.x/?ll=${lon},${lat}&z=14&size=${px},${py}&l=map&pt=${lon},${lat},pm2rdl`;
}

function timeAgo(iso: string): string {
  const secs = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (secs < 60) return "just now";
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

export default function ListingDetailScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getListing, listings: allListings, deleteListing } = useListings();
  const { user } = useAuth();
  const { getOrCreateConversation } = useChat();
  const { isSaved, toggleSave, getLikes, getViews, incrementViews } = useSaved();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [imgIndex, setImgIndex] = useState(0);

  const listing = getListing(id);

  useEffect(() => {
    if (listing) {
      incrementViews(listing.id, listing.views ?? 0);
      // Track viewed category for "For You" personalization
      AsyncStorage.getItem("sello_viewed_cats").then((raw) => {
        const prev: string[] = raw ? JSON.parse(raw) : [];
        if (!prev.includes(listing.category)) {
          AsyncStorage.setItem("sello_viewed_cats", JSON.stringify([listing.category, ...prev].slice(0, 10)));
        }
      }).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listing?.id]);

  if (!listing) {
    return (
      <View style={[styles.notFound, { backgroundColor: colors.background }]}>
        <Text style={[styles.notFoundText, { color: colors.foreground }]}>Listing not found</Text>
      </View>
    );
  }

  const isOwnListing = user?.id === listing.sellerId;
  const isAdmin = !!user?.isAdmin;

  const handleAdminDelete = () => {
    Alert.alert(
      "Delete Listing",
      `Are you sure you want to delete "${listing.title}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteListing(listing.id);
              router.back();
            } catch {
              Alert.alert("Error", "Failed to delete listing. Please try again.");
            }
          },
        },
      ]
    );
  };
  const saved = isSaved(listing.id);
  const likeCount = getLikes(listing.id, listing.likes ?? 0);
  const viewCount = getViews(listing.id, listing.views ?? 0);

  const handleSave = () => {
    if (!user) { router.push("/auth"); return; }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleSave(listing.id, listing.likes ?? 0);
  };

  const handleContact = async () => {
    if (!user) { router.push("/auth"); return; }
    if (isOwnListing) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const conv = await getOrCreateConversation(
      listing.id, listing.title, listing.price,
      user.id, user.name, listing.sellerId, listing.sellerName
    );
    router.push(`/chat/${conv.id}` as any);
  };

  const condColors: Record<string, string> = {
    new: colors.success, like_new: colors.success, good: colors.warning,
    fair: colors.warning, poor: colors.mutedForeground,
  };
  const condLabels: Record<string, string> = {
    new: t.conditionNew, like_new: t.conditionLikeNew, good: t.conditionGood,
    fair: t.conditionFair, poor: t.conditionPoor,
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Back button */}
      <Pressable
        style={[styles.backBtn, { top: insets.top + 8, backgroundColor: colors.card }]}
        onPress={() => router.back()}
      >
        <Ionicons name="arrow-back" size={22} color={colors.foreground} />
      </Pressable>

      {/* Save heart button */}
      {!isOwnListing && (
        <Pressable
          style={[styles.heartBtn, { top: insets.top + 8, backgroundColor: colors.card, right: isAdmin ? 64 : 16 }]}
          onPress={handleSave}
        >
          <Ionicons name={saved ? "heart" : "heart-outline"} size={22} color={saved ? "#FF4060" : colors.foreground} />
        </Pressable>
      )}

      {/* Admin trash button — visible on any listing */}
      {isAdmin && (
        <Pressable
          style={[styles.heartBtn, { top: insets.top + 8, right: 16, backgroundColor: "#FEE2E2" }]}
          onPress={handleAdminDelete}
        >
          <Ionicons name="trash-outline" size={20} color="#EF4444" />
        </Pressable>
      )}

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Image carousel */}
        <View style={[styles.imageArea, { marginTop: insets.top }]}>
          {listing.images.length > 0 ? (
            <>
              <FlatList
                data={listing.images}
                keyExtractor={(_, i) => i.toString()}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => {
                  setImgIndex(Math.round(e.nativeEvent.contentOffset.x / width));
                }}
                renderItem={({ item }) => (
                  <Image source={{ uri: item }} style={{ width, height: 420 }} resizeMode="cover" />
                )}
              />
              {listing.images.length > 1 && (
                <View style={styles.dots}>
                  {listing.images.map((_, i) => (
                    <View
                      key={i}
                      style={[styles.dot, { backgroundColor: i === imgIndex ? colors.primary : colors.border }]}
                    />
                  ))}
                </View>
              )}
              <View style={[styles.imageCount, { backgroundColor: "rgba(0,0,0,0.5)" }]}>
                <Text style={styles.imageCountText}>{imgIndex + 1}/{listing.images.length}</Text>
              </View>
            </>
          ) : (
            <View style={[styles.noImage, { backgroundColor: colors.muted }]}>
              <Ionicons name="image-outline" size={64} color={colors.mutedForeground} />
            </View>
          )}
        </View>

        {/* Content */}
        <View style={styles.content}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: colors.foreground }]}>{listing.title}</Text>
            <View style={[styles.condBadge, { backgroundColor: condColors[listing.condition] + "20" }]}>
              <Text style={[styles.condText, { color: condColors[listing.condition] }]}>
                {condLabels[listing.condition]}
              </Text>
            </View>
          </View>

          {(() => {
            const deal = getDealScore(listing.price, listing.category, allListings);
            const isGreat = deal?.label === "Great Deal";
            const isFair = deal?.label === "Fair Price";
            const isOver = deal?.label === "Overpriced";
            const DIM = "rgba(255,255,255,0.18)";
            return (
              <View style={styles.priceRow}>
                <Text style={[styles.price, { color: colors.primary }]}>€{listing.price.toLocaleString()}</Text>
                {deal && (
                  <View style={styles.dealBadge}>
                    <View style={styles.dealBars}>
                      <View style={[styles.dealBar, { backgroundColor: isGreat ? "#10B981" : isFair ? "#10B981" : isOver ? "#EF4444" : DIM }]} />
                      <View style={[styles.dealBar, { backgroundColor: isGreat ? "#10B981" : isFair ? "#10B981" : DIM }]} />
                      <View style={[styles.dealBar, { backgroundColor: isGreat ? "#10B981" : isFair ? "#F59E0B" : DIM }]} />
                      <View style={[styles.dealBar, { backgroundColor: isGreat ? "#10B981" : DIM }]} />
                    </View>
                    <Text style={styles.dealLabel}>{deal.label}</Text>
                  </View>
                )}
              </View>
            );
          })()}

          {/* Cash only note */}
          <View style={[styles.cashNote, { backgroundColor: colors.warning + "15", borderColor: colors.warning + "30", borderRadius: colors.radius }]}>
            <Ionicons name="cash-outline" size={16} color={colors.warning} />
            <Text style={[styles.cashText, { color: colors.warning }]}>{t.cashOnly} — {t.meetInPerson}</Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {/* Seller — tappable */}
          <Pressable
            style={({ pressed }) => [styles.sellerRow, { opacity: pressed ? 0.75 : 1, backgroundColor: colors.muted, borderRadius: 12, padding: 12 }]}
            onPress={() => router.push(`/seller/${listing.sellerId}` as any)}
          >
            <View style={[styles.sellerAvatar, { backgroundColor: colors.primary }]}>
              {(() => {
                const avatarUri = listing.sellerId === user?.id ? (user?.avatar ?? listing.sellerAvatar) : listing.sellerAvatar;
                return avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={styles.sellerAvatarImg} />
                ) : (
                  <Text style={[styles.sellerAvatarText, { color: colors.primaryForeground }]}>
                    {listing.sellerName.charAt(0).toUpperCase()}
                  </Text>
                );
              })()}
            </View>
            <View style={styles.sellerInfo}>
              <View style={styles.sellerNameRow}>
                <Text style={[styles.sellerName, { color: colors.foreground }]}>{listing.sellerName}</Text>
                {listing.sellerVerified && <VerifiedBadge size="sm" />}
              </View>
              <Text style={[styles.sellerMeta, { color: colors.mutedForeground }]}>
                View seller profile & reviews
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
          </Pressable>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {/* Category */}
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Category</Text>
            <View style={[styles.catTag, { backgroundColor: colors.secondary, borderRadius: 8 }]}>
              <Text style={[styles.catText, { color: colors.foreground }]}>{listing.category.replace(/_/g, " ")}</Text>
            </View>
          </View>

          {/* Description */}
          {listing.description ? (
            <>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <Text style={[styles.descLabel, { color: colors.mutedForeground }]}>Description</Text>
              <Text style={[styles.description, { color: colors.foreground }]}>{listing.description}</Text>
            </>
          ) : null}

          {/* Category details / specs */}
          {listing.details && Object.keys(listing.details).length > 0 ? (
            <>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <Text style={[styles.descLabel, { color: colors.mutedForeground }]}>Specifications</Text>
              <View style={styles.specsGrid}>
                {Object.entries(listing.details as Record<string, string>).map(([key, value]) => {
                  const label = key
                    .replace(/([A-Z])/g, " $1")
                    .replace(/_/g, " ")
                    .replace(/^./, (s) => s.toUpperCase())
                    .trim();
                  return (
                    <View key={key} style={[styles.specRow, { borderColor: colors.border }]}>
                      <Text style={[styles.specKey, { color: colors.mutedForeground }]}>{label}</Text>
                      <Text style={[styles.specVal, { color: colors.foreground }]}>{value}</Text>
                    </View>
                  );
                })}
              </View>
            </>
          ) : null}

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {/* Location map — tap to open Google Maps */}
          {(() => {
            const [lat, lon] = getCityCoords(listing.location);
            const mapW = width - 40;
            return (
              <Pressable
                style={[styles.mapCard, { backgroundColor: colors.muted, borderColor: colors.border }]}
                onPress={() => {
                  const query = encodeURIComponent(listing.location + ", Luxembourg");
                  Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
                }}
              >
                <View style={styles.mapHeader}>
                  <Ionicons name="location-sharp" size={15} color={colors.primary} />
                  <Text style={[styles.mapLabel, { color: colors.foreground }]}>{listing.location}</Text>
                  <Text style={[styles.mapSub, { color: colors.mutedForeground }]}>Luxembourg</Text>
                  <View style={styles.mapOpenBtn}>
                    <Ionicons name="open-outline" size={12} color={colors.primary} />
                    <Text style={[styles.mapOpenText, { color: colors.primary }]}>Open Maps</Text>
                  </View>
                </View>
                <Image
                  source={{ uri: staticMapUrl(lat, lon, mapW) }}
                  style={[styles.mapImg, { width: mapW }]}
                  resizeMode="cover"
                />
              </Pressable>
            );
          })()}

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Ionicons name="heart" size={14} color={colors.mutedForeground} />
              <Text style={[styles.statText, { color: colors.mutedForeground }]}>{likeCount.toLocaleString()} likes</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="eye-outline" size={14} color={colors.mutedForeground} />
              <Text style={[styles.statText, { color: colors.mutedForeground }]}>{viewCount.toLocaleString()} views</Text>
            </View>
            <Text style={[styles.date, { color: colors.mutedForeground }]}>
              Posted {timeAgo(listing.createdAt)}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Bottom CTA */}
      <View style={[styles.cta, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: insets.bottom + 8 }]}>
        {isOwnListing ? (
          <View style={styles.ownerActions}>
            <Pressable
              style={({ pressed }) => [
                styles.editBtn,
                { backgroundColor: colors.secondary, borderRadius: colors.radius, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
              ]}
              onPress={() => router.push(`/listing/edit/${listing.id}` as any)}
            >
              <Ionicons name="pencil-outline" size={18} color={colors.foreground} />
              <Text style={[styles.editBtnText, { color: colors.foreground }]}>Edit</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.boostBtn,
                { backgroundColor: colors.boost, borderRadius: colors.radius, opacity: pressed ? 0.85 : 1 },
              ]}
              onPress={() => router.push(`/boost/${listing.id}` as any)}
            >
              <Ionicons name="rocket-outline" size={18} color={colors.boostForeground} />
              <Text style={[styles.boostBtnText, { color: colors.boostForeground }]}>Boost — €2.99</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable
            style={({ pressed }) => [
              styles.contactBtn,
              { backgroundColor: colors.primary, borderRadius: colors.radius, opacity: pressed ? 0.85 : 1 },
            ]}
            onPress={handleContact}
          >
            <Ionicons name="chatbubble-outline" size={20} color={colors.primaryForeground} />
            <Text style={[styles.contactText, { color: colors.primaryForeground }]}>
              {user ? "Contact Seller" : "Login to Contact"}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  notFound: { flex: 1, alignItems: "center", justifyContent: "center" },
  notFoundText: { fontSize: 16, fontFamily: "Inter_400Regular" },
  backBtn: { position: "absolute", left: 16, zIndex: 10, width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  heartBtn: { position: "absolute", right: 16, zIndex: 10, width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  statsRow: { flexDirection: "row", alignItems: "center", gap: 12, flexWrap: "wrap" },
  statItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  statText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  imageArea: { height: 420, backgroundColor: "#eee" },
  noImage: { height: 420, alignItems: "center", justifyContent: "center" },
  dots: { position: "absolute", bottom: 12, left: 0, right: 0, flexDirection: "row", justifyContent: "center", gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  imageCount: { position: "absolute", bottom: 12, right: 12, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3 },
  imageCountText: { color: "#fff", fontSize: 12, fontFamily: "Inter_500Medium" },
  content: { padding: 20, gap: 12 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  title: { flex: 1, fontSize: 22, fontFamily: "Inter_700Bold", lineHeight: 28 },
  condBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginTop: 2 },
  condText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  priceRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  price: { fontSize: 28, fontFamily: "Inter_700Bold" },
  dealBadge: { flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 20, backgroundColor: "rgba(0,0,0,0.72)" },
  dealBars: { flexDirection: "row", gap: 3, alignItems: "center" },
  dealBar: { width: 7, height: 11, borderRadius: 2.5 },
  dealLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#fff" },
  cashNote: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderWidth: 1 },
  cashText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium" },
  divider: { height: 1 },
  sellerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  sellerAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  sellerAvatarImg: { width: 44, height: 44, borderRadius: 22 },
  sellerAvatarText: { fontSize: 18, fontFamily: "Inter_700Bold" },
  sellerInfo: { flex: 1 },
  sellerNameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  sellerName: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  sellerMeta: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  infoRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  infoLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  catTag: { paddingHorizontal: 10, paddingVertical: 4 },
  catText: { fontSize: 13, fontFamily: "Inter_500Medium", textTransform: "capitalize" },
  descLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 },
  description: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 22 },
  specsGrid: { gap: 0 },
  specRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  specKey: { fontSize: 13, fontFamily: "Inter_400Regular" },
  specVal: { fontSize: 13, fontFamily: "Inter_600SemiBold", textAlign: "right", flex: 1, marginLeft: 16 },
  date: { fontSize: 12, fontFamily: "Inter_400Regular" },
  mapCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  mapHeader: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 10 },
  mapLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", flex: 1 },
  mapSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  mapOpenBtn: { flexDirection: "row", alignItems: "center", gap: 3 },
  mapOpenText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  mapImg: { height: 180, backgroundColor: "#e8edf0" },
  cta: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 16, borderTopWidth: 1 },
  contactBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 15, gap: 8 },
  contactText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  ownerActions: { flexDirection: "row", gap: 12 },
  editBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 15, paddingHorizontal: 24, gap: 7, borderWidth: 1 },
  editBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  boostBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 15, gap: 7 },
  boostBtnText: { fontSize: 15, fontFamily: "Inter_700Bold" },
});
