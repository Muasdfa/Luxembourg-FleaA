import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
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

const CAT_EMOJI: Record<Category, string> = {
  electronics: "📱", clothing: "👕", furniture: "🛋️", vehicles: "🚗", sports: "⚽",
  books: "📚", toys: "🎮", garden: "🌿", jewelry: "💎", art: "🎨", music: "🎸",
  baby_kids: "👶", health_beauty: "💄", pets: "🐾", other: "📦",
};

export default function SellScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { addListing } = useListings();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState<Category>("electronics");
  const [condition, setCondition] = useState<Condition>("good");
  const [images, setImages] = useState<string[]>([]);
  const [location, setLocation] = useState(user?.city ?? "Luxembourg City");
  const [loading, setLoading] = useState(false);

  const pickerOpenedRef = useRef(false);

  const pickImages = useCallback(async (isFirstOpen = false) => {
    if (images.length >= 20) { Alert.alert(t.maxPhotos); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.85,
      orderedSelection: true,
    });
    if (!result.canceled) {
      const newUris = result.assets.map((a) => a.uri);
      setImages((prev) => [...prev, ...newUris].slice(0, 20));
    } else if (isFirstOpen) {
      // User cancelled on first open — go back to home
      router.back();
    }
  }, [images, t, router]);

  // Immediately open gallery when this screen is focused
  useFocusEffect(
    useCallback(() => {
      pickerOpenedRef.current = false;
      const timer = setTimeout(() => {
        if (!pickerOpenedRef.current) {
          pickerOpenedRef.current = true;
          pickImages(true);
        }
      }, 300);
      return () => {
        clearTimeout(timer);
        // Reset form when leaving
        setTitle("");
        setDescription("");
        setPrice("");
        setImages([]);
        setCategory("electronics");
        setCondition("good");
      };
    }, []) // eslint-disable-line react-hooks/exhaustive-deps
  );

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

  const handlePublish = async () => {
    if (!user) { router.push("/auth"); return; }
    if (!title.trim()) { Alert.alert("Please add a title."); return; }
    if (!price || isNaN(parseFloat(price))) { Alert.alert("Please enter a valid price."); return; }
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await addListing({
        sellerId: user.id,
        sellerName: user.name,
        sellerVerified: user.verificationStatus === "approved",
        title: title.trim(),
        description: description.trim(),
        price: parseFloat(price),
        category,
        condition,
        images,
        location: location.trim() || "Luxembourg",
        active: true,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("🎉 Listed!", "Your item is now live on SELLO.", [
        { text: "View my listings", onPress: () => router.push("/my-listings" as any) },
        { text: "Done", onPress: () => router.push("/(tabs)") },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <View style={[styles.authWall, { backgroundColor: colors.background, paddingTop: topInset + 60 }]}>
        <Ionicons name="storefront-outline" size={64} color={colors.mutedForeground} />
        <Text style={[styles.authTitle, { color: colors.foreground }]}>Start Selling</Text>
        <Text style={[styles.authSub, { color: colors.mutedForeground }]}>Create an account to list your items</Text>
        <Pressable style={[styles.authBtn, { backgroundColor: colors.primary }]} onPress={() => router.push("/auth")}>
          <Text style={[styles.authBtnText, { color: colors.primaryForeground }]}>Log In / Sign Up</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: topInset + 8 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="close" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>New Listing</Text>
        <Pressable
          style={({ pressed }) => [styles.publishBtnSmall, { backgroundColor: loading ? colors.muted : colors.primary, opacity: pressed ? 0.85 : 1 }]}
          onPress={handlePublish}
          disabled={loading}
        >
          <Text style={[styles.publishSmallText, { color: loading ? colors.mutedForeground : colors.primaryForeground }]}>
            {loading ? "Posting…" : "Post"}
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {/* Photos */}
        <View style={styles.photoSection}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photoRow}>
            {images.map((uri, i) => (
              <Pressable
                key={i}
                style={styles.photoThumb}
                onPress={() => setImages(images.filter((_, idx) => idx !== i))}
              >
                <Image source={{ uri }} style={styles.thumbImg} resizeMode="cover" />
                <View style={styles.removeBtn}>
                  <Ionicons name="close" size={12} color="#fff" />
                </View>
                {i === 0 && (
                  <View style={[styles.coverLabel, { backgroundColor: colors.primary }]}>
                    <Text style={styles.coverText}>Cover</Text>
                  </View>
                )}
              </Pressable>
            ))}
            {images.length < 20 && (
              <Pressable
                style={[styles.addPhotoBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
                onPress={() => pickImages(false)}
              >
                <Ionicons name="camera-outline" size={26} color={colors.mutedForeground} />
                <Text style={[styles.addPhotoText, { color: colors.mutedForeground }]}>
                  {images.length === 0 ? "Add Photos" : `${images.length}/20`}
                </Text>
              </Pressable>
            )}
          </ScrollView>
          {images.length === 0 && (
            <Text style={[styles.photoHint, { color: colors.mutedForeground }]}>
              Tap to add up to 20 photos — tap a photo to remove it
            </Text>
          )}
        </View>

        {/* Title */}
        <View style={[styles.inputGroup, { borderColor: colors.border }]}>
          <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>TITLE *</Text>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            placeholder="What are you selling?"
            placeholderTextColor={colors.mutedForeground}
            value={title}
            onChangeText={setTitle}
            maxLength={80}
          />
        </View>

        {/* Description */}
        <View style={[styles.inputGroup, { borderColor: colors.border }]}>
          <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>DESCRIPTION</Text>
          <TextInput
            style={[styles.input, styles.textarea, { color: colors.foreground }]}
            placeholder="Describe your item — size, brand, defects…"
            placeholderTextColor={colors.mutedForeground}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        {/* Price */}
        <View style={[styles.inputGroup, { borderColor: colors.border }]}>
          <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>PRICE (€) *</Text>
          <View style={styles.priceRow}>
            <Text style={[styles.currencySign, { color: colors.foreground }]}>€</Text>
            <TextInput
              style={[styles.input, styles.priceInput, { color: colors.foreground }]}
              placeholder="0"
              placeholderTextColor={colors.mutedForeground}
              value={price}
              onChangeText={setPrice}
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        {/* Location */}
        <View style={[styles.inputGroup, { borderColor: colors.border }]}>
          <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>LOCATION</Text>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            placeholder="Luxembourg City"
            placeholderTextColor={colors.mutedForeground}
            value={location}
            onChangeText={setLocation}
          />
        </View>

        {/* Category */}
        <View style={styles.sectionBlock}>
          <Text style={[styles.blockLabel, { color: colors.mutedForeground }]}>CATEGORY</Text>
          <View style={styles.catGrid}>
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <Pressable
                  key={cat}
                  style={[styles.catPill, { backgroundColor: active ? colors.primary : colors.muted, borderColor: active ? colors.primary : colors.border }]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={styles.catPillEmoji}>{CAT_EMOJI[cat]}</Text>
                  <Text style={[styles.catPillLabel, { color: active ? colors.primaryForeground : colors.foreground }]}>
                    {getCatLabel(cat)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Condition */}
        <View style={styles.sectionBlock}>
          <Text style={[styles.blockLabel, { color: colors.mutedForeground }]}>CONDITION</Text>
          <View style={styles.condRow}>
            {CONDITIONS.map((cond) => {
              const active = condition === cond;
              return (
                <Pressable
                  key={cond}
                  style={[styles.condChip, { backgroundColor: active ? colors.foreground : colors.muted, borderColor: active ? colors.foreground : colors.border }]}
                  onPress={() => setCondition(cond)}
                >
                  <Text style={[styles.condText, { color: active ? colors.background : colors.foreground }]}>
                    {getCondLabel(cond)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Cash only note */}
        <View style={[styles.cashNote, { backgroundColor: colors.warning + "12", borderColor: colors.warning + "30" }]}>
          <Ionicons name="cash-outline" size={16} color={colors.warning} />
          <Text style={[styles.cashText, { color: colors.warning }]}>Cash on pickup only — meet in person in Luxembourg</Text>
        </View>

        {/* Publish */}
        <Pressable
          style={({ pressed }) => [styles.publishBtn, { backgroundColor: colors.primary, opacity: pressed || loading ? 0.85 : 1 }]}
          onPress={handlePublish}
          disabled={loading}
        >
          <Text style={[styles.publishText, { color: colors.primaryForeground }]}>
            {loading ? "Posting…" : "Post Listing"}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  authWall: { flex: 1, alignItems: "center", paddingHorizontal: 32, gap: 16 },
  authTitle: { fontSize: 24, fontFamily: "Inter_700Bold" },
  authSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  authBtn: { paddingHorizontal: 32, paddingVertical: 14, borderRadius: 25, marginTop: 8 },
  authBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  headerTitle: { flex: 1, fontSize: 17, fontFamily: "Inter_700Bold" },
  publishBtnSmall: { borderRadius: 20, paddingHorizontal: 16, paddingVertical: 7 },
  publishSmallText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  form: { paddingBottom: 120 },

  // Photos
  photoSection: { paddingTop: 16 },
  photoRow: { paddingHorizontal: 16, gap: 8, paddingBottom: 8 },
  addPhotoBtn: {
    width: 100,
    height: 100,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  addPhotoText: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center" },
  photoThumb: { width: 100, height: 100, borderRadius: 12, overflow: "hidden" },
  thumbImg: { width: "100%", height: "100%" },
  removeBtn: {
    position: "absolute",
    top: 5,
    right: 5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.65)",
    alignItems: "center",
    justifyContent: "center",
  },
  coverLabel: {
    position: "absolute",
    bottom: 5,
    left: 5,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  coverText: { fontSize: 9, fontFamily: "Inter_600SemiBold", color: "#fff" },
  photoHint: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center", paddingHorizontal: 24, paddingTop: 4, paddingBottom: 8 },

  // Inputs
  inputGroup: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 4,
  },
  inputLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.6 },
  input: { fontSize: 16, fontFamily: "Inter_400Regular", paddingTop: 4 },
  textarea: { height: 80 },
  priceRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  currencySign: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  priceInput: { flex: 1, fontSize: 18, fontFamily: "Inter_600SemiBold" },

  // Category & Condition
  sectionBlock: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  blockLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.6, marginBottom: 10 },
  catGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  catPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  catPillEmoji: { fontSize: 13 },
  catPillLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  condRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  condChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5 },
  condText: { fontSize: 13, fontFamily: "Inter_500Medium" },

  // Cash note
  cashNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  cashText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular" },

  // Publish
  publishBtn: {
    marginHorizontal: 16,
    marginTop: 20,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
  },
  publishText: { fontSize: 16, fontFamily: "Inter_700Bold" },
});
