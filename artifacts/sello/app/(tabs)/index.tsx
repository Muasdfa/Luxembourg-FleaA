import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ListingCardGrid } from "@/components/ListingCardGrid";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import { useListings } from "@/context/ListingsContext";

const { width } = Dimensions.get("window");
const SIDE = 10;
const GAP = 10;
const CARD_W = (width - SIDE * 2 - GAP) / 2;

export default function HomeScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { listings, refreshListings } = useListings();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const topInset = Platform.OS === "web" ? 18 : insets.top + 10;

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshListings();
    setRefreshing(false);
  };

  const displayListings = listings
    .filter((l) => l.active)
    .sort((a, b) => {
      if (a.boosted && !b.boosted) return -1;
      if (!a.boosted && b.boosted) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: topInset }]}> 
        <Pressable style={styles.searchBar} onPress={() => router.push("/(tabs)/search")}> 
          <Ionicons name="search-outline" size={27} color="#253134" />
          <Text style={styles.searchPlaceholder}>Search Wallapop</Text>
        </Pressable>
      </View>

      <FlatList
        data={displayListings}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.columnWrapper}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        renderItem={({ item }) => <ListingCardGrid listing={item} style={{ width: CARD_W }} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="bag-handle-outline" size={44} color="#9AA2A6" />
            <Text style={styles.emptyTitle}>{t.noListings}</Text>
            <Text style={styles.emptySubtitle}>{t.beFirstToSell}</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 19,
    paddingBottom: 27,
  },
  searchBar: {
    height: 44,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#334246",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    gap: 10,
  },
  searchPlaceholder: {
    color: "#303B3E",
    fontSize: 17,
    lineHeight: 22,
    fontFamily: "Inter_400Regular",
  },
  listContent: {
    paddingHorizontal: SIDE,
    paddingBottom: 96,
  },
  columnWrapper: {
    gap: GAP,
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 90,
    gap: 10,
  },
  emptyTitle: {
    color: "#1F2A2D",
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  emptySubtitle: {
    color: "#6B7478",
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
});
