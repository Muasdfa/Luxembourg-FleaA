import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import { Category, Condition, useListings } from "@/context/ListingsContext";

const CATEGORIES: Category[] = [
  "electronics","clothing","furniture","vehicles","sports",
  "books","toys","garden","jewelry","art","music",
  "baby_kids","health_beauty","pets","other",
];
const CONDITIONS: Condition[] = ["new","like_new","good","fair","poor"];

export default function EditListingScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getListing, updateListing } = useListings();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const listing = getListing(id);

  const [title, setTitle] = useState(listing?.title || "");
  const [description, setDescription] = useState(listing?.description || "");
  const [price, setPrice] = useState(listing?.price?.toString() || "");
  const [category, setCategory] = useState<Category>(listing?.category || "electronics");
  const [condition, setCondition] = useState<Condition>(listing?.condition || "good");
  const [images, setImages] = useState<string[]>(listing?.images || []);
  const [location, setLocation] = useState(listing?.location || "Luxembourg City");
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
    if (images.length >= 20) { Alert.alert(t.maxPhotos); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.6,
      base64: true,
    });
    if (!result.canceled) {
      const newUris = result.assets.map((a) =>
        a.base64 ? `data:image/jpeg;base64,${a.base64}` : a.uri
      );
      setImages([...images, ...newUris].slice(0, 20));
    }
  };

  const handleSave = async () => {
    if (!title || !price) { Alert.alert("Please fill required fields."); return; }
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await updateListing(id, { title, description, price: parseFloat(price) || 0, category, condition, images, location });
      Alert.alert("", t.listingUpdated);
      router.back();
    } finally {
      setLoading(false);
    }
  };

  if (!listing) {
    return (
      <View style={[styles.notFound, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.foreground }}>Listing not found</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>{t.editListing}</Text>
        <Pressable onPress={handleSave} disabled={loading}>
          <Text style={[styles.saveBtn, { color: colors.primary }]}>{loading ? t.loading : t.save}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        {/* Images */}
        <Text style={[styles.label, { color: colors.mutedForeground }]}>{t.addPhotos} ({images.length}/20)</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imageRow}>
          <Pressable
            style={[styles.addImageBtn, { backgroundColor: colors.secondary, borderColor: colors.border, borderRadius: colors.radius }]}
            onPress={pickImages}
          >
            <Ionicons name="camera-outline" size={28} color={colors.primary} />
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

        <Text style={[styles.label, { color: colors.mutedForeground }]}>{t.listingTitle} *</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.secondary, borderColor: colors.border, borderRadius: colors.radius - 4, color: colors.foreground }]}
          value={title} onChangeText={setTitle}
          placeholderTextColor={colors.mutedForeground}
        />

        <Text style={[styles.label, { color: colors.mutedForeground }]}>{t.listingDescription}</Text>
        <TextInput
          style={[styles.input, styles.textarea, { backgroundColor: colors.secondary, borderColor: colors.border, borderRadius: colors.radius - 4, color: colors.foreground }]}
          value={description} onChangeText={setDescription}
          multiline numberOfLines={4} textAlignVertical="top"
          placeholderTextColor={colors.mutedForeground}
        />

        <Text style={[styles.label, { color: colors.mutedForeground }]}>{t.price} *</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.secondary, borderColor: colors.border, borderRadius: colors.radius - 4, color: colors.foreground }]}
          value={price} onChangeText={setPrice}
          keyboardType="numeric"
          placeholderTextColor={colors.mutedForeground}
        />

        <Text style={[styles.label, { color: colors.mutedForeground }]}>Location</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.secondary, borderColor: colors.border, borderRadius: colors.radius - 4, color: colors.foreground }]}
          value={location} onChangeText={setLocation}
          placeholderTextColor={colors.mutedForeground}
        />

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
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  notFound: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, gap: 12 },
  headerTitle: { flex: 1, fontSize: 17, fontFamily: "Inter_700Bold", textAlign: "center" },
  saveBtn: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  form: { padding: 16, paddingBottom: 100 },
  label: { fontSize: 12, fontFamily: "Inter_600SemiBold", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 12, marginBottom: 6 },
  input: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: "Inter_400Regular" },
  textarea: { height: 100 },
  imageRow: { marginBottom: 4 },
  addImageBtn: { width: 90, height: 90, alignItems: "center", justifyContent: "center", borderWidth: 1, borderStyle: "dashed", marginRight: 8 },
  imgThumb: { width: 90, height: 90, marginRight: 8, borderRadius: 8, overflow: "hidden" },
  thumbImg: { width: "100%", height: "100%" },
  removeImg: { position: "absolute", top: 4, right: 4, backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 10, width: 20, height: 20, alignItems: "center", justifyContent: "center" },
  chipRow: { marginBottom: 4 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, marginRight: 8 },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  condRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  condChip: { paddingHorizontal: 12, paddingVertical: 7 },
  condText: { fontSize: 13, fontFamily: "Inter_500Medium" },
});
