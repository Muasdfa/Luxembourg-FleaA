import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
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
import { useLanguage, Language, LANGUAGES } from "@/context/LanguageContext";
import { useTheme, ThemeMode } from "@/context/ThemeContext";

type RowProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress: () => void;
  danger?: boolean;
  badge?: string;
};

function SettingsRow({ icon, label, value, onPress, danger, badge }: RowProps) {
  const colors = useColors();
  return (
    <Pressable
      style={({ pressed }) => [styles.row, { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
      onPress={onPress}
    >
      <View style={[styles.rowIcon, { backgroundColor: danger ? colors.destructive + "20" : colors.secondary, borderRadius: 8 }]}>
        <Ionicons name={icon} size={18} color={danger ? colors.destructive : colors.primary} />
      </View>
      <Text style={[styles.rowLabel, { color: danger ? colors.destructive : colors.foreground }]}>{label}</Text>
      {badge && (
        <View style={[styles.badge, { backgroundColor: colors.verified }]}>
          <Text style={[styles.badgeText, { color: colors.verifiedForeground }]}>{badge}</Text>
        </View>
      )}
      {value && <Text style={[styles.rowValue, { color: colors.mutedForeground }]}>{value}</Text>}
      {!danger && <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />}
    </Pressable>
  );
}

export default function MoreScreen() {
  const colors = useColors();
  const { t, language, setLanguage } = useLanguage();
  const { themeMode, setThemeMode } = useTheme();
  const { user, logout, updateProfile } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const [editModal, setEditModal] = useState(false);
  const [langModal, setLangModal] = useState(false);
  const [themeModal, setThemeModal] = useState(false);
  const [editName, setEditName] = useState(user?.name || "");
  const [editEmail, setEditEmail] = useState(user?.email || "");
  const [editPhone, setEditPhone] = useState(user?.phone || "");

  const THEME_OPTIONS: { mode: ThemeMode; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { mode: "light", label: t.lightMode, icon: "sunny-outline" },
    { mode: "dark", label: t.darkMode, icon: "moon-outline" },
    { mode: "system", label: "System", icon: "phone-portrait-outline" },
  ];

  const handleSaveProfile = async () => {
    await updateProfile({ name: editName, email: editEmail, phone: editPhone });
    setEditModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleLogout = () => {
    Alert.alert(t.logout, "Are you sure?", [
      { text: t.cancel, style: "cancel" },
      { text: t.logout, style: "destructive", onPress: logout },
    ]);
  };

  const verStatus = user?.verificationStatus;
  const verLabel =
    verStatus === "approved" ? t.verificationApproved :
    verStatus === "pending" ? t.verificationPending :
    verStatus === "rejected" ? t.verificationRejected :
    t.notVerified;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: topInset + 8 }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>{t.more}</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 100 : 100 }}>
        {user ? (
          <>
            {/* Profile Card */}
            <Pressable
              style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => {
                setEditName(user.name);
                setEditEmail(user.email);
                setEditPhone(user.phone);
                setEditModal(true);
              }}
            >
              <View style={[styles.bigAvatar, { backgroundColor: colors.primary }]}>
                <Text style={[styles.bigAvatarText, { color: colors.primaryForeground }]}>
                  {user.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.profileInfo}>
                <View style={styles.nameRow}>
                  <Text style={[styles.profileName, { color: colors.foreground }]}>{user.name}</Text>
                  {verStatus === "approved" && (
                    <View style={[styles.verBadge, { backgroundColor: colors.verified }]}>
                      <Ionicons name="checkmark-circle" size={12} color={colors.verifiedForeground} />
                      <Text style={[styles.verText, { color: colors.verifiedForeground }]}>Verified</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.profileEmail, { color: colors.mutedForeground }]}>{user.email}</Text>
                {user.isAdmin && (
                  <View style={[styles.adminBadge, { backgroundColor: colors.primary }]}>
                    <Text style={[styles.adminText, { color: colors.primaryForeground }]}>Admin</Text>
                  </View>
                )}
              </View>
              <Ionicons name="pencil-outline" size={18} color={colors.mutedForeground} />
            </Pressable>

            <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>ACCOUNT</Text>
              <SettingsRow icon="shield-checkmark-outline" label={t.verification} value={verLabel} onPress={() => router.push("/verification")} badge={verStatus === "approved" ? "✓" : undefined} />
              {user.isAdmin && (
                <SettingsRow icon="people-outline" label="Admin Panel" onPress={() => router.push("/admin")} />
              )}
            </View>
          </>
        ) : (
          <Pressable
            style={[styles.loginCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}
            onPress={() => router.push("/auth")}
          >
            <View style={[styles.loginIcon, { backgroundColor: colors.primary, borderRadius: 20 }]}>
              <Ionicons name="person-outline" size={24} color={colors.primaryForeground} />
            </View>
            <View style={styles.loginInfo}>
              <Text style={[styles.loginTitle, { color: colors.foreground }]}>Login / Register</Text>
              <Text style={[styles.loginSub, { color: colors.mutedForeground }]}>Join SELLO Luxembourg</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
          </Pressable>
        )}

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>PREFERENCES</Text>
          <SettingsRow
            icon="language-outline"
            label={t.language}
            value={LANGUAGES.find((l) => l.code === language)?.name}
            onPress={() => setLangModal(true)}
          />
          <SettingsRow
            icon="moon-outline"
            label={t.theme}
            value={themeMode === "dark" ? t.darkMode : themeMode === "light" ? t.lightMode : "System"}
            onPress={() => setThemeModal(true)}
          />
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>LEGAL</Text>
          <SettingsRow icon="document-text-outline" label={t.privacyPolicy} onPress={() => router.push("/privacy")} />
          <SettingsRow icon="newspaper-outline" label={t.termsOfService} onPress={() => router.push("/terms")} />
        </View>

        {user && (
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <SettingsRow icon="log-out-outline" label={t.logout} onPress={handleLogout} danger />
          </View>
        )}

        <Text style={[styles.version, { color: colors.mutedForeground }]}>SELLO v1.0 · Luxembourg 🇱🇺</Text>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={editModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Pressable onPress={() => setEditModal(false)}>
              <Text style={[styles.modalCancel, { color: colors.mutedForeground }]}>{t.cancel}</Text>
            </Pressable>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>{t.profile}</Text>
            <Pressable onPress={handleSaveProfile}>
              <Text style={[styles.modalSave, { color: colors.primary }]}>{t.save}</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{t.name}</Text>
            <TextInput
              style={[styles.fieldInput, { backgroundColor: colors.secondary, borderColor: colors.border, borderRadius: colors.radius - 4, color: colors.foreground }]}
              value={editName}
              onChangeText={setEditName}
              placeholderTextColor={colors.mutedForeground}
            />
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{t.email}</Text>
            <TextInput
              style={[styles.fieldInput, { backgroundColor: colors.secondary, borderColor: colors.border, borderRadius: colors.radius - 4, color: colors.foreground }]}
              value={editEmail}
              onChangeText={setEditEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholderTextColor={colors.mutedForeground}
            />
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{t.phone}</Text>
            <TextInput
              style={[styles.fieldInput, { backgroundColor: colors.secondary, borderColor: colors.border, borderRadius: colors.radius - 4, color: colors.foreground }]}
              value={editPhone}
              onChangeText={setEditPhone}
              keyboardType="phone-pad"
              placeholderTextColor={colors.mutedForeground}
            />
          </ScrollView>
        </View>
      </Modal>

      {/* Language Modal */}
      <Modal visible={langModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Pressable onPress={() => setLangModal(false)}>
              <Text style={[styles.modalCancel, { color: colors.mutedForeground }]}>{t.cancel}</Text>
            </Pressable>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>{t.language}</Text>
            <View style={{ width: 60 }} />
          </View>
          <View style={styles.langList}>
            {LANGUAGES.map((lang) => (
              <Pressable
                key={lang.code}
                style={[styles.langRow, { borderBottomColor: colors.border }]}
                onPress={() => { setLanguage(lang.code as Language); setLangModal(false); }}
              >
                <Text style={{ fontSize: 24 }}>{lang.flag}</Text>
                <Text style={[styles.langName, { color: colors.foreground }]}>{lang.name}</Text>
                {language === lang.code && (
                  <Ionicons name="checkmark" size={20} color={colors.primary} />
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      {/* Theme Modal */}
      <Modal visible={themeModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Pressable onPress={() => setThemeModal(false)}>
              <Text style={[styles.modalCancel, { color: colors.mutedForeground }]}>{t.cancel}</Text>
            </Pressable>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>{t.theme}</Text>
            <View style={{ width: 60 }} />
          </View>
          <View style={styles.langList}>
            {THEME_OPTIONS.map((opt) => (
              <Pressable
                key={opt.mode}
                style={[styles.langRow, { borderBottomColor: colors.border }]}
                onPress={() => { setThemeMode(opt.mode); setThemeModal(false); }}
              >
                <Ionicons name={opt.icon} size={24} color={colors.foreground} />
                <Text style={[styles.langName, { color: colors.foreground }]}>{opt.label}</Text>
                {themeMode === opt.mode && (
                  <Ionicons name="checkmark" size={20} color={colors.primary} />
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1 },
  title: { fontSize: 24, fontFamily: "Inter_700Bold" },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    margin: 16,
    borderWidth: 1,
    borderRadius: 16,
    gap: 12,
  },
  bigAvatar: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  bigAvatarText: { fontSize: 24, fontFamily: "Inter_700Bold" },
  profileInfo: { flex: 1, gap: 4 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  profileName: { fontSize: 18, fontFamily: "Inter_700Bold" },
  verBadge: { flexDirection: "row", alignItems: "center", borderRadius: 12, paddingHorizontal: 6, paddingVertical: 2, gap: 3 },
  verText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  adminBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, alignSelf: "flex-start" },
  adminText: { fontSize: 10, fontFamily: "Inter_700Bold" },
  profileEmail: { fontSize: 13, fontFamily: "Inter_400Regular" },
  loginCard: {
    flexDirection: "row",
    alignItems: "center",
    margin: 16,
    padding: 16,
    borderWidth: 1,
    gap: 12,
  },
  loginIcon: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  loginInfo: { flex: 1, gap: 2 },
  loginTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  loginSub: { fontSize: 13, fontFamily: "Inter_400Regular" },
  section: { marginHorizontal: 16, marginTop: 12, borderWidth: 1, borderRadius: 16, overflow: "hidden" },
  sectionTitle: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, gap: 12 },
  rowIcon: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  rowLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  rowValue: { fontSize: 13, fontFamily: "Inter_400Regular" },
  badge: { borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2 },
  badgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  version: { textAlign: "center", fontSize: 12, fontFamily: "Inter_400Regular", paddingVertical: 24 },
  modal: { flex: 1 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomWidth: 1 },
  modalTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  modalCancel: { fontSize: 15, fontFamily: "Inter_400Regular" },
  modalSave: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  modalContent: { padding: 16 },
  fieldLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 16, marginBottom: 6 },
  fieldInput: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: "Inter_400Regular" },
  langList: {},
  langRow: { flexDirection: "row", alignItems: "center", padding: 16, borderBottomWidth: 1, gap: 14 },
  langName: { flex: 1, fontSize: 16, fontFamily: "Inter_400Regular" },
});
