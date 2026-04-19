import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import { Category, Condition, useListings } from "@/context/ListingsContext";

// ── Category list ─────────────────────────────────────────────────────────────
const CATEGORY_LIST: { value: Category; label: string }[] = [
  { value: "electronics",    label: "Technology & electronics" },
  { value: "vehicles",       label: "Vehicles & cars" },
  { value: "sports",         label: "Sports & leisure" },
  { value: "furniture",      label: "Home & garden" },
  { value: "clothing",       label: "Clothing & fashion" },
  { value: "books",          label: "Movies, books & music" },
  { value: "music",          label: "Music instruments" },
  { value: "baby_kids",      label: "Baby & child" },
  { value: "art",            label: "Collectibles & art" },
  { value: "toys",           label: "Toys & games" },
  { value: "jewelry",        label: "Jewelry & watches" },
  { value: "health_beauty",  label: "Health & beauty" },
  { value: "pets",           label: "Pets" },
  { value: "garden",         label: "Garden & outdoor" },
  { value: "other",          label: "Other" },
];

const getCatLabel = (cat: Category) =>
  CATEGORY_LIST.find((c) => c.value === cat)?.label ?? cat;

// ── Condition list ────────────────────────────────────────────────────────────
const CONDITIONS: { value: Condition; label: string }[] = [
  { value: "new",      label: "New" },
  { value: "like_new", label: "Like new" },
  { value: "good",     label: "Good" },
  { value: "fair",     label: "Fair" },
  { value: "poor",     label: "Poor" },
];

// ── Vehicle-specific dropdown options ─────────────────────────────────────────
const ENGINE_OPTS     = ["Petrol", "Diesel", "Electric", "Hybrid", "LPG", "CNG"];
const GEARBOX_OPTS    = ["Manual", "Automatic", "Semi-automatic"];
const ENV_BADGE_OPTS  = ["Euro 1", "Euro 2", "Euro 3", "Euro 4", "Euro 5", "Euro 6", "Euro 6d"];
const CAR_TYPE_OPTS   = ["Sedan", "Hatchback", "SUV / 4x4", "Coupe", "Cabrio", "Van", "Pickup", "Estate", "Minivan", "Other"];
const DOORS_OPTS      = ["2", "3", "4", "5", "6+"];
const SEATS_OPTS      = ["2", "3", "4", "5", "6", "7", "7+"];
const YEAR_OPTS       = Array.from({ length: 40 }, (_, i) => String(new Date().getFullYear() - i));
const COLOR_OPTS      = ["Black", "White", "Silver", "Grey", "Blue", "Red", "Green", "Orange", "Yellow", "Brown", "Beige", "Other"];

