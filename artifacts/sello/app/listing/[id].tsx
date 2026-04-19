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
  Modal,
  Pressable,
  ScrollView,
  Share,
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
import { useListings, ListingStatus } from "@/context/ListingsContext";
import { useSaved } from "@/context/SavedContext";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STATUS_CONFIG: Record<ListingStatus, { label: string; color: string; bg: string }> = {
  active:   { label: "Active",   color: "#10B981", bg: "#10B98118" },
  reserved: { label: "Reserved", color: "#F59E0B", bg: "#F59E0B18" },
  sold:     { label: "Sold",     color: "#6366F1", bg: "#6366F118" },
};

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
  return CITY_COORDS[key] ?? [49.6116, 6.1319];
}

function staticMapUrl(lat: number, lon: number, w: number): string {
  const px = Math.min(Math.round(w), 640);
  return `https://staticmap.openstreetmap.de/staticmap.php?center=${lat},${lon}&zoom=14&size=${px}x160&markers=${lat},${lon},red-pushpin`;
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

const condLabels: Record<string, string> = {
  new: "New",
  like_new: "Like new",
  good: "Good condition",
  fair: "Fair condition",
  poor: "Poor condition",
};

const catLabels: Record<string, string> = {
  electronics: "Electronics",
  clothing: "Clothing & Fashion",
  furniture: "Home & Garden",
  vehicles: "Vehicles",
  sports: "Sports & Leisure",
  books: "Books & Media",
  toys: "Toys & Games",
  garden: "Garden & Outdoor",
  jewelry: "Jewelry & Watches",
  art: "Collectibles & Art",
  music: "Music Instruments",
  baby_kids: "Baby & Kids",
  health_beauty: "Health & Beauty",
  pets: "Pets",
  other: "Other",
};

export default function ListingDetailScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getListing, listings: allListings, deleteListing, updateStatus, cloneListing } = useListings();
  const { user } = useAuth();
  const { getOrCreateConversation } = useChat();
  const { isSaved, toggleSave, getLikes, getViews, incrementViews } = useSaved();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [imgIndex, setImgIndex] = useState(0);
  const [descExpanded, setDescExpanded] = useState(true);
  const [statusModal, setStatusModal] = useState(false);

  const listing = getListing(id);

  useEffect(() => {
    if (listing) {
      incrementViews(listing.id, listing.views ?? 0);
      AsyncStorage.getItem("sello_viewed_cats").then((raw) => {
        const prev: string[] = raw ? JSON.parse(raw) : [];
        if (!prev.includes(listing.category)) {
          AsyncStorage.setItem("sello_viewed_cats", JSON.stringify([listing.category, ...prev].slice(0, 10)));
        }
      }).catch(() => {});
    }
  }, [listing?.id]);

  if (!listing) {
    return (
      <View style={[s.notFound, { backgroundColor: colors.background }]}>
        <Text style={[s.notFoundText, { color: colors.foreground }]}>Listing not found</Text>
      </View>
    );
  }

  const isOwnListing = user?.id === listing.sellerId;
  const isAdmin = !!user?.isAdmin;
  const saved = isSaved(listing.id);
  const likeCount = getLikes(listing.id, listing.likes ?? 0);
  const viewCount = getViews(listing.id, listing.views ?? 0);
  const relatedListings = allListings.filter(
    (l) => l.id !== listing.id && l.category === listing.category && l.active
  ).slice(0, 6);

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
              Alert.alert("Error", "Failed to delete listing.");
            }
          },
        },
      ]
    );
  };

  const handleSave = () => {
    if (!user) { router.push("/auth"); return; }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleSave(listing.id, listing.likes ?? 0);
  };

  const handleChat = async () => {
    if (!user) { router.push("/auth"); return; }
    if (isOwnListing) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const conv = await getOrCreateConversation(
      listing.id, listing.title, listing.price,
      user.id, user.name, listing.sellerId, listing.sellerName
    );
    router.push(`/chat/${conv.id}` as any);
  };

  const handleMakeOffer = async () => {
    if (!user) { router.push("/auth"); return; }
    if (isOwnListing) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const conv = await getOrCreateConversation(
      listing.id, listing.title, listing.price,
      user.id, user.name, listing.sellerId, listing.sellerName
    );
    router.push(`/chat/${conv.id}` as any);
  };

  const handleShare = () => {
    Share.share({
      title: listing.title,
      message: `${listing.title} — €${listing.price} on SELLO`,
    });
  };

  const handleStatusUpdate = async (status: ListingStatus) => {
    setStatusModal(false);
    await updateStatus(listing.id, status);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleClone = async () => {
    if (!user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const cloned = await cloneListing(listing.id, user.id);
      Alert.alert("Duplicated!", `"${cloned.title}" has been duplicated.`, [
        { text: "View", onPress: () => router.replace(`/listing/${cloned.id}` as any) },
        { text: "OK" },
      ]);
    } catch {
      Alert.alert("Error", "Could not duplicate listing.");
    }
  };

  const avatarUri = listing.sellerId === user?.id ? (user?.avatar ?? listing.sellerAvatar) : listing.sellerAvatar;
  const [lat, lon] = getCityCoords(listing.location);
  const mapW = width - 32;

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>

        {/* ── Image carousel ── */}
        <View style={[s.imageArea, { marginTop: insets.top }]}>
          {listing.images.length > 0 ? (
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
                <Image source={{ uri: item }} style={{ width, height: 340 }} resizeMode="cover" />
              )}
            />
          ) : (
            <View style={[s.noImage, { backgroundColor: colors.muted }]}>
              <Ionicons name="image-outline" size={64} color={colors.mutedForeground} />
            </View>
          )}

          {/* Top bar overlay */}
          <View style={[s.imgTopBar, { paddingTop: 8 }]}>
            <Pressable style={s.imgIconBtn} onPress={() => router.back()} hitSlop={10}>
              <Ionicons name="arrow-back" size={22} color="#fff" />
            </Pressable>
            <Pressable style={s.imgIconBtn} onPress={handleShare} hitSlop={10}>
              <Ionicons name="share-outline" size={22} color="#fff" />
            </Pressable>
          </View>

          {/* Bottom overlays */}
          {listing.images.length > 0 && (
            <>
              <View style={[s.imgCounter, { backgroundColor: "rgba(0,0,0,0.5)" }]}>
                <Text style={s.imgCounterText}>{imgIndex + 1}/{listing.images.length}</Text>
              </View>
              {!isOwnListing && (
                <Pressable style={[s.imgHeart, { backgroundColor: colors.card }]} onPress={handleSave}>
                  <Ionicons
                    name={saved ? "heart" : "heart-outline"}
                    size={20}
                    color={saved ? "#FF4060" : colors.foreground}
                  />
                </Pressable>
              )}
              {isAdmin && (
                <Pressable style={[s.imgHeart, { backgroundColor: "#FEE2E2" }]} onPress={handleAdminDelete}>
                  <Ionicons name="trash-outline" size={20} color="#EF4444" />
                </Pressable>
              )}
            </>
          )}
        </View>

        {/* ── White content panel ── */}
        <View style={[s.panel, { backgroundColor: colors.card }]}>

          {/* Title + condition + price */}
          <Text style={[s.title, { color: colors.foreground }]}>{listing.title}</Text>
          <Text style={[s.condLabel, { color: colors.mutedForeground }]}>{condLabels[listing.condition] ?? listing.condition}</Text>
          <Text style={[s.price, { color: colors.foreground }]}>{listing.price.toLocaleString()} €</Text>

          {/* ── Seller card ── */}
          <Pressable
            style={[s.sellerCard, { borderColor: colors.border }]}
            onPress={() => router.push(`/seller/${listing.sellerId}` as any)}
          >
            <View style={[s.sellerAvatar, { backgroundColor: colors.primary }]}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={s.sellerAvatarImg} />
              ) : (
                <Text style={[s.sellerAvatarText, { color: colors.primaryForeground }]}>
                  {listing.sellerName.charAt(0).toUpperCase()}
                </Text>
              )}
            </View>
            <View style={s.sellerInfo}>
              <View style={s.sellerNameRow}>
                <Text style={[s.sellerName, { color: colors.foreground }]}>{listing.sellerName}</Text>
                {listing.sellerVerified && <VerifiedBadge size="sm" />}
              </View>
              <Text style={[s.sellerSub, { color: colors.mutedForeground }]}>No reviews</Text>
            </View>
            {!isOwnListing && (
              <Pressable
                style={[s.chatChip, { borderColor: colors.foreground }]}
                onPress={handleChat}
              >
                <Text style={[s.chatChipText, { color: colors.foreground }]}>Chat</Text>
              </Pressable>
            )}
          </Pressable>

          {/* ── Location card ── */}
          <View style={[s.locationCard, { borderColor: colors.border }]}>
            <View style={[s.inPersonBadge, { backgroundColor: colors.foreground }]}>
              <Text style={[s.inPersonText, { color: colors.card }]}>In person sales only</Text>
            </View>
            <View style={s.locationRow}>
              <Ionicons name="location-outline" size={18} color={colors.mutedForeground} />
              <Text style={[s.locationText, { color: colors.foreground }]}>{listing.location}</Text>
            </View>
            <View style={[s.divider, { backgroundColor: colors.border }]} />
            <View style={s.locationRow}>
              <Ionicons name="lock-closed-outline" size={18} color={colors.mutedForeground} />
              <Text style={[s.locationText, { color: colors.foreground }]}>Reserve with in-app payment</Text>
            </View>
          </View>

          {/* ── Description accordion ── */}
          {listing.description ? (
            <View style={[s.section, { borderColor: colors.border }]}>
              <Pressable style={s.sectionHeader} onPress={() => setDescExpanded((v) => !v)}>
                <Text style={[s.sectionTitle, { color: colors.foreground }]}>Description</Text>
                <Ionicons
                  name={descExpanded ? "chevron-up" : "chevron-down"}
                  size={20}
                  color={colors.mutedForeground}
                />
              </Pressable>
              {descExpanded && (
                <Text style={[s.descText, { color: colors.foreground }]}>{listing.description}</Text>
              )}
            </View>
          ) : null}

          {/* ── Specs (vehicle / details) ── */}
          {listing.details && Object.keys(listing.details).length > 0 && (
            <View style={[s.section, { borderColor: colors.border }]}>
              <Text style={[s.sectionTitle, { color: colors.foreground, marginBottom: 8 }]}>Specifications</Text>
              {Object.entries(listing.details as Record<string, string>).map(([key, value], idx, arr) => {
                const label = key.replace(/([A-Z])/g, " $1").replace(/_/g, " ").replace(/^./, (s) => s.toUpperCase()).trim();
                return (
                  <View key={key}>
                    <View style={s.specRow}>
                      <Text style={[s.specKey, { color: colors.mutedForeground }]}>{label}</Text>
                      <Text style={[s.specVal, { color: colors.foreground }]}>{value}</Text>
                    </View>
                    {idx < arr.length - 1 && <View style={[s.hairline, { backgroundColor: colors.border }]} />}
                  </View>
                );
              })}
            </View>
          )}

          {/* ── Category / Condition rows ── */}
          <View style={[s.section, { borderColor: colors.border, gap: 0 }]}>
            <Pressable style={s.infoRow}>
              <Text style={[s.infoKey, { color: colors.foreground }]}>Category</Text>
              <View style={s.infoRight}>
                <Text style={[s.infoVal, { color: colors.mutedForeground }]}>
                  {catLabels[listing.category] ?? listing.category.replace(/_/g, " ")}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
              </View>
            </Pressable>
            <View style={[s.hairline, { backgroundColor: colors.border }]} />
            <View style={s.infoRow}>
              <Text style={[s.infoKey, { color: colors.foreground }]}>Condition</Text>
              <Text style={[s.infoVal, { color: colors.mutedForeground }]}>
                {condLabels[listing.condition] ?? listing.condition}
              </Text>
            </View>
          </View>

          {/* ── Stats ── */}
          <View style={s.statsRow}>
            <Text style={[s.statsText, { color: colors.mutedForeground }]}>
              Posted {timeAgo(listing.createdAt)}
            </Text>
            <View style={s.viewsRow}>
              <Ionicons name="eye-outline" size={16} color={colors.mutedForeground} />
              <Text style={[s.statsText, { color: colors.mutedForeground }]}>{viewCount}</Text>
            </View>
          </View>

          {/* ── Map ── */}
          <Pressable
            style={s.mapWrapper}
            onPress={() => {
              const query = encodeURIComponent(listing.location + ", Luxembourg");
              Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
            }}
          >
            <View style={s.mapLocRow}>
              <Ionicons name="location" size={16} color={colors.foreground} />
              <Text style={[s.mapLocText, { color: colors.foreground }]}>{listing.location}, Luxembourg</Text>
            </View>
            <Image
              source={{ uri: staticMapUrl(lat, lon, mapW) }}
              style={[s.mapImg, { width: mapW }]}
              resizeMode="cover"
            />
          </Pressable>

          {/* ── More like this ── */}
          {relatedListings.length > 0 && (
            <View style={s.relatedSection}>
              <Text style={[s.relatedTitle, { color: colors.foreground }]}>More like this</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.relatedScroll}>
                {relatedListings.map((item) => (
                  <Pressable
                    key={item.id}
                    style={[s.relatedCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                    onPress={() => router.push(`/listing/${item.id}` as any)}
                  >
                    {item.images.length > 0 ? (
                      <Image source={{ uri: item.images[0] }} style={s.relatedImg} resizeMode="cover" />
                    ) : (
                      <View style={[s.relatedImg, { backgroundColor: colors.muted, alignItems: "center", justifyContent: "center" }]}>
                        <Ionicons name="image-outline" size={28} color={colors.mutedForeground} />
                      </View>
                    )}
                    <View style={s.relatedInfo}>
                      <Text style={[s.relatedPrice, { color: colors.foreground }]}>{item.price.toLocaleString()} €</Text>
                      <Text style={[s.relatedName, { color: colors.foreground }]} numberOfLines={2}>{item.title}</Text>
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {/* ── Report item ── */}
          {!isOwnListing && (
            <Pressable style={s.reportBtn}>
              <Text style={[s.reportText, { color: colors.primary }]}>Report item</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      {/* ── Status Modal (own listing) ── */}
      <Modal visible={statusModal} transparent animationType="fade" onRequestClose={() => setStatusModal(false)}>
        <Pressable style={s.modalOverlay} onPress={() => setStatusModal(false)}>
          <View style={[s.modalSheet, { backgroundColor: colors.card }]}>
            <Text style={[s.modalTitle, { color: colors.foreground }]}>Update Status</Text>
            {(["active", "reserved", "sold"] as ListingStatus[]).map((st) => {
              const sc = STATUS_CONFIG[st];
              const current = (listing?.status ?? "active") === st;
              return (
                <Pressable
                  key={st}
                  style={[s.statusOption, { backgroundColor: sc.bg, borderColor: sc.color + "40", opacity: current ? 0.5 : 1 }]}
                  onPress={() => handleStatusUpdate(st)}
                  disabled={current}
                >
                  <View style={[s.statusDot, { backgroundColor: sc.color }]} />
                  <Text style={[s.statusOptionText, { color: sc.color }]}>{sc.label}</Text>
                  {current && <Ionicons name="checkmark" size={16} color={sc.color} style={{ marginLeft: "auto" }} />}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>

      {/* ── Bottom CTA ── */}
      <View style={[s.cta, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: insets.bottom + 8 }]}>
        {isOwnListing ? (
          <>
            {/* Status chip */}
            {(() => {
              const st = (listing.status ?? "active") as ListingStatus;
              const sc = STATUS_CONFIG[st];
              return (
                <Pressable
                  style={[s.statusChipRow, { backgroundColor: sc.bg, borderColor: sc.color + "40" }]}
                  onPress={() => setStatusModal(true)}
                >
                  <View style={[s.statusDot, { backgroundColor: sc.color }]} />
                  <Text style={[s.statusChipText, { color: sc.color }]}>{sc.label}</Text>
                  <Ionicons name="chevron-down" size={14} color={sc.color} />
                </Pressable>
              );
            })()}
            <View style={s.ctaRow}>
              <Pressable
                style={[s.offerBtn, { borderColor: colors.border, flex: 1 }]}
                onPress={() => router.push(`/listing/edit/${listing.id}` as any)}
              >
                <Ionicons name="pencil-outline" size={18} color={colors.foreground} />
                <Text style={[s.offerBtnText, { color: colors.foreground }]}>Edit</Text>
              </Pressable>
              <Pressable
                style={[s.offerBtn, { borderColor: colors.border, flex: 1 }]}
                onPress={handleClone}
              >
                <Ionicons name="copy-outline" size={18} color={colors.foreground} />
                <Text style={[s.offerBtnText, { color: colors.foreground }]}>Clone</Text>
              </Pressable>
              <Pressable
                style={[s.buyBtn, { backgroundColor: colors.boost, flex: 1 }]}
                onPress={() => router.push(`/boost/${listing.id}` as any)}
              >
                <Ionicons name="rocket-outline" size={18} color="#fff" />
                <Text style={s.buyBtnText}>Boost</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <View style={s.ctaRow}>
            <Pressable
              style={[s.offerBtn, { borderColor: colors.border, flex: 1 }]}
              onPress={handleMakeOffer}
            >
              <Text style={[s.offerBtnText, { color: colors.foreground }]}>Make offer</Text>
            </Pressable>
            <Pressable
              style={[s.buyBtn, { backgroundColor: colors.primary, flex: 1 }]}
              onPress={handleChat}
            >
              <Text style={s.buyBtnText}>{user ? "Chat" : "Log in"}</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  notFound: { flex: 1, alignItems: "center", justifyContent: "center" },
  notFoundText: { fontSize: 16, fontFamily: "Inter_400Regular" },

  /* Image area */
  imageArea: { height: 340, backgroundColor: "#e8e8e8" },
  noImage: { height: 340, alignItems: "center", justifyContent: "center" },
  imgTopBar: {
    position: "absolute", top: 0, left: 0, right: 0,
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", paddingHorizontal: 16, paddingBottom: 8,
    backgroundColor: "rgba(0,0,0,0.18)",
  },
  imgIconBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  imgCounter: {
    position: "absolute", bottom: 14, left: 14,
    borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4,
  },
  imgCounterText: { color: "#fff", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  imgHeart: {
    position: "absolute", bottom: 12, right: 14,
    width: 36, height: 36, borderRadius: 18,
    alignItems: "center", justifyContent: "center",
    shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 1 },
  },

  /* Panel */
  panel: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 8, gap: 14 },
  title: { fontSize: 20, fontFamily: "Inter_700Bold", lineHeight: 26 },
  condLabel: { fontSize: 14, fontFamily: "Inter_400Regular", marginTop: -8 },
  price: { fontSize: 28, fontFamily: "Inter_700Bold", marginTop: -4 },

  /* Seller card */
  sellerCard: {
    flexDirection: "row", alignItems: "center", gap: 10,
    borderWidth: 1, borderRadius: 12, padding: 12,
  },
  sellerAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  sellerAvatarImg: { width: 44, height: 44, borderRadius: 22 },
  sellerAvatarText: { fontSize: 18, fontFamily: "Inter_700Bold" },
  sellerInfo: { flex: 1 },
  sellerNameRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  sellerName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  sellerSub: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  chatChip: { borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6 },
  chatChipText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  /* Location card */
  locationCard: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 10 },
  inPersonBadge: { alignSelf: "flex-start", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5, marginBottom: 2 },
  inPersonText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  locationText: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1 },

  /* Section card */
  section: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 8 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  descText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },

  /* Spec rows */
  specRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 8 },
  specKey: { fontSize: 14, fontFamily: "Inter_400Regular" },
  specVal: { fontSize: 14, fontFamily: "Inter_600SemiBold", textAlign: "right" },

  /* Info rows (category / condition) */
  infoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 12 },
  infoKey: { fontSize: 15, fontFamily: "Inter_700Bold" },
  infoRight: { flexDirection: "row", alignItems: "center", gap: 4 },
  infoVal: { fontSize: 14, fontFamily: "Inter_400Regular" },

  /* Dividers */
  divider: { height: 1, marginVertical: 2 },
  hairline: { height: StyleSheet.hairlineWidth },

  /* Stats */
  statsRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  statsText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  viewsRow: { flexDirection: "row", alignItems: "center", gap: 5 },

  /* Map */
  mapWrapper: { borderRadius: 12, overflow: "hidden" },
  mapLocRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingBottom: 8 },
  mapLocText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  mapImg: { height: 160, borderRadius: 12 },

  /* Related */
  relatedSection: { gap: 12 },
  relatedTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  relatedScroll: { gap: 10, paddingRight: 4 },
  relatedCard: { width: 140, borderRadius: 10, overflow: "hidden", borderWidth: 1 },
  relatedImg: { width: 140, height: 110 },
  relatedInfo: { padding: 8, gap: 3 },
  relatedPrice: { fontSize: 15, fontFamily: "Inter_700Bold" },
  relatedName: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 16 },

  /* Report */
  reportBtn: { alignItems: "center", paddingVertical: 8 },
  reportText: { fontSize: 14, fontFamily: "Inter_400Regular" },

  /* CTA */
  cta: { position: "absolute", bottom: 0, left: 0, right: 0, paddingHorizontal: 16, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, gap: 8 },
  ctaRow: { flexDirection: "row", gap: 10 },
  offerBtn: {
    borderWidth: 1.5, borderRadius: 30,
    paddingVertical: 13, flexDirection: "row",
    alignItems: "center", justifyContent: "center", gap: 6,
  },
  offerBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  buyBtn: { borderRadius: 30, paddingVertical: 13, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 6 },
  buyBtnText: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#fff" },

  /* Status chip in CTA */
  statusChipRow: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8, alignSelf: "flex-start" },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  /* Status modal */
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center", padding: 24 },
  modalSheet: { width: "100%", borderRadius: 20, padding: 20, gap: 10 },
  modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold", marginBottom: 4 },
  statusOption: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 12, borderWidth: 1, padding: 14 },
  statusOptionText: { fontSize: 15, fontFamily: "Inter_600SemiBold", flex: 1 },
});
