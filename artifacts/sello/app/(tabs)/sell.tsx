import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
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
import { apiSuggestPrice } from "@/lib/api";

type AiPrices = { sellFast: number; balanced: number; maxProfit: number };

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

// ── Category-specific field definitions ──────────────────────────────────────

type FieldType = "text" | "chips";
type FieldDef = {
  key: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  numeric?: boolean;
  options?: string[];
};

const CAT_FIELDS: Partial<Record<Category, FieldDef[]>> = {
  vehicles: [
    { key: "make",         label: "MAKE / BRAND",     type: "text",  placeholder: "e.g. BMW, Volkswagen" },
    { key: "model",        label: "MODEL",             type: "text",  placeholder: "e.g. Golf, 3 Series" },
    { key: "year",         label: "YEAR",              type: "text",  placeholder: "e.g. 2019", numeric: true },
    { key: "kilometres",   label: "KILOMETRES",        type: "text",  placeholder: "e.g. 45000", numeric: true },
    { key: "fuel",         label: "FUEL TYPE",         type: "chips", options: ["Petrol","Diesel","Electric","Hybrid","LPG"] },
    { key: "transmission", label: "TRANSMISSION",      type: "chips", options: ["Automatic","Manual"] },
    { key: "colour",       label: "COLOUR",            type: "text",  placeholder: "e.g. Black, Silver" },
    { key: "doors",        label: "DOORS",             type: "chips", options: ["2","3","4","5"] },
  ],
  sports: [
    { key: "sport",   label: "SPORT",      type: "chips", options: ["Football","Tennis","Cycling","Golf","Running","Fitness","Skiing","Swimming","Basketball","Other"] },
    { key: "itemType",label: "ITEM TYPE",  type: "chips", options: ["Equipment","Clothing","Shoes","Accessories","Bike","Racket","Ball","Other"] },
    { key: "brand",   label: "BRAND",      type: "text",  placeholder: "e.g. Nike, Adidas, Trek" },
    { key: "size",    label: "SIZE",       type: "text",  placeholder: "e.g. L, EU 42, 54cm frame" },
  ],
  electronics: [
    { key: "brand",   label: "BRAND",        type: "text",  placeholder: "e.g. Apple, Samsung" },
    { key: "model",   label: "MODEL",        type: "text",  placeholder: "e.g. iPhone 14, Galaxy S23" },
    { key: "storage", label: "STORAGE",      type: "chips", options: ["16GB","32GB","64GB","128GB","256GB","512GB","1TB","Other"] },
    { key: "colour",  label: "COLOUR",       type: "text",  placeholder: "e.g. Space Grey, White" },
    { key: "network", label: "NETWORK",      type: "chips", options: ["Unlocked","Orange","POST","Tango"] },
  ],
  clothing: [
    { key: "brand",   label: "BRAND",        type: "text",  placeholder: "e.g. Zara, H&M, Levis" },
    { key: "size",    label: "SIZE",         type: "chips", options: ["XS","S","M","L","XL","XXL","XXXL","Other"] },
    { key: "gender",  label: "FOR",          type: "chips", options: ["Men","Women","Kids","Unisex"] },
    { key: "colour",  label: "COLOUR",       type: "text",  placeholder: "e.g. Blue, Multicolour" },
  ],
  furniture: [
    { key: "material",   label: "MATERIAL",   type: "chips", options: ["Wood","Metal","Fabric","Leather","Plastic","Glass","Other"] },
    { key: "colour",     label: "COLOUR",     type: "text",  placeholder: "e.g. White, Oak" },
    { key: "dimensions", label: "DIMENSIONS", type: "text",  placeholder: "e.g. 120×80×75 cm" },
    { key: "brand",      label: "BRAND",      type: "text",  placeholder: "e.g. IKEA, Conforama" },
  ],
  books: [
    { key: "author",   label: "AUTHOR",   type: "text",  placeholder: "e.g. J.K. Rowling" },
    { key: "language", label: "LANGUAGE", type: "chips", options: ["English","Français","Deutsch","Lëtzebuergesch","Other"] },
    { key: "genre",    label: "GENRE",    type: "chips", options: ["Fiction","Non-fiction","Children","Science","History","Art","Self-help","Other"] },
  ],
  music: [
    { key: "instrument", label: "INSTRUMENT", type: "chips", options: ["Guitar","Piano","Drums","Bass","Violin","Trumpet","Flute","DJ Gear","Amplifier","Other"] },
    { key: "brand",      label: "BRAND",      type: "text",  placeholder: "e.g. Fender, Yamaha, Roland" },
    { key: "style",      label: "STYLE",      type: "chips", options: ["Acoustic","Electric","Classical","Other"] },
  ],
  pets: [
    { key: "animal",      label: "ANIMAL",       type: "chips", options: ["Dog","Cat","Rabbit","Bird","Fish","Reptile","Other"] },
    { key: "breed",       label: "BREED",        type: "text",  placeholder: "e.g. Labrador, Persian" },
    { key: "age",         label: "AGE",          type: "text",  placeholder: "e.g. 2 years, 6 months" },
    { key: "vaccinated",  label: "VACCINATED",   type: "chips", options: ["Yes","No","Partial"] },
  ],
  baby_kids: [
    { key: "ageRange", label: "AGE RANGE", type: "chips", options: ["0–1 year","1–3 years","3–6 years","6–10 years","10–16 years"] },
    { key: "gender",   label: "FOR",       type: "chips", options: ["Boy","Girl","Unisex"] },
    { key: "brand",    label: "BRAND",     type: "text",  placeholder: "e.g. LEGO, Chicco, H&M Kids" },
    { key: "size",     label: "SIZE",      type: "text",  placeholder: "e.g. 74cm, 18m, EU 28" },
  ],
  jewelry: [
    { key: "material", label: "MATERIAL",  type: "chips", options: ["Gold","Silver","Platinum","Rose Gold","Stainless Steel","Other"] },
    { key: "gemstone", label: "GEMSTONE",  type: "chips", options: ["Diamond","Ruby","Emerald","Sapphire","Pearl","None","Other"] },
    { key: "brand",    label: "BRAND",     type: "text",  placeholder: "e.g. Pandora, Swarovski" },
  ],
};

