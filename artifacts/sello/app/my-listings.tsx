import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import {
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import { useListings } from "@/context/ListingsContext";

const CAT_LABELS: Record<string, string> = {
  electronics: "Electronics", clothing: "Clothing", furniture: "Furniture",
  vehicles: "Vehicles", sports: "Sports", books: "Books", toys: "Toys",
  garden: "Garden", jewelry: "Jewelry", art: "Art", music: "Music",
  baby_kids: "Baby & Kids", health_beauty: "Health & Beauty", pets: "Pets", other: "Other",
};

export default function MyListingsScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { myListings, deleteListing, updateListing } = useListings();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 0 : insets.top;

  const userListings = user ? myListings(user.id) : [];

  const handleDelete = (id: string) => {
    Alert.alert("Delete listing", "Are you sure you want to delete this listing?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteListing(id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: topInset + 12 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>My Listings</Text>
        <Pressable
          style={[styles.newBtn, { backgroundColor: colors.primary }]}
          onPress={() => router.push("/(tabs)/sell")}
        >
          <Ionicons name="add" size={18} color={colors.primaryForeground} />
          <Text style={[styles.newBtnText, { color: colors.primaryForeground }]}>New</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {userListings.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ fontSize: 52 }}>🏷️</Text>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No listings yet</Text>
            <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
              Start selling by tapping the + button
            </Text>
            <Pressable
              style={[styles.sellBtn, { backgroundColor: colors.primary }]}
              onPress={() => router.push("/(tabs)/sell")}
            >
              <Ionicons name="add" size={18} color={colors.primaryForeground} />
              <Text style={[styles.sellBtnText, { color: colors.primaryForeground }]}>Create Listing</Text>
            </Pressable>
          </View>
        ) : (
          userListings.map((listing) => (
            <View key={listing.id} style={[styles.card, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
              {/* Image */}
              <Pressable onPress={() => router.push(`/listing/${listing.id}` as any)}>
                <View style={[styles.imageBox, { backgroundColor: colors.muted }]}>
                  {listing.images[0] ? (
                    <Image source={{ uri: listing.images[0] }} style={styles.image} resizeMode="cover" />
                  ) : (
                    <Ionicons name="image-outline" size={28} color={colors.mutedForeground} />
                  )}
                  {listing.boosted && (
                    <View style={[styles.boostBadge, { backgroundColor: colors.boost }]}>
                      <Text style={styles.boostText}>⚡ Boosted</Text>
                    </View>
                  )}
                </View>
              </Pressable>

              {/* Info */}
              <View style={styles.info}>
                <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={2}>{listing.title}</Text>
                <Text style={[styles.price, { color: colors.primary }]}>€{listing.price.toLocaleString()}</Text>
                <Text style={[styles.meta, { color: colors.mutedForeground }]}>
                  {CAT_LABELS[listing.category] ?? listing.category} · {listing.condition.replace("_", " ")}
                </Text>
                <View style={styles.analyticsRow}>
                  <Ionicons name="eye-outline" size={12} color={colors.mutedForeground} />
                  <Text style={[styles.analyticsTxt, { color: colors.mutedForeground }]}>{listing.views ?? 0}</Text>
                  <Ionicons name="heart-outline" size={12} color={colors.mutedForeground} />
                  <Text style={[styles.analyticsTxt, { color: colors.mutedForeground }]}>{listing.likes ?? 0}</Text>
                  <View style={[styles.statusDot, { backgroundColor: listing.active ? colors.success : colors.mutedForeground }]} />
                  <Text style={[styles.statusText, { color: colors.mutedForeground }]}>
                    {listing.active ? "Active" : "Inactive"}
                  </Text>
                </View>
              </View>

              {/* Actions */}
              <View style={styles.actions}>
                <Pressable
                  style={[styles.actionBtn, { backgroundColor: colors.muted }]}
                  onPress={() => router.push(`/listing/edit/${listing.id}` as any)}
                >
                  <Ionicons name="pencil-outline" size={15} color={colors.foreground} />
                </Pressable>
                <Pressable
                  style={[styles.actionBtn, { backgroundColor: colors.boost + "15" }]}
                  onPress={() => router.push(`/boost/${listing.id}` as any)}
                >
                  <Ionicons name="rocket-outline" size={15} color={colors.boost} />
                </Pressable>
                <Pressable
                  style={[styles.actionBtn, { backgroundColor: colors.destructive + "15" }]}
                  onPress={() => handleDelete(listing.id)}
                >
                  <Ionicons name="trash-outline" size={15} color={colors.destructive} />
                </Pressable>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  headerTitle: { flex: 1, fontSize: 18, fontFamily: "Inter_700Bold" },
  newBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  newBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  content: { paddingBottom: 120 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  imageBox: {
    width: 76,
    height: 76,
    borderRadius: 10,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  image: { width: "100%", height: "100%" },
  boostBadge: {
    position: "absolute",
    bottom: 4,
    left: 4,
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  boostText: { fontSize: 9, color: "#fff", fontFamily: "Inter_600SemiBold" },
  info: { flex: 1, gap: 3 },
  title: { fontSize: 14, fontFamily: "Inter_600SemiBold", lineHeight: 18 },
  price: { fontSize: 15, fontFamily: "Inter_700Bold" },
  meta: { fontSize: 12, fontFamily: "Inter_400Regular", textTransform: "capitalize" },
  analyticsRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 2 },
  analyticsTxt: { fontSize: 11, fontFamily: "Inter_400Regular", marginRight: 2 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  actions: { gap: 6 },
  actionBtn: { width: 34, height: 34, borderRadius: 9, alignItems: "center", justifyContent: "center" },

  // Empty state
  empty: { alignItems: "center", paddingTop: 100, paddingHorizontal: 40, gap: 12 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  sellBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 24, paddingVertical: 13, borderRadius: 25, marginTop: 8 },
  sellBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