// ── Bottom-sheet dropdown modal ───────────────────────────────────────────────
function DropdownSheet({
  visible, title, options, selected, onSelect, onClose,
}: {
  visible: boolean;
  title: string;
  options: string[];
  selected: string;
  onSelect: (v: string) => void;
  onClose: () => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={ds.overlay} onPress={onClose} />
      <View style={[ds.sheet, { backgroundColor: colors.card, paddingBottom: insets.bottom + 12 }]}>
        <View style={[ds.sheetHandle, { backgroundColor: colors.border }]} />
        <View style={[ds.sheetHeader, { borderBottomColor: colors.border }]}>
          <Text style={[ds.sheetTitle, { color: colors.foreground }]}>{title}</Text>
          <Pressable onPress={onClose} hitSlop={12}>
            <Ionicons name="close" size={22} color={colors.mutedForeground} />
          </Pressable>
        </View>
        <ScrollView showsVerticalScrollIndicator={false}>
          {options.map((opt) => {
            const active = selected === opt;
            return (
              <Pressable
                key={opt}
                style={[ds.sheetRow, { borderBottomColor: colors.border }]}
                onPress={() => { Haptics.selectionAsync(); onSelect(opt); onClose(); }}
              >
                <Text style={[ds.sheetRowText, { color: colors.foreground }]}>{opt}</Text>
                {active && <Ionicons name="checkmark" size={20} color={colors.primary} />}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

const ds = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: "65%", position: "absolute", bottom: 0, left: 0, right: 0 },
  sheetHandle: { width: 36, height: 4, borderRadius: 2, alignSelf: "center", marginTop: 10, marginBottom: 4 },
  sheetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  sheetTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  sheetRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  sheetRowText: { fontSize: 15, fontFamily: "Inter_400Regular" },
});

// ── Input box components ──────────────────────────────────────────────────────
function FieldInput({
  label, value, onChangeText, placeholder, numeric, multiline, maxLength, required, counter,
}: {
  label: string; value: string; onChangeText: (v: string) => void;
  placeholder?: string; numeric?: boolean; multiline?: boolean;
  maxLength?: number; required?: boolean; counter?: boolean;
}) {
  const colors = useColors();
  return (
    <View style={[fi.box, { borderColor: colors.border, backgroundColor: colors.background }]}>
      <Text style={[fi.label, { color: colors.mutedForeground }]}>
        {label}{required ? "*" : ""}
      </Text>
      <TextInput
        style={[fi.input, { color: colors.foreground }, multiline && fi.multilineInput]}
        placeholder={placeholder ?? ""}
        placeholderTextColor={colors.mutedForeground}
        value={value}
        onChangeText={onChangeText}
        keyboardType={numeric ? "number-pad" : "default"}
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
        maxLength={maxLength}
      />
      {counter && maxLength && (
        <Text style={[fi.counter, { color: colors.mutedForeground }]}>
          {value.length}/{maxLength}
        </Text>
      )}
    </View>
  );
}

function DropdownInput({
  label, value, placeholder, onPress, required,
}: {
  label: string; value: string; placeholder: string; onPress: () => void; required?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      style={[fi.box, { borderColor: colors.border, backgroundColor: colors.background }]}
      onPress={onPress}
    >
      <Text style={[fi.label, { color: colors.mutedForeground }]}>
        {label}{required ? "*" : ""}
      </Text>
      <View style={fi.dropRow}>
        <Text style={[fi.dropValue, { color: value ? colors.foreground : colors.mutedForeground }]}>
          {value || placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.mutedForeground} />
      </View>
    </Pressable>
  );
}

const fi = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 12, marginBottom: 10 },
  label: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 4 },
  input: { fontSize: 15, fontFamily: "Inter_400Regular", padding: 0 },
  multilineInput: { minHeight: 90, marginTop: 2 },
  counter: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "right", marginTop: 4 },
  dropRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  dropValue: { fontSize: 15, fontFamily: "Inter_400Regular", flex: 1 },
});