// ── Pill selector for chips ───────────────────────────────────────────────────

function ChipSelector({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
      {options.map((opt) => {
        const active = value === opt;
        return (
          <Pressable
            key={opt}
            onPress={() => onChange(active ? "" : opt)}
            style={[
              chipStyles.chip,
              {
                backgroundColor: active ? colors.primary : colors.muted,
                borderColor: active ? colors.primary : colors.border,
              },
            ]}
          >
            <Text style={[chipStyles.chipText, { color: active ? colors.primaryForeground : colors.foreground }]}>
              {opt}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const chipStyles = StyleSheet.create({
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
});

// ── Dynamic category fields block ─────────────────────────────────────────────

function CategoryFields({
  category,
  details,
  onChange,
}: {
  category: Category;
  details: Record<string, string>;
  onChange: (key: string, value: string) => void;
}) {
  const colors = useColors();
  const fields = CAT_FIELDS[category];
  if (!fields || fields.length === 0) return null;

  return (
    <View style={{ marginTop: 4 }}>
      {fields.map((field) => (
        <View key={field.key} style={[dfStyles.fieldGroup, { borderColor: colors.border }]}>
          <Text style={[dfStyles.label, { color: colors.mutedForeground }]}>{field.label}</Text>
          {field.type === "text" ? (
            <TextInput
              style={[dfStyles.input, { color: colors.foreground }]}
              placeholder={field.placeholder ?? ""}
              placeholderTextColor={colors.mutedForeground}
              value={details[field.key] ?? ""}
              onChangeText={(v) => onChange(field.key, v)}
              keyboardType={field.numeric ? "number-pad" : "default"}
            />
          ) : (
            <ChipSelector
              options={field.options ?? []}
              value={details[field.key] ?? ""}
              onChange={(v) => onChange(field.key, v)}
            />
          )}
        </View>
      ))}
    </View>
  );
}

const dfStyles = StyleSheet.create({
  fieldGroup: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 2,
  },
  label: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.6 },
  input: { fontSize: 15, fontFamily: "Inter_400Regular", paddingTop: 6 },
});

// ── Main screen ───────────────────────────────────────────────────────────────

export default function SellScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { addListing, listings } = useListings();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState<Category>("electronics");
  const [condition, setCondition] = useState<Condition>("good");
  const [images, setImages] = useState<string[]>([]);
  const [details, setDetails] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [showPricing, setShowPricing] = useState(false);
  const [aiPrices, setAiPrices] = useState<AiPrices | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const setDetail = useCallback((key: string, value: string) => {
    setDetails((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleCategoryChange = (cat: Category) => {
    setCategory(cat);
    setDetails({});
    setAiPrices(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleSuggestPrice = useCallback(async () => {
    if (!title.trim()) return;
    setAiLoading(true);
    setShowPricing(true);
    setAiPrices(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const result = await apiSuggestPrice(title.trim(), condition, category);
      setAiPrices(result);
    } catch {
      Alert.alert("Could not get suggestions", "Check your connection and try again.");
      setShowPricing(false);
    } finally {
      setAiLoading(false);
    }
  }, [title, condition, category]);

  const pickImages = useCallback(async () => {
    if (images.length >= 20) { Alert.alert(t.maxPhotos); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"] as any,
      allowsMultipleSelection: true,
      quality: 0.6,
      base64: true,
    });
    if (!result.canceled) {
      const newUris = result.assets.map((a) =>
        a.base64 ? `data:image/jpeg;base64,${a.base64}` : a.uri
      );
      setImages((prev) => [...prev, ...newUris].slice(0, 20));
    }
  }, [images, t]);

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
      const cleanDetails: Record<string, string> = {};
      Object.entries(details).forEach(([k, v]) => { if (v.trim()) cleanDetails[k] = v.trim(); });
      await addListing({
        sellerId: user.id,
        sellerName: user.name,
        sellerVerified: user.verificationStatus === "approved",
        sellerAvatar: user.avatar ?? null,
        title: title.trim(),
        description: description.trim(),
        price: parseFloat(price),
        category,
        condition,
        images,
        location: user.city || "Luxembourg City",
        active: true,
        details: Object.keys(cleanDetails).length > 0 ? cleanDetails : undefined,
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

  const hasCatFields = !!(CAT_FIELDS[category]?.length);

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

        {/* ── Section 1: Photos ── */}
        <View style={styles.photoSection}>
          <View style={styles.photoLabelRow}>
            <Text style={[styles.sectionCardLabel, { color: colors.foreground }]}>📷 Photos</Text>
            <Text style={[styles.photoCount, { color: colors.mutedForeground }]}>{images.length}/20</Text>
          </View>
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
                onPress={() => pickImages()}
              >
                <Ionicons name="camera-outline" size={26} color={colors.mutedForeground} />
                <Text style={[styles.addPhotoText, { color: colors.mutedForeground }]}>
                  {images.length === 0 ? "Add Photos" : "More"}
                </Text>
              </Pressable>
            )}
          </ScrollView>
          {images.length === 0 && (
            <Text style={[styles.photoHint, { color: colors.mutedForeground }]}>
              Add up to 20 photos — tap a photo to remove it
            </Text>
          )}
        </View>

        {/* ── Section 2: Item Details ── */}
        <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionCardLabel, { color: colors.foreground }]}>📋 Item Details</Text>

          {/* Title */}
          <View style={[styles.fieldRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>TITLE *</Text>
            <TextInput
              style={[styles.fieldInput, { color: colors.foreground }]}
              placeholder="What are you selling?"
              placeholderTextColor={colors.mutedForeground}
              value={title}
              onChangeText={setTitle}
              maxLength={80}
            />
          </View>

          {/* Category */}
          <View style={[styles.fieldBlock, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>CATEGORY</Text>
            <View style={styles.catGrid}>
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <Pressable
                    key={cat}
                    style={[styles.catPill, { backgroundColor: active ? colors.primary : colors.muted, borderColor: active ? colors.primary : colors.border }]}
                    onPress={() => handleCategoryChange(cat)}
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
          <View style={[styles.fieldBlock, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>CONDITION</Text>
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
        </View>

        {/* ── Section 3: Description ── */}
        <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionCardLabel, { color: colors.foreground }]}>📝 Description</Text>
          <View style={[styles.fieldRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
            <TextInput
              style={[styles.fieldInput, styles.textarea, { color: colors.foreground }]}
              placeholder="Describe your item — size, brand, defects, reason for selling…"
              placeholderTextColor={colors.mutedForeground}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>
        </View>

        {/* ── Section 4: Pricing ── */}
        <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.priceLabelRow}>
            <Text style={[styles.sectionCardLabel, { color: colors.foreground }]}>💰 Price</Text>
            <Pressable
              onPress={handleSuggestPrice}
              disabled={!title.trim() || aiLoading}
              style={[
                styles.suggestBtn,
                { backgroundColor: colors.primary + "15", borderColor: colors.primary + "40" },
                (!title.trim() || aiLoading) && { opacity: 0.4 },
              ]}
            >
              {aiLoading ? (
                <ActivityIndicator size="small" color={colors.primary} style={{ marginHorizontal: 4 }} />
              ) : (
                <Text style={[styles.suggestBtnText, { color: colors.primary }]}>✨ AI Suggest</Text>
              )}
            </Pressable>
          </View>
          <View style={[styles.fieldRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
            <View style={styles.priceRow}>
              <Text style={[styles.currencySign, { color: colors.foreground }]}>€</Text>
              <TextInput
                style={[styles.fieldInput, styles.priceInput, { color: colors.foreground }]}
                placeholder="0"
                placeholderTextColor={colors.mutedForeground}
                value={price}
                onChangeText={setPrice}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
          {showPricing && (
            <View style={[styles.pricingPanel, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
              {aiLoading ? (
                <View style={{ alignItems: "center", paddingVertical: 16 }}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={[styles.pricingSub, { color: colors.mutedForeground, marginTop: 8 }]}>
                    Analysing "{title.trim()}"…
                  </Text>
                </View>
              ) : aiPrices ? (
                [
                  { label: "Sell Fast", sublabel: "Aggressive undercut — quick sale within days", price: aiPrices.sellFast, emoji: "⚡", color: "#EF4444" },
                  { label: "Balanced", sublabel: "Fair market value — sells within 1–2 weeks", price: aiPrices.balanced, emoji: "⚖️", color: "#5BC984" },
                  { label: "Max Profit", sublabel: "Top of market — takes longer but earns more", price: aiPrices.maxProfit, emoji: "💰", color: "#F59E0B" },
                ].map((s) => (
                  <Pressable
                    key={s.label}
                    style={[styles.pricingOption, { backgroundColor: s.color + "12", borderColor: s.color + "40" }]}
                    onPress={() => { setPrice(String(s.price)); setShowPricing(false); Haptics.selectionAsync(); }}
                  >
                    <Text style={styles.pricingEmoji}>{s.emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.pricingLabel, { color: colors.foreground }]}>{s.label}</Text>
                      <Text style={[styles.pricingSub, { color: colors.mutedForeground }]} numberOfLines={1}>{s.sublabel}</Text>
                    </View>
                    <Text style={[styles.pricingPrice, { color: s.color }]}>€{s.price}</Text>
                  </Pressable>
                ))
              ) : null}
            </View>
          )}
        </View>

        {/* ── Section 5: Category Specs (optional) ── */}
        {hasCatFields && (
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.specHeaderRow}>
              <Text style={[styles.sectionCardLabel, { color: colors.foreground }]}>🔍 {getCatLabel(category)} Details</Text>
              <View style={[styles.optionalBadge, { backgroundColor: colors.primary + "15" }]}>
                <Text style={[styles.optionalText, { color: colors.primary }]}>Optional — helps sell faster</Text>
              </View>
            </View>
            <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }}>
              <CategoryFields category={category} details={details} onChange={setDetail} />
            </View>
          </View>
        )}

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
          <Ionicons name="checkmark-circle-outline" size={20} color={colors.primaryForeground} />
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

  form: { paddingBottom: 120, gap: 12 },

  photoSection: { paddingHorizontal: 16, paddingTop: 16 },
  photoLabelRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  photoCount: { fontSize: 13, fontFamily: "Inter_400Regular" },
  photoRow: { gap: 8, paddingBottom: 8 },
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

  sectionCard: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    gap: 0,
  },
  sectionCardLabel: { fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 4 },
  fieldRow: { paddingVertical: 12, gap: 4 },
  fieldBlock: { paddingVertical: 12, gap: 8 },
  fieldLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.6 },
  fieldInput: { fontSize: 16, fontFamily: "Inter_400Regular", paddingTop: 4 },
  textarea: { height: 80 },
  specHeaderRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 6 },
  optionalBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  optionalText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  priceLabelRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 2 },
  suggestBtn: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, borderWidth: 1 },
  suggestBtnText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  pricingPanel: { marginTop: 4, paddingTop: 12, gap: 8 },
  pricingOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  pricingEmoji: { fontSize: 20 },
  pricingLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  pricingSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  pricingPrice: { fontSize: 18, fontFamily: "Inter_700Bold" },
  priceRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  currencySign: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  priceInput: { flex: 1, fontSize: 18, fontFamily: "Inter_600SemiBold" },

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

  cashNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  cashText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular" },

  publishBtn: {
    marginHorizontal: 16,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  publishText: { fontSize: 16, fontFamily: "Inter_700Bold" },
});
