import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Image,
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
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { useListings, Listing, ListingStatus } from "@/context/ListingsContext";
import { getPriceSuggestions } from "@/lib/pricingSuggestions";

type TabKey = "all" | "active" | "reserved" | "sold";

const STATUS_CONFIG: Record<ListingStatus, { label: string; color: string; bg: string }> = {
  active:   { label: "Active",   color: "#10B981", bg: "#10B98118" },
  reserved: { label: "Reserved", color: "#F59E0B", bg: "#F59E0B18" },
  sold:     { label: "Sold",     color: "#6366F1", bg: "#6366F118" },
};

function timeAgo(iso: string): string {
  const secs = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (secs < 60) return "just now";
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return `${Math.floor(days / 7)}w ago`;
}

function conversionRate(views: number, chats: number): string {
  if (views < 1) return "0%";
  return `${Math.min(100, Math.round((chats / views) * 100))}%`;
}

function getInsights(listing: Listing, allListings: Listing[]): string[] {
  const hints: string[] = [];
  if ((listing.images ?? []).length < 3) hints.push("Add more photos to attract more buyers");
  if ((listing.views ?? 0) > 30 && (listing.chatsCount ?? 0) === 0) {
    hints.push("Many views but no messages — consider lowering the price");
  }
  const prices = allListings
    .filter((l) => l.category === listing.category && l.active && l.id !== listing.id && l.price > 0)
    .map((l) => l.price)
    .sort((a, b) => a - b);
  if (prices.length >= 3) {
    const median = prices[Math.floor(prices.length / 2)];
    if (listing.price > median * 1.3) hints.push(`Price is ${Math.round((listing.price / median - 1) * 100)}% above similar items`);
  }
  if (!listing.description || listing.description.trim().length < 20) hints.push("Add a description to increase trust");
  return hints.slice(0, 2);
}

