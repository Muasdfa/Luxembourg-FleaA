import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useState } from "react";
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
import { Category, Condition, useListings } from "@/context/ListingsContext";

const CATEGORIES: Category[] = [
  "electronics","clothing","furniture","vehicles","sports",
  "books","toys","garden","jewelry","art","music",
  "baby_kids","health_beauty","pets","other",
];
const CONDITIONS: Condition[] = ["new","like_new","good","fair","poor"];

export default function SellScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { addListing, myListings, deleteListing } = useListings();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const [view, setView] = useState<"my" | "new">("my");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState<Category>("electronics");
  const [condition, setCondition] = useState<Condition>("good");
  const [images, setImages] = useState<string[]>([]);
  const [location, setLocation] = useState("Luxembourg City");
  const [loading, setLoading] = useState(false);

  const getCatLabel = (cat: Category): string => {
    const map: Record<Category, string> = {
      electronics: t.catElectronics, clothing: t.catClothing, furniture: t.catFurniture,
      vehicles: t.catVehicles, sports: t.catSports, books: t.catBooks, toys: t.catToys,
      garden: t.catGarden, jewelry: t.catJewelry, art: t.catArt, music: t.catMusic,
      baby_kids: t.catBabyKids, health_beauty: t.catHealthBeauty, pets: t.catPets, other: t.catOther,
    };
    return map[cat];
  };

  const getCondLabel = (cond: Condition): string => {
    const map: Record<Condition, string> = {
      new: t.conditionNew, like_new: t.conditionLikeNew, good: t.conditionGood,
      fair: t.conditionFair, poor: t.conditionPoor,
    };
    return map[cond];
  };

  const pickImages = async () => {
    if (images.length >= 20) {
      Alert.alert(t.maxPhotos);
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (!result.canceled) {
      const newUris = result.assets.map((a) => a.uri);
      const combined = [...images, ...newUris].slice(0, 20);
      setImages(combined);
    }
  };

  const handlePublish = async () => {
    if (!user) { router.push("/auth"); return; }
    if (!title || !price) { Alert.alert("Please fill in title and price."); return; }
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await addListing({
        sellerId: user.id,
        sellerName: user.name,
        sellerVerified: user.verificationStatus === "approved",
        title: title.trim(),
        description: description.trim(),
        price: parseFloat(price) || 0,
        category,
        condition,
        images,
        location: location.trim() || "Luxembourg",
        active: true,
      });
      Alert.alert("", t.listingPublished);
      setTitle(""); setDescription(""); setPrice("");
      setImages([]); setCategory("electronics"); setCondition("good");
      setView("my");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert(t.deleteListing, t.confirmDelete, [
      { text: t.cancel, style: "cancel" },
      {
        text: t.delete,
        style: "destructive",
        onPress: async () => {
          await deleteListing(id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  };

  if (!user) {
    return (
      <View style={[styles.authWall, { backgroundColor: colors.background, paddingTop: topInset + 60 }]}>
        <Ionicons name="storefront-outline" size={64} color={colors.mutedForeground} />
        <Text style={[styles.authTitle, { color: colors.foreground }]}>Start Selling</Text>
        <Text style={[styles.authSub, { color: colors.mutedForeground }]}>Create an account to list your items</Text>
        <Pressable
          style={[styles.authBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
          onPress={() => router.push("/auth")}
        >
          <Text style={[styles.authBtnText, { color: colors.primaryForeground }]}>{t.login} / {t.register}</Text>
        </Pressable>
      </View>
    );
  }

  const userListings = myListings(user.id);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Tab header */}
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: topInset + 8 }]}>
        <View style={[styles.tabs, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
          <Pressable
            style={[styles.tab, { borderRadius: colors.radius - 2 }, view === "my" && { backgroundColor: colors.primary }]}
            onPress={() => setView("my")}
          >
            <Text style={[styles.tabText, { color: view === "my" ? colors.primaryForeground : colors.mutedForeground }]}>
              {t.myListings}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tab, { borderRadius: colors.radius - 2 }, view === "new" && { backgroundColor: colors.primary }]}
            onPress={() => setView("new")}
          >
            <Text style={[styles.tabText, { color: view === "new" ? colors.primaryForeground : colors.mutedForeground }]}>
              {t.newListing}
            </Text>
          </Pressable>
        </View>
      </View>

      {view === "my" ? (
        <ScrollView contentContainerStyle={styles.myListings}>
          {userListings.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="bag-outline" size={56} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>{t.noMyListings}</Text>
              <Pressable
                style={[styles.newBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
                onPress={() => setView("new")}
              >
                <Ionicons name="add" size={20} color={colors.primaryForeground} />
                <Text style={[styles.newBtnText, { color: colors.primaryForeground }]}>{t.newListing}</Text>
              </Pressable>
            </View>
          ) : (
            userListings.map((listing) => (
              <View key={listing.id} style={[styles.myCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
                <View style={[styles.myImageBox, { backgroundColor: colors.muted, borderRadius: colors.radius - 4 }]}>
                  {listing.images[0] ? (
                    <Image source={{ uri: listing.images[0] }} style={styles.myImage} resizeMode="cover" />
                  ) : (
                    <Ionicons name="image-outline" size={24} color={colors.mutedForeground} />
                  )}
                </View>
                <View style={styles.myInfo}>
                  <Text style={[styles.myTitle, { color: colors.foreground }]} numberOfLines={2}>{listing.title}</Text>
                  <Text style={[styles.myPrice, { color: colors.primary }]}>€{listing.price}</Text>
                  <Text style={[styles.myMeta, { color: colors.mutedForeground }]}>{listing.category} · {listing.condition}</Text>
                </View>
                <View style={styles.myActions}>
                  <Pressable
                    style={[styles.actionBtn, { backgroundColor: colors.secondary, borderRadius: 8 }]}
                    onPress={() => router.push(`/listing/edit/${listing.id}` as any)}
                  >
                    <Ionicons name="pencil-outline" size={16} color={colors.foreground} />
                  </Pressable>
                  <Pressable
                    style={[styles.actionBtn, { backgroundColor: colors.destructive + "20", borderRadius: 8 }]}
                    onPress={() => handleDelete(listing.id)}
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.destructive} />
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          {/* Images */}
          <Text style={[styles.label, { color: colors.mutedForeground }]}>{t.addPhotos} ({images.length}/20)</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imageRow}>
            <Pressable
              style={[styles.addImageBtn, { backgroundColor: colors.secondary, borderColor: colors.border, borderRadius: colors.radius }]}
              onPress={pickImages}
            >
              <Ionicons name="camera-outline" size={28} color={colors.primary} />
              <Text style={[styles.addImageText, { color: colors.mutedForeground }]}>{t.addPhotos}</Text>
            </Pressable>
            {images.map((uri, i) => (
              <Pressable key={i} style={styles.imgThumb} onPress={() => setImages(images.filter((_, idx) => idx !== i))}>
                <Image source={{ uri }} style={styles.thumbImg} />
                <View style={styles.removeImg}>
                  <Ionicons name="close" size={14} color="#fff" />
                </View>
              </Pressable>
            ))}
          </ScrollView>

          {/* Title */}
          <Text style={[styles.label, { color: colors.mutedForeground }]}>{t.listingTitle} *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.secondary, borderColor: colors.border, borderRadius: colors.radius - 4, color: colors.foreground }]}
            placeholder={t.listingTitle}
            placeholderTextColor={colors.mutedForeground}
            value={title}
            onChangeText={setTitle}
          />

          {/* Description */}
          <Text style={[styles.label, { color: colors.mutedForeground }]}>{t.listingDescription}</Text>
          <TextInput
            style={[styles.input, styles.textarea, { backgroundColor: colors.secondary, borderColor: colors.border, borderRadius: colors.radius - 4, color: colors.foreground }]}
            placeholder={t.listingDescription}
            placeholderTextColor={colors.mutedForeground}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />

          {/* Price */}
          <Text style={[styles.label, { color: colors.mutedForeground }]}>{t.price} *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.secondary, borderColor: colors.border, borderRadius: colors.radius - 4, color: colors.foreground }]}
            placeholder="0"
            placeholderTextColor={colors.mutedForeground}
            value={price}
            onChangeText={setPrice}
            keyboardType="numeric"
          />

          {/* Location */}
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Location</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.secondary, borderColor: colors.border, borderRadius: colors.radius - 4, color: colors.foreground }]}
            placeholder="Luxembourg City"
            placeholderTextColor={colors.mutedForeground}
            value={location}
            onChangeText={setLocation}
          />

          {/* Category */}
          <Text style={[styles.label, { color: colors.mutedForeground }]}>{t.category}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
            {CATEGORIES.map((cat) => (
              <Pressable
                key={cat}
                style={[styles.chip, { backgroundColor: category === cat ? colors.primary : colors.secondary, borderRadius: 20 }]}
                onPress={() => setCategory(cat)}
              >
                <Text style={[styles.chipText, { color: category === cat ? colors.primaryForeground : colors.foreground }]}>
                  {getCatLabel(cat)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Condition */}
          <Text style={[styles.label, { color: colors.mutedForeground }]}>{t.condition}</Text>
          <View style={styles.condRow}>
            {CONDITIONS.map((cond) => (
              <Pressable
                key={cond}
                style={[styles.condChip, { backgroundColor: condition === cond ? colors.primary : colors.secondary, borderRadius: 8 }]}
                onPress={() => setCondition(cond)}
              >
                <Text style={[styles.condText, { color: condition === cond ? colors.primaryForeground : colors.foreground }]}>
                  {getCondLabel(cond)}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Publish */}
          <Pressable
            style={({ pressed }) => [
              styles.publishBtn,
              { backgroundColor: colors.primary, borderRadius: colors.radius, opacity: pressed || loading ? 0.8 : 1 },
            ]}
            onPress={handlePublish}
            disabled={loading}
          >
            <Ionicons name="checkmark-circle-outline" size={20} color={colors.primaryForeground} />
            <Text style={[styles.publishText, { color: colors.primaryForeground }]}>
              {loading ? t.loading : t.publishListing}
            </Text>
          </Pressable>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  authWall: { flex: 1, alignItems: "center", paddingHorizontal: 32, gap: 16 },
  authTitle: { fontSize: 24, fontFamily: "Inter_700Bold" },
  authSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  authBtn: { paddingHorizontal: 32, paddingVertical: 14, marginTop: 8 },
  authBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  header: { padding: 16, borderBottomWidth: 1 },
  tabs: { flexDirection: "row", padding: 3 },
  tab: { flex: 1, paddingVertical: 9, alignItems: "center" },
  tabText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  myListings: { padding: 16, gap: 12, paddingBottom: 100 },
  emptyState: { alignItems: "center", paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 15, fontFamily: "Inter_400Regular" },
  newBtn: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingVertical: 12, gap: 6, marginTop: 8 },
  newBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  myCard: { flexDirection: "row", borderWidth: 1, padding: 12, gap: 10 },
  myImageBox: { width: 70, height: 70, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  myImage: { width: "100%", height: "100%" },
  myInfo: { flex: 1, gap: 3 },
  myTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  myPrice: { fontSize: 15, fontFamily: "Inter_700Bold" },
  myMeta: { fontSize: 12, fontFamily: "Inter_400Regular", textTransform: "capitalize" },
  myActions: { gap: 6 },
  actionBtn: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  form: { padding: 16, gap: 4, paddingBottom: 100 },
  label: { fontSize: 12, fontFamily: "Inter_600SemiBold", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 12, marginBottom: 6 },
  input: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: "Inter_400Regular" },
  textarea: { height: 100 },
  imageRow: { marginBottom: 4 },
  addImageBtn: { width: 100, height: 100, alignItems: "center", justifyContent: "center", borderWidth: 1, borderStyle: "dashed", marginRight: 8, gap: 4 },
  addImageText: { fontSize: 10, fontFamily: "Inter_400Regular", textAlign: "center" },
  imgThumb: { width: 100, height: 100, marginRight: 8, borderRadius: 8, overflow: "hidden" },
  thumbImg: { width: "100%", height: "100%" },
  removeImg: { position: "absolute", top: 4, right: 4, backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 10, width: 20, height: 20, alignItems: "center", justifyContent: "center" },
  chipRow: { marginBottom: 4 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, marginRight: 8 },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  condRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 4 },
  condChip: { paddingHorizontal: 12, paddingVertical: 7 },
  condText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  publishBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 15, gap: 8, marginTop: 16 },
  publishText: { fontSize: 16, fontFamily: "Inter_700Bold" },
});