// ── Main screen ───────────────────────────────────────────────────────────────
export default function SellScreen() {
  const colors   = useColors();
  const { user } = useAuth();
  const { addListing, getListing } = useListings();
  const router   = useRouter();
  const insets   = useSafeAreaInsets();
  const params   = useLocalSearchParams<{ cloneId?: string }>();
  const topPad   = Platform.OS === "web" ? 60 : insets.top;
  const botPad   = Platform.OS === "web" ? 20 : insets.bottom;

  // Form state
  const [title,       setTitle]       = useState("");
  const [description, setDescription] = useState("");
  const [price,       setPrice]       = useState("");
  const [financed,    setFinanced]    = useState("");
  const [category,    setCategory]    = useState<Category>("vehicles");
  const [condition,   setCondition]   = useState<Condition>("good");
  const [images,      setImages]      = useState<string[]>([]);
  const [loading,     setLoading]     = useState(false);
  const [autoRepost,     setAutoRepost]     = useState(false);
  const [autoRepostDays, setAutoRepostDays] = useState("7");

  // Vehicle-specific
  const [brand,     setBrand]     = useState("");
  const [model,     setModel]     = useState("");
  const [year,      setYear]      = useState("");
  const [version,   setVersion]   = useState("");
  const [seats,     setSeats]     = useState("");
  const [doors,     setDoors]     = useState("");
  const [hp,        setHp]        = useState("");
  const [carType,   setCarType]   = useState("");
  const [km,        setKm]        = useState("");
  const [engine,    setEngine]    = useState("");
  const [gearbox,   setGearbox]   = useState("");
  const [envBadge,  setEnvBadge]  = useState("");
  const [color,     setColor]     = useState("");

  // Generic extra fields (non-vehicle)
  const [extraBrand, setExtraBrand] = useState("");
  const [extraSize,  setExtraSize]  = useState("");
  const [extraColor, setExtraColor] = useState("");

  // UI state
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [dropdown, setDropdown] = useState<{ title: string; options: string[]; value: string; setter: (v: string) => void } | null>(null);

  // Pre-fill form from clone params
  useEffect(() => {
    if (params.cloneId) {
      const src = getListing(params.cloneId);
      if (src) {
        setTitle(`${src.title} (Copy)`);
        setDescription(src.description ?? "");
        setPrice(String(src.price));
        setCategory(src.category as Category);
        setCondition((src.condition ?? "good") as Condition);
        setImages(src.images ?? []);
        if (src.details) {
          setBrand(src.details.make ?? "");
          setModel(src.details.model ?? "");
          setYear(src.details.year ?? "");
          setVersion(src.details.version ?? "");
          setSeats(src.details.seats ?? "");
          setDoors(src.details.doors ?? "");
          setHp(src.details.horsepower ?? "");
          setCarType(src.details.carType ?? "");
          setKm(src.details.kilometres ?? "");
          setEngine(src.details.fuel ?? "");
          setGearbox(src.details.transmission ?? "");
          setEnvBadge(src.details.envBadge ?? "");
          setColor(src.details.colour ?? "");
          setExtraBrand(src.details.brand ?? "");
          setExtraSize(src.details.size ?? "");
          setExtraColor(src.details.colour ?? "");
        }
      }
    }
  }, [params.cloneId]);

  const openDropdown = (title: string, options: string[], value: string, setter: (v: string) => void) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDropdown({ title, options, value, setter });
  };

  const pickImages = useCallback(async () => {
    if (images.length >= 20) { Alert.alert("Max 20 photos"); return; }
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
  }, [images]);


  const resetForm = () => {
    setTitle("");
    setDescription("");
    setPrice("");
    setFinanced("");
    setCategory("vehicles");
    setCondition("good");
    setImages([]);
    setBrand(""); setModel(""); setYear(""); setVersion("");
    setSeats(""); setDoors(""); setHp(""); setCarType("");
    setKm(""); setEngine(""); setGearbox(""); setEnvBadge(""); setColor("");
    setExtraBrand(""); setExtraSize(""); setExtraColor("");
    setAutoRepost(false); setAutoRepostDays("7");
  };

  const handlePublish = async () => {
    if (!user) { router.push("/auth"); return; }
    if (!title.trim()) { Alert.alert("Please add a title."); return; }
    if (!price || isNaN(parseFloat(price))) { Alert.alert("Please enter a valid price."); return; }
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const details: Record<string, string> = {};
      if (category === "vehicles") {
        if (brand)    details.make         = brand;
        if (model)    details.model        = model;
        if (year)     details.year         = year;
        if (version)  details.version      = version;
        if (seats)    details.seats        = seats;
        if (doors)    details.doors        = doors;
        if (hp)       details.horsepower   = hp;
        if (carType)  details.carType      = carType;
        if (km)       details.kilometres   = km;
        if (engine)   details.fuel         = engine;
        if (gearbox)  details.transmission = gearbox;
        if (envBadge) details.envBadge     = envBadge;
        if (color)    details.colour       = color;
      } else {
        if (extraBrand) details.brand  = extraBrand;
        if (extraSize)  details.size   = extraSize;
        if (extraColor) details.colour = extraColor;
      }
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
        autoRepost,
        autoRepostDays: autoRepost ? parseInt(autoRepostDays, 10) || 7 : undefined,
        details: Object.keys(details).length > 0 ? details : undefined,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      resetForm();
      router.push("/(tabs)" as any);
    } finally {
      setLoading(false);
    }
  };

  // ── Not logged in ────────────────────────────────────────────────────────────
  if (!user) {
    return (
      <View style={[styles.authWall, { backgroundColor: colors.background, paddingTop: topPad + 60 }]}>
        <Ionicons name="storefront-outline" size={64} color={colors.mutedForeground} />
        <Text style={[styles.authTitle, { color: colors.foreground }]}>Start Selling</Text>
        <Text style={[styles.authSub, { color: colors.mutedForeground }]}>Create an account to list your items</Text>
        <Pressable style={[styles.authBtn, { backgroundColor: colors.primary }]} onPress={() => router.push("/auth")}>
          <Text style={[styles.authBtnText, { color: colors.primaryForeground }]}>Log In / Sign Up</Text>
        </Pressable>
      </View>
    );
  }

  // ── Category picker full screen ──────────────────────────────────────────────
  if (showCategoryPicker) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.background }]}>
        <View style={[styles.cpHeader, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
          <Pressable onPress={() => setShowCategoryPicker(false)} hitSlop={12}>
            <Ionicons name="arrow-back" size={22} color={colors.foreground} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ paddingBottom: botPad + 24 }}>
          <Text style={[styles.cpTitle, { color: colors.foreground }]}>Select a category</Text>
          {CATEGORY_LIST.map((cat) => {
            const active = category === cat.value;
            return (
              <Pressable
                key={cat.value}
                style={[styles.cpRow, { borderBottomColor: colors.border }]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setCategory(cat.value);
                  setBrand(""); setModel(""); setYear(""); setVersion("");
                  setSeats(""); setDoors(""); setHp(""); setCarType("");
                  setKm(""); setEngine(""); setGearbox(""); setEnvBadge(""); setColor("");
                  setExtraBrand(""); setExtraSize(""); setExtraColor("");
                  setShowCategoryPicker(false);
                }}
              >
                <Text style={[styles.cpRowText, { color: colors.foreground }]}>{cat.label}</Text>
                {active ? (
                  <View style={[styles.cpRadioActive, { borderColor: colors.primary }]}>
                    <View style={[styles.cpRadioDot, { backgroundColor: colors.primary }]} />
                  </View>
                ) : (
                  <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    );
  }

  // ── Main form ────────────────────────────────────────────────────────────────
  const isVehicle = category === "vehicles";

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Item details</Text>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={[styles.exitBtn, { color: colors.foreground }]}>Exit</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.form, { paddingBottom: botPad + 100 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Photo strip ─── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.photoStrip}
        >
          {/* Main photo slot */}
          {images.length > 0 ? (
            <Pressable
              style={[styles.photoMain, { borderColor: colors.border, backgroundColor: colors.muted }]}
              onPress={() => setImages((prev) => prev.filter((_, i) => i !== 0))}
            >
              <Image source={{ uri: images[0] }} style={styles.photoImg} resizeMode="cover" />
              <View style={[styles.mainPhotoLabel, { backgroundColor: "rgba(0,0,0,0.42)" }]}>
                <Text style={styles.mainPhotoText}>Main photo</Text>
              </View>
            </Pressable>
          ) : (
            <Pressable
              style={[styles.photoMain, { borderColor: colors.primary, borderWidth: 2, backgroundColor: colors.muted }]}
              onPress={pickImages}
            >
              <Ionicons name="images-outline" size={32} color={colors.primary} />
              <View style={[styles.mainPhotoLabel, { backgroundColor: colors.primary + "CC" }]}>
                <Text style={styles.mainPhotoText}>Main photo</Text>
              </View>
            </Pressable>
          )}

          {/* Additional images */}
          {images.slice(1).map((uri, i) => (
            <Pressable
              key={i}
              style={[styles.photoSlot, { borderColor: colors.border }]}
              onPress={() => setImages((prev) => prev.filter((_, idx) => idx !== i + 1))}
            >
              <Image source={{ uri }} style={styles.photoImg} resizeMode="cover" />
            </Pressable>
          ))}

          {/* Empty slots + add button */}
          {images.length < 20 && [0, 1].map((_, i) => {
            if (images.length - 1 + i >= 2) return null;
            return (
              <Pressable
                key={`empty-${i}`}
                style={[styles.photoSlot, { borderColor: colors.border, backgroundColor: colors.muted }]}
                onPress={pickImages}
              >
                <Ionicons name="image-outline" size={28} color={colors.mutedForeground} />
              </Pressable>
            );
          })}

          {/* Add more */}
          {images.length >= 2 && images.length < 20 && (
            <Pressable
              style={[styles.photoSlot, { borderColor: colors.border, backgroundColor: colors.muted }]}
              onPress={pickImages}
            >
              <Ionicons name="add" size={28} color={colors.mutedForeground} />
            </Pressable>
          )}
        </ScrollView>

        {/* ── Basic information ─── */}
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Basic information</Text>

        {/* Category */}
        <DropdownInput
          label="Category"
          value={getCatLabel(category)}
          placeholder="Select a category"
          required
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setShowCategoryPicker(true); }}
        />

        {/* Condition */}
        <DropdownInput
          label="Condition"
          value={CONDITIONS.find((c) => c.value === condition)?.label ?? ""}
          placeholder="Select condition"
          required
          onPress={() => openDropdown("Condition", CONDITIONS.map((c) => c.label), CONDITIONS.find((c) => c.value === condition)?.label ?? "", (v) => {
            const found = CONDITIONS.find((c) => c.label === v);
            if (found) setCondition(found.value);
          })}
        />

        {/* Vehicle-specific basic fields */}
        {isVehicle && (
          <>
            <DropdownInput
              label="Brand"
              value={brand}
              placeholder="Select brand"
              required
              onPress={() => openDropdown("Brand", ["Audi","BMW","Citroën","Dacia","Ferrari","Fiat","Ford","Honda","Hyundai","Kia","Lamborghini","Land Rover","Mazda","Mercedes-Benz","Mini","Mitsubishi","Nissan","Opel","Peugeot","Porsche","Renault","SEAT","Skoda","Suzuki","Toyota","Volkswagen","Volvo","Other"], brand, setBrand)}
            />
            <FieldInput label="Model" value={model} onChangeText={setModel} placeholder="e.g. Golf, 3 Series" required />
            <DropdownInput
              label="Year"
              value={year}
              placeholder="Select year"
              required
              onPress={() => openDropdown("Year", YEAR_OPTS, year, setYear)}
            />
          </>
        )}

        {/* Non-vehicle brand */}
        {!isVehicle && (
          <FieldInput label="Brand" value={extraBrand} onChangeText={setExtraBrand} placeholder="e.g. Apple, Nike, IKEA" />
        )}

        {/* ── Title ─── */}
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Title</Text>
        <FieldInput
          label="Title"
          value={title}
          onChangeText={setTitle}
          placeholder="What are you selling?"
          required
          maxLength={50}
          counter
        />

        {/* ── Category details ─── */}
        {isVehicle && (
          <>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Car details</Text>
            <DropdownInput
              label="Version"
              value={version}
              placeholder="e.g. GTI, TDI Sport"
              onPress={() => openDropdown("Version", ["Base","Sport","Comfort","Luxury","GT","GTI","TDI","TSI","Other"], version, setVersion)}
            />
            <DropdownInput
              label="Number of seats"
              value={seats}
              placeholder="Select seats"
              required
              onPress={() => openDropdown("Number of seats", SEATS_OPTS, seats, setSeats)}
            />
            <DropdownInput
              label="Number of doors"
              value={doors}
              placeholder="Select doors"
              onPress={() => openDropdown("Number of doors", DOORS_OPTS, doors, setDoors)}
            />
            <FieldInput label="Horsepower" value={hp} onChangeText={setHp} placeholder="e.g. 150" numeric />
            <DropdownInput
              label="Car type"
              value={carType}
              placeholder="Select type"
              onPress={() => openDropdown("Car type", CAR_TYPE_OPTS, carType, setCarType)}
            />
            <FieldInput label="Km" value={km} onChangeText={setKm} placeholder="e.g. 45000" numeric />
            <DropdownInput
              label="Engine"
              value={engine}
              placeholder="Select engine"
              onPress={() => openDropdown("Engine", ENGINE_OPTS, engine, setEngine)}
            />
            <DropdownInput
              label="Gear box"
              value={gearbox}
              placeholder="Select gearbox"
              onPress={() => openDropdown("Gear box", GEARBOX_OPTS, gearbox, setGearbox)}
            />
            <DropdownInput
              label="Environmental badge"
              value={envBadge}
              placeholder="Select badge"
              onPress={() => openDropdown("Environmental badge", ENV_BADGE_OPTS, envBadge, setEnvBadge)}
            />
            <DropdownInput
              label="Color"
              value={color}
              placeholder="Select color"
              onPress={() => openDropdown("Color", COLOR_OPTS, color, setColor)}
            />
          </>
        )}

        {/* Non-vehicle extra fields */}
        {!isVehicle && (
          <>
            <FieldInput label="Size" value={extraSize} onChangeText={setExtraSize} placeholder="e.g. L, EU 42, 120×80cm" />
            <FieldInput label="Colour" value={extraColor} onChangeText={setExtraColor} placeholder="e.g. Black, White" />
          </>
        )}

        {/* ── Description ─── */}
        <View style={[fi.box, { borderColor: colors.border, backgroundColor: colors.background }]}>
          <Text style={[fi.label, { color: colors.mutedForeground }]}>Description</Text>
          <TextInput
            style={[fi.input, fi.multilineInput, { color: colors.foreground }]}
            placeholder="Describe your item — condition, defects, reason for selling…"
            placeholderTextColor={colors.mutedForeground}
            value={description}
            onChangeText={setDescription}
            multiline
            textAlignVertical="top"
            maxLength={2000}
          />
          <Text style={[fi.counter, { color: colors.mutedForeground }]}>{description.length}/2000</Text>
        </View>

        {/* ── Price ─── */}
        <View style={[fi.box, { borderColor: colors.border, backgroundColor: colors.background }]}>
          <Text style={[fi.label, { color: colors.mutedForeground }]}>Price*</Text>
          <View style={styles.priceRow}>
            <TextInput
              style={[fi.input, { flex: 1, color: colors.foreground }]}
              placeholder="0"
              placeholderTextColor={colors.mutedForeground}
              value={price}
              onChangeText={setPrice}
              keyboardType="decimal-pad"
            />
            <Text style={[styles.currency, { color: colors.mutedForeground }]}>€</Text>
          </View>
        </View>

        {/* Financed price (vehicles only) */}
        {isVehicle && (
          <View style={[fi.box, { borderColor: colors.border, backgroundColor: colors.background }]}>
            <Text style={[fi.label, { color: colors.mutedForeground }]}>Financed price</Text>
            <View style={styles.priceRow}>
              <TextInput
                style={[fi.input, { flex: 1, color: colors.foreground }]}
                placeholder="0"
                placeholderTextColor={colors.mutedForeground}
                value={financed}
                onChangeText={setFinanced}
                keyboardType="decimal-pad"
              />
              <Text style={[styles.currency, { color: colors.mutedForeground }]}>€</Text>
            </View>
          </View>
        )}

        {/* Auto-repost toggle */}
        <View style={[styles.repostBox, { borderColor: colors.border, backgroundColor: colors.card }]}>
          <View style={styles.repostLeft}>
            <Ionicons name="refresh-circle-outline" size={22} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.repostTitle, { color: colors.foreground }]}>Auto-Repost</Text>
              <Text style={[styles.repostSub, { color: colors.mutedForeground }]}>Automatically repost this listing every {autoRepostDays} days</Text>
            </View>
          </View>
          <Pressable
            style={[styles.toggle, { backgroundColor: autoRepost ? colors.primary : colors.border }]}
            onPress={() => { Haptics.selectionAsync(); setAutoRepost((v) => !v); }}
          >
            <View style={[styles.toggleThumb, { transform: [{ translateX: autoRepost ? 18 : 2 }] }]} />
          </Pressable>
        </View>

        {autoRepost && (
          <View style={[fi.box, { borderColor: colors.border, backgroundColor: colors.background }]}>
            <Text style={[fi.label, { color: colors.mutedForeground }]}>Repost every (days)</Text>
            <TextInput
              style={[fi.input, { color: colors.foreground }]}
              value={autoRepostDays}
              onChangeText={setAutoRepostDays}
              keyboardType="number-pad"
              placeholder="7"
              placeholderTextColor={colors.mutedForeground}
            />
          </View>
        )}

      </ScrollView>

      {/* Fixed bottom button */}
      <View style={[styles.bottomBar, { paddingBottom: botPad + 12, backgroundColor: colors.background, borderTopColor: colors.border }]}>
        <Pressable
          style={({ pressed }) => [styles.bottomBtn, { backgroundColor: colors.primary, opacity: pressed || loading ? 0.85 : 1 }]}
          onPress={handlePublish}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator size="small" color={colors.primaryForeground} />
            : <Text style={[styles.bottomBtnText, { color: colors.primaryForeground }]}>Post Listing</Text>
          }
        </Pressable>
      </View>

      {/* Dropdown bottom sheet */}
      {dropdown && (
        <DropdownSheet
          visible={!!dropdown}
          title={dropdown.title}
          options={dropdown.options}
          selected={dropdown.value}
          onSelect={dropdown.setter}
          onClose={() => setDropdown(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },

  authWall: { flex: 1, alignItems: "center", paddingHorizontal: 32, gap: 16 },
  authTitle: { fontSize: 24, fontFamily: "Inter_700Bold" },
  authSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  authBtn: { paddingHorizontal: 32, paddingVertical: 14, borderRadius: 25, marginTop: 8 },
  authBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  exitBtn: { fontSize: 16, fontFamily: "Inter_400Regular" },

  form: { paddingHorizontal: 16, paddingTop: 16, gap: 0 },

  // Photos
  photoStrip: { paddingLeft: 0, paddingRight: 16, paddingBottom: 16, paddingTop: 4, gap: 8, flexDirection: "row", alignItems: "center" },
  photoMain: {
    width: 140, height: 110, borderRadius: 12, overflow: "hidden",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderStyle: "dashed",
  },
  photoSlot: {
    width: 110, height: 110, borderRadius: 12, overflow: "hidden",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderStyle: "dashed",
  },
  photoImg: { width: "100%", height: "100%", position: "absolute" },
  mainPhotoLabel: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    paddingVertical: 5, alignItems: "center",
  },
  mainPhotoText: { color: "#fff", fontSize: 12, fontFamily: "Inter_600SemiBold" },

  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold", marginBottom: 12, marginTop: 8 },

  priceRow: { flexDirection: "row", alignItems: "center" },
  currency: { fontSize: 17, fontFamily: "Inter_400Regular", paddingLeft: 8 },

  repostBox: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 10 },
  repostLeft: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  repostTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  repostSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  toggle: { width: 42, height: 24, borderRadius: 12, justifyContent: "center" },
  toggleThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff", shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },

  bottomBar: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  bottomBtn: {
    borderRadius: 50, paddingVertical: 16,
    alignItems: "center", justifyContent: "center",
  },
  bottomBtnText: { fontSize: 16, fontFamily: "Inter_700Bold" },

  // Category picker
  cpHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cpTitle: { fontSize: 24, fontFamily: "Inter_700Bold", marginHorizontal: 16, marginTop: 24, marginBottom: 8 },
  cpRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cpRowText: { fontSize: 15, fontFamily: "Inter_400Regular" },
  cpRadioActive: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  cpRadioDot: { width: 10, height: 10, borderRadius: 5 },
});
