import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useState } from "react";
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
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { LUXEMBOURG_CITIES_SORTED } from "@/constants/cities";

type Section = "main" | "edit-name" | "edit-email" | "edit-phone" | "change-password" | "edit-city";

export default function AccountSettingsScreen() {
  const colors = useColors();
  const { user, updateProfile, deleteAccount, logout } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const [section, setSection] = useState<Section>("main");
  const [value, setValue] = useState("");
  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [saving, setSaving] = useState(false);
  const [showCityModal, setShowCityModal] = useState(false);
  const [citySearch, setCitySearch] = useState("");

  if (!user) {
    router.replace("/auth");
    return null;
  }

  const openEdit = (s: Section, current?: string) => {
    setValue(current || "");
    setSection(s);
  };

  const handleSave = async () => {
    setSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (section === "edit-name") await updateProfile({ name: value });
    if (section === "edit-email") await updateProfile({ email: value.toLowerCase() });
    if (section === "edit-phone") await updateProfile({ phone: value });
    if (section === "edit-city") await updateProfile({ city: value });
    if (section === "change-password") {
      if (newPass.length < 6) {
        Alert.alert("Error", "Password must be at least 6 characters.");
        setSaving(false);
        return;
      }
      if (newPass !== confirmPass) {
        Alert.alert("Error", "Passwords do not match.");
        setSaving(false);
        return;
      }
      // In a real app this would validate the current password
    }
    setSaving(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSection("main");
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Account",
      "This will permanently delete your account and all your listings. This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Account",
          style: "destructive",
          onPress: async () => {
            await deleteAccount();
            router.replace("/welcome");
          },
        },
      ]
    );
  };

  const handleChangeAvatar = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const uri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
      await updateProfile({ avatar: uri });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const handleLogout = () => {
    Alert.alert("Log Out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Log Out", style: "destructive", onPress: () => { logout(); router.replace("/welcome"); } },
    ]);
  };

  // Edit sub-page
  if (section !== "main") {
    const titles: Record<Section, string> = {
      "main": "",
      "edit-name": "Change Name",
      "edit-email": "Change Email",
      "edit-phone": "Change Phone",
      "change-password": "Change Password",
      "edit-city": "Change City",
    };
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: topInset + 8 }]}>
          <Pressable onPress={() => setSection("main")}>
            <Ionicons name="arrow-back" size={24} color={colors.foreground} />
          </Pressable>
          <Text style={[styles.title, { color: colors.foreground }]}>{titles[section]}</Text>
          <Pressable onPress={handleSave} disabled={saving}>
            <Text style={[styles.saveBtn, { color: saving ? colors.mutedForeground : colors.primary }]}>
              {saving ? "Saving..." : "Save"}
            </Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          {section === "change-password" ? (
            <>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Current Password</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.inputBackground, borderColor: colors.border, color: colors.foreground, borderRadius: colors.radius }]}
                value={currentPass}
                onChangeText={setCurrentPass}
                secureTextEntry
                placeholder="Current password"
                placeholderTextColor={colors.mutedForeground}
              />
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>New Password</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.inputBackground, borderColor: colors.border, color: colors.foreground, borderRadius: colors.radius }]}
                value={newPass}
                onChangeText={setNewPass}
                secureTextEntry
                placeholder="Min. 6 characters"
                placeholderTextColor={colors.mutedForeground}
              />
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Confirm New Password</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.inputBackground, borderColor: colors.border, color: colors.foreground, borderRadius: colors.radius }]}
                value={confirmPass}
                onChangeText={setConfirmPass}
                secureTextEntry
                placeholder="Repeat new password"
                placeholderTextColor={colors.mutedForeground}
              />
            </>
          ) : (
            <>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                {section === "edit-name" ? "Full Name" : section === "edit-email" ? "Email Address" : "Phone Number"}
              </Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.inputBackground, borderColor: colors.border, color: colors.foreground, borderRadius: colors.radius }]}
                value={value}
                onChangeText={setValue}
                keyboardType={section === "edit-email" ? "email-address" : section === "edit-phone" ? "phone-pad" : "default"}
                autoCapitalize={section === "edit-name" ? "words" : "none"}
                autoFocus
                placeholder={section === "edit-email" ? "your@email.com" : section === "edit-phone" ? "+352 ..." : "Your name"}
                placeholderTextColor={colors.mutedForeground}
              />
            </>
          )}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: topInset + 8 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.title, { color: colors.foreground }]}>Account Settings</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 60 }}>
        {/* Avatar */}
        <Pressable style={styles.avatarSection} onPress={handleChangeAvatar}>
          <View style={styles.avatarWrap}>
            <View style={[styles.avatarCircle, { backgroundColor: colors.primary }]}>
              {user.avatar ? (
                <Image source={{ uri: user.avatar }} style={styles.avatarImg} />
              ) : (
                <Text style={[styles.avatarLetter, { color: colors.primaryForeground }]}>
                  {user.name.charAt(0).toUpperCase()}
                </Text>
              )}
            </View>
            <View style={[styles.avatarCameraBtn, { backgroundColor: colors.primary, borderColor: colors.card }]}>
              <Ionicons name="camera" size={13} color="#fff" />
            </View>
          </View>
          <Text style={[styles.avatarChangeText, { color: colors.primary }]}>Change Profile Photo</Text>
        </Pressable>

        {/* Profile section */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>PROFILE</Text>
          <Row icon="person-outline" label="Name" value={user.name} onPress={() => openEdit("edit-name", user.name)} colors={colors} />
          <Row icon="mail-outline" label="Email" value={user.email} onPress={() => openEdit("edit-email", user.email)} colors={colors} />
          <Row icon="call-outline" label="Phone" value={user.phone} onPress={() => openEdit("edit-phone", user.phone)} colors={colors} />
          <Row icon="location-outline" label="City" value={user.city || "Luxembourg City"} onPress={() => setShowCityModal(true)} colors={colors} />
        </View>

        {/* Security */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>SECURITY</Text>
          <Row icon="lock-closed-outline" label="Change Password" onPress={() => setSection("change-password")} colors={colors} />
        </View>

        {/* Danger zone */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>ACCOUNT</Text>
          <Pressable
            style={({ pressed }) => [styles.row, { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
            onPress={handleLogout}
          >
            <View style={[styles.rowIcon, { backgroundColor: colors.secondary }]}>
              <Ionicons name="log-out-outline" size={18} color={colors.foreground} />
            </View>
            <Text style={[styles.rowLabel, { color: colors.foreground }]}>Log Out</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.row, { borderBottomColor: "transparent", opacity: pressed ? 0.7 : 1 }]}
            onPress={handleDelete}
          >
            <View style={[styles.rowIcon, { backgroundColor: colors.destructive + "15" }]}>
              <Ionicons name="trash-outline" size={18} color={colors.destructive} />
            </View>
            <Text style={[styles.rowLabel, { color: colors.destructive }]}>Delete Account</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
          </Pressable>
        </View>

        <View style={[styles.deleteWarning, { backgroundColor: colors.destructive + "08", borderColor: colors.destructive + "30", borderRadius: colors.radius }]}>
          <Ionicons name="warning-outline" size={16} color={colors.destructive} />
          <Text style={[styles.deleteWarningText, { color: colors.destructive }]}>
            Deleting your account is permanent and cannot be undone. All listings and conversations will be removed.
          </Text>
        </View>
      </ScrollView>

      {/* City picker modal */}
      <Modal visible={showCityModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Select Your City</Text>
            <Pressable onPress={() => { setShowCityModal(false); setCitySearch(""); }}>
              <Ionicons name="close" size={24} color={colors.foreground} />
            </Pressable>
          </View>
          <View style={[styles.citySearchBox, { backgroundColor: colors.muted, margin: 16, borderRadius: 10 }]}>
            <Ionicons name="search-outline" size={16} color={colors.mutedForeground} />
            <TextInput
              style={[styles.citySearchInput, { color: colors.foreground }]}
              placeholder="Search cities…"
              placeholderTextColor={colors.mutedForeground}
              value={citySearch}
              onChangeText={setCitySearch}
              autoFocus
            />
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 50 }}>
            {LUXEMBOURG_CITIES_SORTED.filter((c) =>
              c.toLowerCase().includes(citySearch.toLowerCase())
            ).map((c) => (
              <TouchableOpacity
                key={c}
                style={[styles.cityItem, { borderBottomColor: colors.border }]}
                onPress={async () => {
                  await updateProfile({ city: c });
                  setShowCityModal(false);
                  setCitySearch("");
                }}
              >
                <Ionicons
                  name={(user.city || "Luxembourg City") === c ? "radio-button-on" : "radio-button-off"}
                  size={20}
                  color={(user.city || "Luxembourg City") === c ? colors.primary : colors.mutedForeground}
                />
                <Text style={[styles.cityName, { color: colors.foreground }]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

function Row({ icon, label, value, onPress, colors }: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress: () => void;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.row, { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
      onPress={onPress}
    >
      <View style={[styles.rowIcon, { backgroundColor: colors.secondary }]}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <Text style={[styles.rowLabel, { color: colors.foreground }]}>{label}</Text>
      {value && <Text style={[styles.rowValue, { color: colors.mutedForeground }]} numberOfLines={1}>{value}</Text>}
      <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, gap: 12 },
  title: { flex: 1, fontSize: 17, fontFamily: "Inter_700Bold", textAlign: "center" },
  saveBtn: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  avatarSection: { alignItems: "center", paddingTop: 24, paddingBottom: 8, gap: 10 },
  avatarWrap: { width: 90, height: 90 },
  avatarCircle: { width: 90, height: 90, borderRadius: 45, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  avatarImg: { width: 90, height: 90, borderRadius: 45 },
  avatarLetter: { fontSize: 36, fontFamily: "Inter_700Bold" },
  avatarCameraBtn: { position: "absolute", bottom: 0, right: 0, width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", borderWidth: 2 },
  avatarChangeText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  section: { marginHorizontal: 16, marginTop: 16, borderWidth: 1, borderRadius: 16, overflow: "hidden" },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 15, borderBottomWidth: 1, gap: 12 },
  rowIcon: { width: 34, height: 34, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  rowLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
  rowValue: { fontSize: 14, fontFamily: "Inter_400Regular", maxWidth: 140 },
  fieldLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", textTransform: "uppercase", letterSpacing: 0.5 },
  input: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 14, fontSize: 16, fontFamily: "Inter_400Regular" },
  deleteWarning: { flexDirection: "row", alignItems: "flex-start", gap: 8, padding: 12, margin: 16, borderWidth: 1 },
  deleteWarningText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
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
  citySearchBox: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 13, paddingVertical: 10 },
  citySearchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  cityItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cityName: { fontSize: 15, fontFamily: "Inter_400Regular" },
});