export default function SellerDashboard() {
  const colors = useColors();
  const { user } = useAuth();
  const { listings: allListings, myListings, deleteListing, updateStatus, cloneListing, repostListing, updateListing } = useListings();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 0 : insets.top;

  const [tab, setTab] = useState<TabKey>("all");
  const [query, setQuery] = useState("");
  const [bulkMode, setBulkMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [statusModal, setStatusModal] = useState<string | null>(null);
  const [priceModal, setPriceModal] = useState<{ id: string; price: number } | null>(null);
  const [newPrice, setNewPrice] = useState("");

  const userListings = user ? myListings(user.id) : [];

  const filtered = useMemo(() => {
    let base = userListings;
    if (tab === "active")   base = base.filter((l) => (l.status ?? "active") === "active");
    if (tab === "reserved") base = base.filter((l) => l.status === "reserved");
    if (tab === "sold")     base = base.filter((l) => l.status === "sold");
    const q = query.trim().toLowerCase();
    if (q) base = base.filter((l) => l.title.toLowerCase().includes(q) || l.category.toLowerCase().includes(q));
    return base;
  }, [userListings, tab, query]);

  // Summary stats
  const totalViews  = userListings.reduce((s, l) => s + (l.views ?? 0), 0);
  const totalLikes  = userListings.reduce((s, l) => s + (l.likes ?? 0), 0);
  const totalChats  = userListings.reduce((s, l) => s + (l.chatsCount ?? 0), 0);
  const activeCount = userListings.filter((l) => (l.status ?? "active") === "active").length;

  const toggleSelect = (id: string) => {
    Haptics.selectionAsync();
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const exitBulk = () => { setBulkMode(false); setSelected(new Set()); };

  const handleBulkAction = async (action: "delete" | "sold" | "repost" | "active") => {
    const ids = Array.from(selected);
    if (ids.length === 0) return;
    if (action === "delete") {
      Alert.alert("Delete listings", `Delete ${ids.length} listing(s)?`, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete", style: "destructive", onPress: async () => {
            for (const id of ids) await deleteListing(id);
            exitBulk();
          },
        },
      ]);
      return;
    }
    for (const id of ids) {
      if (action === "sold")   await updateStatus(id, "sold");
      if (action === "active") await updateStatus(id, "active");
      if (action === "repost") await repostListing(id);
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    exitBulk();
  };

  const handleClone = async (listing: Listing) => {
    if (!user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const cloned = await cloneListing(listing.id, user.id);
      Alert.alert("Listing duplicated!", `"${cloned.title}" is now in your listings. You can edit it before publishing.`, [
        { text: "View", onPress: () => router.push(`/listing/${cloned.id}` as any) },
        { text: "Edit", onPress: () => router.push(`/listing/edit/${cloned.id}` as any) },
        { text: "OK" },
      ]);
    } catch {
      Alert.alert("Error", "Could not duplicate listing.");
    }
  };

  const handleRepost = async (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await repostListing(id);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleUpdatePrice = async () => {
    if (!priceModal) return;
    const p = parseInt(newPrice, 10);
    if (isNaN(p) || p <= 0) { Alert.alert("Invalid price"); return; }
    await updateListing(priceModal.id, { price: p });
    setPriceModal(null);
    setNewPrice("");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const TABS: { key: TabKey; label: string }[] = [
    { key: "all",      label: `All (${userListings.length})` },
    { key: "active",   label: `Active (${userListings.filter(l => (l.status ?? "active") === "active").length})` },
    { key: "reserved", label: `Reserved (${userListings.filter(l => l.status === "reserved").length})` },
    { key: "sold",     label: `Sold (${userListings.filter(l => l.status === "sold").length})` },
  ];

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[s.header, { paddingTop: topInset + 12, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        {bulkMode ? (
          <>
            <Pressable onPress={exitBulk} style={s.backBtn}>
              <Ionicons name="close" size={22} color={colors.foreground} />
            </Pressable>
            <Text style={[s.headerTitle, { color: colors.foreground }]}>{selected.size} selected</Text>
            <View style={{ width: 34 }} />
          </>
        ) : (
          <>
            <Pressable onPress={() => router.back()} style={s.backBtn}>
              <Ionicons name="arrow-back" size={22} color={colors.foreground} />
            </Pressable>
            <Text style={[s.headerTitle, { color: colors.foreground }]}>My Listings</Text>
            <Pressable
              style={[s.newBtn, { backgroundColor: colors.primary }]}
              onPress={() => router.push("/(tabs)/sell" as any)}
            >
              <Ionicons name="add" size={16} color={colors.primaryForeground} />
              <Text style={[s.newBtnText, { color: colors.primaryForeground }]}>New</Text>
            </Pressable>
          </>
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[s.scroll, { paddingBottom: insets.bottom + 100 }]}>
        {/* ── Summary stats ── */}
        {userListings.length > 0 && !bulkMode && (
          <View style={[s.statsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={s.statItem}>
              <Text style={[s.statVal, { color: colors.foreground }]}>{activeCount}</Text>
              <Text style={[s.statLabel, { color: colors.mutedForeground }]}>Active</Text>
            </View>
            <View style={[s.statDiv, { backgroundColor: colors.border }]} />
            <View style={s.statItem}>
              <Text style={[s.statVal, { color: colors.foreground }]}>{totalViews.toLocaleString()}</Text>
              <Text style={[s.statLabel, { color: colors.mutedForeground }]}>Total Views</Text>
            </View>
            <View style={[s.statDiv, { backgroundColor: colors.border }]} />
            <View style={s.statItem}>
              <Text style={[s.statVal, { color: colors.foreground }]}>{totalLikes}</Text>
              <Text style={[s.statLabel, { color: colors.mutedForeground }]}>Saves</Text>
            </View>
            <View style={[s.statDiv, { backgroundColor: colors.border }]} />
            <View style={s.statItem}>
              <Text style={[s.statVal, { color: colors.foreground }]}>{totalChats}</Text>
              <Text style={[s.statLabel, { color: colors.mutedForeground }]}>Chats</Text>
            </View>
          </View>
        )}

        {/* ── Search ── */}
        <View style={[s.searchBox, { backgroundColor: colors.inputBackground, borderColor: colors.border }]}>
          <Ionicons name="search-outline" size={18} color={colors.mutedForeground} />
          <TextInput
            style={[s.searchInput, { color: colors.foreground }]}
            placeholder="Search my listings"
            placeholderTextColor={colors.mutedForeground}
            value={query}
            onChangeText={setQuery}
          />
        </View>

        {/* ── Tabs ── */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabs}>
          {TABS.map((t) => (
            <Pressable
              key={t.key}
              style={[s.tab, { borderColor: tab === t.key ? colors.primary : colors.border, backgroundColor: tab === t.key ? colors.primary + "15" : "transparent" }]}
              onPress={() => setTab(t.key)}
            >
              <Text style={[s.tabText, { color: tab === t.key ? colors.primary : colors.mutedForeground }]}>{t.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* ── Bulk action bar ── */}
        {bulkMode && selected.size > 0 && (
          <View style={[s.bulkBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Pressable style={[s.bulkAction, { backgroundColor: colors.primary + "15" }]} onPress={() => handleBulkAction("repost")}>
              <Ionicons name="refresh-outline" size={16} color={colors.primary} />
              <Text style={[s.bulkActionText, { color: colors.primary }]}>Repost</Text>
            </Pressable>
            <Pressable style={[s.bulkAction, { backgroundColor: "#6366F115" }]} onPress={() => handleBulkAction("sold")}>
              <Ionicons name="checkmark-circle-outline" size={16} color="#6366F1" />
              <Text style={[s.bulkActionText, { color: "#6366F1" }]}>Mark Sold</Text>
            </Pressable>
            <Pressable style={[s.bulkAction, { backgroundColor: "#10B98115" }]} onPress={() => handleBulkAction("active")}>
              <Ionicons name="eye-outline" size={16} color="#10B981" />
              <Text style={[s.bulkActionText, { color: "#10B981" }]}>Activate</Text>
            </Pressable>
            <Pressable style={[s.bulkAction, { backgroundColor: "#EF444415" }]} onPress={() => handleBulkAction("delete")}>
              <Ionicons name="trash-outline" size={16} color="#EF4444" />
              <Text style={[s.bulkActionText, { color: "#EF4444" }]}>Delete</Text>
            </Pressable>
          </View>
        )}

        {/* ── Listing cards ── */}
        {filtered.length === 0 ? (
          <View style={s.empty}>
            <Ionicons name="bag-outline" size={52} color={colors.mutedForeground} />
            <Text style={[s.emptyTitle, { color: colors.foreground }]}>
              {userListings.length === 0 ? "No listings yet" : "Nothing here"}
            </Text>
            <Text style={[s.emptySub, { color: colors.mutedForeground }]}>
              {userListings.length === 0 ? "Tap New to post your first item" : "Try a different filter"}
            </Text>
            {userListings.length === 0 && (
              <Pressable style={[s.sellBtn, { backgroundColor: colors.primary }]} onPress={() => router.push("/(tabs)/sell" as any)}>
                <Ionicons name="add" size={18} color={colors.primaryForeground} />
                <Text style={[s.sellBtnText, { color: colors.primaryForeground }]}>Create Listing</Text>
              </Pressable>
            )}
          </View>
        ) : (
          <View style={s.list}>
            {filtered.map((listing) => {
              const status = (listing.status ?? "active") as ListingStatus;
              const sc = STATUS_CONFIG[status];
              const insights = getInsights(listing, allListings);
              const convRate = conversionRate(listing.views ?? 0, listing.chatsCount ?? 0);
              const isSelected = selected.has(listing.id);

              return (
                <Pressable
                  key={listing.id}
                  style={[s.card, { backgroundColor: colors.card, borderColor: isSelected ? colors.primary : colors.border }]}
                  onLongPress={() => { setBulkMode(true); toggleSelect(listing.id); }}
                  onPress={() => {
                    if (bulkMode) { toggleSelect(listing.id); return; }
                    router.push(`/listing/${listing.id}` as any);
                  }}
                >
                  {/* Select checkbox */}
                  {bulkMode && (
                    <View style={[s.checkbox, { borderColor: isSelected ? colors.primary : colors.border, backgroundColor: isSelected ? colors.primary : "transparent" }]}>
                      {isSelected && <Ionicons name="checkmark" size={14} color="#fff" />}
                    </View>
                  )}

                  <View style={s.cardInner}>
                    {/* Image */}
                    <View style={[s.cardImg, { backgroundColor: colors.muted }]}>
                      {listing.images?.[0] ? (
                        <Image source={{ uri: listing.images[0] }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
                      ) : (
                        <Ionicons name="image-outline" size={28} color={colors.mutedForeground} />
                      )}
                      {listing.boosted && (
                        <View style={[s.boostBadge, { backgroundColor: colors.boost }]}>
                          <Text style={s.boostBadgeText}>Boosted</Text>
                        </View>
                      )}
                    </View>

                    {/* Info */}
                    <View style={s.cardInfo}>
                      <View style={s.cardTopRow}>
                        <Text style={[s.cardTitle, { color: colors.foreground }]} numberOfLines={2}>{listing.title}</Text>
                        <View style={[s.statusChip, { backgroundColor: sc.bg }]}>
                          <Text style={[s.statusChipText, { color: sc.color }]}>{sc.label}</Text>
                        </View>
                      </View>

                      <Text style={[s.cardPrice, { color: colors.foreground }]}>{listing.price.toLocaleString()} €</Text>
                      <Text style={[s.cardDate, { color: colors.mutedForeground }]}>{timeAgo(listing.createdAt)}</Text>

                      {/* Mini stats */}
                      <View style={s.miniStats}>
                        <View style={s.miniStat}>
                          <Ionicons name="eye-outline" size={13} color={colors.mutedForeground} />
                          <Text style={[s.miniStatText, { color: colors.mutedForeground }]}>{listing.views ?? 0}</Text>
                        </View>
                        <View style={s.miniStat}>
                          <Ionicons name="heart-outline" size={13} color={colors.mutedForeground} />
                          <Text style={[s.miniStatText, { color: colors.mutedForeground }]}>{listing.likes ?? 0}</Text>
                        </View>
                        <View style={s.miniStat}>
                          <Ionicons name="chatbubble-outline" size={13} color={colors.mutedForeground} />
                          <Text style={[s.miniStatText, { color: colors.mutedForeground }]}>{listing.chatsCount ?? 0}</Text>
                        </View>
                        {(listing.views ?? 0) > 0 && (
                          <View style={s.miniStat}>
                            <Ionicons name="trending-up-outline" size={13} color={colors.mutedForeground} />
                            <Text style={[s.miniStatText, { color: colors.mutedForeground }]}>{convRate}</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </View>

                  {/* Insights */}
                  {insights.length > 0 && !bulkMode && (
                    <View style={[s.insightBox, { backgroundColor: colors.warning + "12", borderColor: colors.warning + "30" }]}>
                      {insights.map((hint, i) => (
                        <View key={i} style={s.insightRow}>
                          <Ionicons name="bulb-outline" size={13} color={colors.warning} />
                          <Text style={[s.insightText, { color: colors.warning }]}>{hint}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Action buttons */}
                  {!bulkMode && (
                    <View style={[s.cardActions, { borderTopColor: colors.border }]}>
                      {/* Edit */}
                      <Pressable style={s.cardAction} onPress={() => router.push(`/listing/edit/${listing.id}` as any)}>
                        <Ionicons name="pencil-outline" size={16} color={colors.mutedForeground} />
                        <Text style={[s.cardActionText, { color: colors.mutedForeground }]}>Edit</Text>
                      </Pressable>

                      {/* Status */}
                      <Pressable style={s.cardAction} onPress={() => setStatusModal(listing.id)}>
                        <Ionicons name="swap-horizontal-outline" size={16} color={colors.mutedForeground} />
                        <Text style={[s.cardActionText, { color: colors.mutedForeground }]}>Status</Text>
                      </Pressable>

                      {/* Price */}
                      <Pressable style={s.cardAction} onPress={() => { setPriceModal({ id: listing.id, price: listing.price }); setNewPrice(String(listing.price)); }}>
                        <Ionicons name="pricetag-outline" size={16} color={colors.mutedForeground} />
                        <Text style={[s.cardActionText, { color: colors.mutedForeground }]}>Price</Text>
                      </Pressable>

                      {/* Repost */}
                      <Pressable style={s.cardAction} onPress={() => handleRepost(listing.id)}>
                        <Ionicons name="refresh-outline" size={16} color={colors.mutedForeground} />
                        <Text style={[s.cardActionText, { color: colors.mutedForeground }]}>Repost</Text>
                      </Pressable>

                      {/* Clone */}
                      <Pressable style={s.cardAction} onPress={() => handleClone(listing)}>
                        <Ionicons name="copy-outline" size={16} color={colors.mutedForeground} />
                        <Text style={[s.cardActionText, { color: colors.mutedForeground }]}>Clone</Text>
                      </Pressable>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        )}

        {/* ── Smart Pricing Panel ── */}
        {userListings.length > 0 && !bulkMode && (() => {
          const categories = [...new Set(userListings.map((l) => l.category))];
          const suggestions = categories.flatMap((cat) => {
            const s = getPriceSuggestions(cat, allListings);
            if (!s) return [];
            return [{ cat, suggestions: s }];
          });
          if (suggestions.length === 0) return null;
          return (
            <View style={[s.pricingPanel, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={s.pricingHeader}>
                <Ionicons name="analytics-outline" size={18} color={colors.primary} />
                <Text style={[s.pricingTitle, { color: colors.foreground }]}>Market Pricing</Text>
              </View>
              {suggestions.slice(0, 2).map(({ cat, suggestions: sug }) => (
                <View key={cat} style={s.pricingCat}>
                  <Text style={[s.pricingCatLabel, { color: colors.mutedForeground }]}>{cat.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase())}</Text>
                  <View style={s.pricingRow}>
                    {sug.map((item) => (
                      <View key={item.label} style={[s.pricingChip, { backgroundColor: item.color + "15", borderColor: item.color + "40" }]}>
                        <Text style={s.pricingEmoji}>{item.emoji}</Text>
                        <Text style={[s.pricingChipLabel, { color: item.color }]}>{item.label}</Text>
                        <Text style={[s.pricingChipPrice, { color: colors.foreground }]}>{item.price.toLocaleString()} €</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          );
        })()}
      </ScrollView>

      {/* ── Status Modal ── */}
      <Modal visible={!!statusModal} transparent animationType="fade" onRequestClose={() => setStatusModal(null)}>
        <Pressable style={s.modalOverlay} onPress={() => setStatusModal(null)}>
          <View style={[s.modalSheet, { backgroundColor: colors.card }]}>
            <Text style={[s.modalTitle, { color: colors.foreground }]}>Update Status</Text>
            {(["active", "reserved", "sold"] as ListingStatus[]).map((st) => {
              const sc = STATUS_CONFIG[st];
              return (
                <Pressable
                  key={st}
                  style={[s.statusOption, { backgroundColor: sc.bg, borderColor: sc.color + "40" }]}
                  onPress={async () => {
                    if (statusModal) await updateStatus(statusModal, st);
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    setStatusModal(null);
                  }}
                >
                  <View style={[s.statusDot, { backgroundColor: sc.color }]} />
                  <Text style={[s.statusOptionText, { color: sc.color }]}>{sc.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>

      {/* ── Price Update Modal ── */}
      <Modal visible={!!priceModal} transparent animationType="fade" onRequestClose={() => setPriceModal(null)}>
        <Pressable style={s.modalOverlay} onPress={() => setPriceModal(null)}>
          <View style={[s.modalSheet, { backgroundColor: colors.card }]}>
            <Text style={[s.modalTitle, { color: colors.foreground }]}>Update Price</Text>
            <Text style={[s.modalSub, { color: colors.mutedForeground }]}>Current: {priceModal?.price.toLocaleString()} €</Text>
            <View style={[s.priceInputBox, { borderColor: colors.border, backgroundColor: colors.inputBackground }]}>
              <TextInput
                style={[s.priceInput, { color: colors.foreground }]}
                value={newPrice}
                onChangeText={setNewPrice}
                keyboardType="number-pad"
                placeholder="New price (€)"
                placeholderTextColor={colors.mutedForeground}
                autoFocus
              />
            </View>
            <Pressable style={[s.modalConfirmBtn, { backgroundColor: colors.primary }]} onPress={handleUpdatePrice}>
              <Text style={[s.modalConfirmText, { color: colors.primaryForeground }]}>Update Price</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  backBtn: { width: 34, height: 34, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  newBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 },
  newBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  scroll: { paddingHorizontal: 16, paddingTop: 14, gap: 14 },

  /* Stats card */
  statsCard: { flexDirection: "row", borderRadius: 14, borderWidth: 1, paddingVertical: 14 },
  statItem: { flex: 1, alignItems: "center", gap: 3 },
  statDiv: { width: StyleSheet.hairlineWidth },
  statVal: { fontSize: 20, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },

  /* Search */
  searchBox: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10 },
  searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", paddingVertical: 0 },

  /* Tabs */
  tabs: { gap: 8, paddingBottom: 2 },
  tab: { borderRadius: 20, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 6 },
  tabText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  /* Bulk bar */
  bulkBar: { flexDirection: "row", gap: 8, padding: 10, borderRadius: 12, borderWidth: 1, flexWrap: "wrap" },
  bulkAction: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 },
  bulkActionText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  /* Listing card */
  list: { gap: 12 },
  card: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  checkbox: { position: "absolute", top: 10, left: 10, zIndex: 10, width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  cardInner: { flexDirection: "row", gap: 12, padding: 12 },
  cardImg: { width: 80, height: 80, borderRadius: 10, overflow: "hidden", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  boostBadge: { position: "absolute", bottom: 4, left: 4, borderRadius: 8, paddingHorizontal: 5, paddingVertical: 2 },
  boostBadgeText: { fontSize: 9, color: "#fff", fontFamily: "Inter_700Bold" },
  cardInfo: { flex: 1, gap: 3 },
  cardTopRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 6 },
  cardTitle: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold", lineHeight: 19 },
  statusChip: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3, flexShrink: 0 },
  statusChipText: { fontSize: 10, fontFamily: "Inter_700Bold" },
  cardPrice: { fontSize: 16, fontFamily: "Inter_700Bold" },
  cardDate: { fontSize: 11, fontFamily: "Inter_400Regular" },
  miniStats: { flexDirection: "row", gap: 10, marginTop: 2 },
  miniStat: { flexDirection: "row", alignItems: "center", gap: 3 },
  miniStatText: { fontSize: 11, fontFamily: "Inter_400Regular" },

  /* Insights */
  insightBox: { borderTopWidth: StyleSheet.hairlineWidth, borderWidth: 1, marginHorizontal: 12, marginBottom: 10, borderRadius: 8, padding: 8, gap: 4 },
  insightRow: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  insightText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },

  /* Card actions */
  cardActions: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: 8, paddingHorizontal: 4 },
  cardAction: { flex: 1, flexDirection: "column", alignItems: "center", gap: 3, paddingVertical: 4 },
  cardActionText: { fontSize: 10, fontFamily: "Inter_400Regular" },

  /* Empty */
  empty: { alignItems: "center", paddingTop: 80, paddingHorizontal: 40, gap: 10 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptySub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  sellBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 24, paddingVertical: 13, borderRadius: 25, marginTop: 8 },
  sellBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },

  /* Pricing panel */
  pricingPanel: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 12 },
  pricingHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  pricingTitle: { fontSize: 15, fontFamily: "Inter_700Bold" },
  pricingCat: { gap: 8 },
  pricingCatLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", textTransform: "capitalize" },
  pricingRow: { flexDirection: "row", gap: 8 },
  pricingChip: { flex: 1, borderRadius: 10, borderWidth: 1, padding: 10, gap: 2, alignItems: "center" },
  pricingEmoji: { fontSize: 18 },
  pricingChipLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  pricingChipPrice: { fontSize: 13, fontFamily: "Inter_700Bold" },

  /* Modals */
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center", padding: 24 },
  modalSheet: { width: "100%", borderRadius: 20, padding: 20, gap: 12 },
  modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  modalSub: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: -6 },
  statusOption: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 12, borderWidth: 1, padding: 14 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusOptionText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  priceInputBox: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12 },
  priceInput: { fontSize: 18, fontFamily: "Inter_700Bold" },
  modalConfirmBtn: { borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 4 },
  modalConfirmText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
