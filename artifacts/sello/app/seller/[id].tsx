import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ListingCardGrid } from "@/components/ListingCardGrid";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { useListings } from "@/context/ListingsContext";
import { apiGetReviews, apiCreateReview } from "@/lib/api";
import { calcTrustScore, getTrustBadge } from "@/lib/gamification";

export type Review = {
  id: string;
  rating: number;
  comment: string;
  reviewerName: string;
  reviewerId: string;
  date: string;
};

function Stars({ rating, size = 14, interactive = false, onRate }: {
  rating: number;
  size?: number;
  interactive?: boolean;
  onRate?: (r: number) => void;
}) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: "row", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Pressable key={s} onPress={() => interactive && onRate?.(s)} disabled={!interactive}>
          <Ionicons
            name={s <= rating ? "star" : "star-outline"}
            size={size}
            color={s <= rating ? "#F59E0B" : colors.mutedForeground}
          />
        </Pressable>
      ))}
    </View>
  );
}

export default function SellerProfileScreen() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { listings } = useListings();
  const { user } = useAuth();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const topInset = Platform.OS === "web" ? 0 : insets.top;

  const sellerListings = listings.filter((l) => l.sellerId === id && l.active);
  const firstListing = sellerListings[0];
  const sellerName = firstListing?.sellerName ?? "Seller";
  const sellerVerified = firstListing?.sellerVerified ?? false;
  const sellerCity = firstListing?.location ?? "Luxembourg";
  const joinedAt = firstListing?.createdAt ?? new Date().toISOString();

  useEffect(() => {
    loadReviews();
  }, [id]);

  const loadReviews = async () => {
    try {
      const { reviews: rows } = await apiGetReviews(id);
      setReviews(rows.map((r: any) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment ?? "",
        reviewerName: r.reviewerName ?? r.reviewer_name,
        reviewerId: r.reviewerId ?? r.reviewer_id,
        date: typeof r.createdAt === "string" ? r.createdAt : new Date(r.createdAt).toISOString(),
      })));
    } catch {
      setReviews([]);
    }
  };

  const avgRating =
    reviews.length > 0
      ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
      : 0;

  const hasReviewed = user
    ? reviews.some((r) => r.reviewerId === user.id)
    : false;

  const submitReview = async () => {
    if (!user) { router.push("/auth"); return; }
    if (user.id === id) { Alert.alert("", "You cannot review yourself."); return; }
    setSubmitting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await apiCreateReview({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        sellerId: id,
        reviewerId: user.id,
        reviewerName: user.name,
        rating: newRating,
        comment: newComment.trim(),
      });
      await loadReviews();
      setShowReviewModal(false);
      setNewComment("");
      setNewRating(5);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } finally {
      setSubmitting(false);
    }
  };

  const memberSince = new Date(joinedAt).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  const trustScore = calcTrustScore({
    verified: sellerVerified,
    reviews: reviews.map((r) => ({ rating: r.rating })),
    listingCount: sellerListings.length,
    xp: 0,
  });
  const trustBadge = getTrustBadge(trustScore);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: topInset + 12 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Seller Profile</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }}>
        {/* Seller card */}
        <View style={[styles.sellerCard, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={[styles.avatarText, { color: colors.primaryForeground }]}>
              {sellerName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.sellerInfo}>
            <View style={styles.nameRow}>
              <Text style={[styles.sellerName, { color: colors.foreground }]}>{sellerName}</Text>
              {sellerVerified && <VerifiedBadge size="sm" />}
              {trustBadge && (
                <View style={[styles.trustBadge, { backgroundColor: trustBadge.color + "18", borderColor: trustBadge.color + "44" }]}>
                  <Text style={styles.trustBadgeEmoji}>{trustBadge.emoji}</Text>
                  <Text style={[styles.trustBadgeText, { color: trustBadge.color }]}>{trustBadge.label}</Text>
                </View>
              )}
            </View>
            <View style={styles.metaRow}>
              <Ionicons name="location-outline" size={13} color={colors.mutedForeground} />
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>{sellerCity}</Text>
            </View>
            <View style={styles.metaRow}>
              <Ionicons name="calendar-outline" size={13} color={colors.mutedForeground} />
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>Member since {memberSince}</Text>
            </View>
          </View>
        </View>

        {/* Stats row */}
        <View style={[styles.statsRow, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <View style={styles.stat}>
            <Text style={[styles.statNum, { color: colors.foreground }]}>{sellerListings.length}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Listings</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.stat}>
            <View style={styles.ratingNum}>
              <Text style={[styles.statNum, { color: colors.foreground }]}>
                {reviews.length > 0 ? avgRating.toFixed(1) : "—"}
              </Text>
              {reviews.length > 0 && (
                <Ionicons name="star" size={14} color="#F59E0B" />
              )}
            </View>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Avg. Rating</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.stat}>
            <Text style={[styles.statNum, { color: colors.foreground }]}>{reviews.length}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Reviews</Text>
          </View>
        </View>

        {/* Rate button */}
        {user && user.id !== id && !hasReviewed && (
          <Pressable
            style={({ pressed }) => [
              styles.rateBtn,
              { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
            ]}
            onPress={() => setShowReviewModal(true)}
          >
            <Ionicons name="star-outline" size={18} color={colors.primaryForeground} />
            <Text style={[styles.rateBtnText, { color: colors.primaryForeground }]}>Leave a Review</Text>
          </Pressable>
        )}
        {hasReviewed && (
          <View style={[styles.alreadyRated, { backgroundColor: colors.muted }]}>
            <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
            <Text style={[styles.alreadyRatedText, { color: colors.mutedForeground }]}>You've already reviewed this seller</Text>
          </View>
        )}

        {/* Reviews */}
        {reviews.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Reviews</Text>
            {reviews.slice(0, 5).map((r) => (
              <View key={r.id} style={[styles.reviewCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.reviewHeader}>
                  <View style={[styles.reviewAvatar, { backgroundColor: colors.muted }]}>
                    <Text style={[styles.reviewAvatarText, { color: colors.mutedForeground }]}>
                      {r.reviewerName.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.reviewMeta}>
                    <Text style={[styles.reviewerName, { color: colors.foreground }]}>{r.reviewerName}</Text>
                    <Stars rating={r.rating} size={12} />
                  </View>
                  <Text style={[styles.reviewDate, { color: colors.mutedForeground }]}>
                    {new Date(r.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                  </Text>
                </View>
                {!!r.comment && (
                  <Text style={[styles.reviewComment, { color: colors.foreground }]}>{r.comment}</Text>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Listings */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            {sellerListings.length} {sellerListings.length === 1 ? "Listing" : "Listings"}
          </Text>
          {sellerListings.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="bag-outline" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No active listings</Text>
            </View>
          ) : (
            <View style={styles.grid}>
              {sellerListings.map((item) => (
                <View key={item.id} style={styles.gridItem}>
                  <ListingCardGrid listing={item} style={{ width: "100%" }} />
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Review Modal */}
      <Modal visible={showReviewModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Rate {sellerName}</Text>
            <Pressable onPress={() => setShowReviewModal(false)}>
              <Ionicons name="close" size={24} color={colors.foreground} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Text style={[styles.modalLabel, { color: colors.mutedForeground }]}>Your Rating</Text>
            <Stars rating={newRating} size={36} interactive onRate={setNewRating} />

            <Text style={[styles.modalLabel, { color: colors.mutedForeground, marginTop: 20 }]}>
              Comment (optional)
            </Text>
            <TextInput
              style={[styles.commentInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
              placeholder="Share your experience with this seller..."
              placeholderTextColor={colors.mutedForeground}
              value={newComment}
              onChangeText={setNewComment}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />

            <Pressable
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: colors.primary, opacity: pressed || submitting ? 0.85 : 1 },
              ]}
              onPress={submitReview}
              disabled={submitting}
            >
              <Text style={[styles.submitText, { color: colors.primaryForeground }]}>
                {submitting ? "Submitting…" : "Submit Review"}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: { width: 34, height: 34, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  sellerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    padding: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatar: { width: 68, height: 68, borderRadius: 34, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 28, fontFamily: "Inter_700Bold" },
  sellerInfo: { flex: 1, gap: 4 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  trustBadge: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10, borderWidth: 1 },
  trustBadgeEmoji: { fontSize: 10 },
  trustBadgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  sellerName: { fontSize: 20, fontFamily: "Inter_700Bold" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  meta: { fontSize: 13, fontFamily: "Inter_400Regular" },
  statsRow: {
    flexDirection: "row",
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 16,
  },
  stat: { flex: 1, alignItems: "center", gap: 4 },
  statDivider: { width: StyleSheet.hairlineWidth },
  ratingNum: { flexDirection: "row", alignItems: "center", gap: 3 },
  statNum: { fontSize: 22, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  rateBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    margin: 16,
    borderRadius: 12,
    paddingVertical: 14,
  },
  rateBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  alreadyRated: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    margin: 16,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  alreadyRatedText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  section: { paddingHorizontal: 16, marginTop: 20 },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold", marginBottom: 12 },
  reviewCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    gap: 8,
  },
  reviewHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  reviewAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  reviewAvatarText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  reviewMeta: { flex: 1, gap: 2 },
  reviewerName: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  reviewDate: { fontSize: 12, fontFamily: "Inter_400Regular" },
  reviewComment: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginHorizontal: -16 },
  gridItem: { width: "49.45%" },
  emptyBox: { alignItems: "center", paddingVertical: 40, gap: 10 },
  emptyText: { fontSize: 15, fontFamily: "Inter_400Regular" },
  modal: { flex: 1 },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  modalContent: { padding: 20, gap: 8 },
  modalLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5, textTransform: "uppercase" },
  commentInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    minHeight: 100,
    marginTop: 8,
  },
  submitBtn: {
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 16,
  },
  submitText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
