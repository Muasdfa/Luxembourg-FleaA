import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Image,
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
  const { myListings, deleteListing } = useListings();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 0 : insets.top;
  const [query, setQuery] = useState("");

  const userListings = user ? myListings(user.id) : [];
  const filteredListings = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return userListings;
    return userListings.filter((listing) =>
      listing.title.toLowerCase().includes(term) ||
      listing.description.toLowerCase().includes(term) ||
      listing.location.toLowerCase().includes(term)
    );
  }, [query, userListings]);

  const formatPrice = (value: number) => `${Math.round(value).toLocaleString("de-DE")} €`;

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
      <View style={[styles.header, { backgroundColor: colors.background, paddingTop: topInset + 12 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.foreground} />
        </Pressable>
        <View style={[styles.searchBox, { backgroundColor: colors.inputBackground, borderColor: colors.isDark ? colors.border : "#8D9898" }]}>
          <Ionicons name="search-outline" size={20} color={colors.foreground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder="Search my listings"
            placeholderTextColor={colors.mutedForeground}
            value={query}
            onChangeText={setQuery}
          />
        </View>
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
        ) : filteredListings.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="search-outline" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No matches</Text>
            <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
              Try another search term.
            </Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {filteredListings.map((listing) => (
            <View key={listing.id} style={styles.card}>
              <Pressable onPress={() => router.push(`/listing/${listing.id}` as any)}>
                <View style={[styles.imageBox, { backgroundColor: colors.muted }]}>
                  {listing.images[0] ? (
                    <Image source={{ uri: listing.images[0] }} style={styles.image} resizeMode="cover" />
                  ) : (
                    <Ionicons name="image-outline" size={36} color={colors.mutedForeground} />
                  )}
                  {listing.boosted && (
                    <View style={[styles.boostBadge, { backgroundColor: colors.boost }]}>
                      <Text style={styles.boostText}>Boosted</Text>
                    </View>
                  )}
                  <View style={styles.imageActions}>
                    <Pressable
                      style={[styles.imageActionBtn, { backgroundColor: colors.card }]}
                      onPress={() => router.push(`/listing/edit/${listing.id}` as any)}
                    >
                      <Ionicons name="pencil-outline" size={15} color={colors.foreground} />
                    </Pressable>
                    <Pressable
                      style={[styles.imageActionBtn, { backgroundColor: colors.card }]}
                      onPress={() => handleDelete(listing.id)}
                    >
                      <Ionicons name="trash-outline" size={15} color={colors.destructive} />
                    </Pressable>
                  </View>
                </View>
              </Pressable>

              <Pressable style={styles.info} onPress={() => router.push(`/listing/${listing.id}` as any)}>
                <View style={styles.priceRow}>
                  <Text style={[styles.price, { color: colors.foreground }]}>{formatPrice(listing.price)}</Text>
                  <Pressable
                    style={styles.boostIcon}
                    onPress={() => router.push(`/boost/${listing.id}` as any)}
                  >
                    <Ionicons name="rocket-outline" size={20} color={listing.boosted ? colors.boost : colors.foreground} />
                  </Pressable>
                </View>
                <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>{listing.title}</Text>
                <View style={styles.shippingRow}>
                  <Ionicons name="car-outline" size={13} color={listing.active ? colors.boost : colors.mutedForeground} />
                  <Text style={[styles.meta, { color: listing.active ? colors.boost : colors.mutedForeground }]} numberOfLines={1}>
                    {listing.active ? "Active listing" : "Inactive listing"}
                  </Text>
                </View>
                <Text style={[styles.analyticsTxt, { color: colors.mutedForeground }]} numberOfLines={1}>
                  {(listing.views ?? 0)} views · {(listing.likes ?? 0)} likes · {CAT_LABELS[listing.category] ?? listing.category}
                </Text>
              </Pressable>
            </View>
            ))}
          </View>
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
    paddingHorizontal: 10,
    paddingBottom: 14,
    gap: 8,
  },
  backBtn: { width: 34, height: 42, alignItems: "center", justifyContent: "center" },
  searchBox: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", paddingVertical: 0 },
  newBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  newBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  content: { paddingHorizontal: 10, paddingBottom: 120 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 28,
  },
  card: {
    width: "49%",
  },
  imageBox: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 6,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  image: { width: "100%", height: "100%" },
  boostBadge: {
    position: "absolute",
    bottom: 7,
    left: 7,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  boostText: { fontSize: 10, color: "#fff", fontFamily: "Inter_700Bold" },
  imageActions: {
    position: "absolute",
    top: 7,
    right: 7,
    flexDirection: "row",
    gap: 6,
  },
  imageActionBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  info: { paddingTop: 9, gap: 4 },
  priceRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  price: { fontSize: 21, fontFamily: "Inter_700Bold", letterSpacing: -0.2 },
  boostIcon: { width: 28, height: 28, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 18 },
  shippingRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  meta: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  analyticsTxt: { fontSize: 11, fontFamily: "Inter_400Regular" },

  // Empty state
  empty: { alignItems: "center", paddingTop: 100, paddingHorizontal: 40, gap: 12 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptySubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  sellBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 24, paddingVertical: 13, borderRadius: 25, marginTop: 8 },
  sellBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
