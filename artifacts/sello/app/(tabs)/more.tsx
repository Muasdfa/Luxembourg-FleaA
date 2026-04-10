import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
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
  desc?: string;
  onPress: () => void;
  danger?: boolean;
  badge?: string;
  rightElement?: React.ReactNode;
  noBorder?: boolean;
};

function SettingsRow({ icon, label, value, onPress, danger, badge, rightElement, noBorder }: RowProps) {
  const colors = useColors();
  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: noBorder ? "transparent" : colors.border, opacity: pressed ? 0.65 : 1 },
      ]}
      onPress={onPress}
    >
      <View style={[
        styles.rowIcon,
        { backgroundColor: danger ? colors.destructive + "15" : colors.secondary },
      ]}>
        <Ionicons name={icon} size={18} color={danger ? colors.destructive : colors.primary} />
      </View>
      <Text style={[styles.rowLabel, { color: danger ? colors.destructive : colors.foreground }]}>{label}</Text>
      {badge && (
        <View style={[styles.badge, { backgroundColor: colors.primary + "20" }]}>
          <Text style={[styles.badgeText, { color: colors.primary }]}>{badge}</Text>
        </View>
      )}
      {rightElement}
      {value && <Text style={[styles.rowValue, { color: colors.mutedForeground }]} numberOfLines={1}>{value}</Text>}
      {!danger && !rightElement && <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />}
    </Pressable>
  );
}

export default function MoreScreen() {
  const colors = useColors();
  const { t, language, setLanguage } = useLanguage();
  const { themeMode, setThemeMode, isDark } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const [langModal, setLangModal] = useState(false);
  const [themeModal, setThemeModal] = useState(false);

  const THEME_OPTIONS: { mode: ThemeMode; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { mode: "light", label: "Light", icon: "sunny-outline" },
    { mode: "dark", label: "Dark", icon: "moon-outline" },
    { mode: "system", label: "System Default", icon: "phone-portrait-outline" },
  ];

  const verStatus = user?.verificationStatus;
  const verLabel =
    verStatus === "approved" ? "Verified ✓" :
    verStatus === "pending" ? "Pending Review" :
    verStatus === "rejected" ? "Rejected" :
    "Not Verified";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: topInset + 8 }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Profile</Text>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {user ? (
          <>
            {/* Profile hero card */}
            <Pressable
              style={[styles.profileCard, { backgroundColor: colors.card, borderBottomColor: colors.border }]}
              onPress={() => router.push("/account-settings")}
            >
              <View style={[styles.avatarCircle, { backgroundColor: colors.primary }]}>
                <Text style={[styles.avatarText, { color: colors.primaryForeground }]}>
                  {user.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.profileInfo}>
                <View style={styles.nameRow}>
                  <Text style={[styles.profileName, { color: colors.foreground }]}>{user.name}</Text>
                  {verStatus === "approved" && (
                    <View style={[styles.verBadge, { backgroundColor: colors.primary }]}>
                      <Ionicons name="checkmark-circle" size={11} color={colors.primaryForeground} />
                      <Text style={[styles.verText, { color: colors.primaryForeground }]}>Verified</Text>
                    </View>
                  )}
                  {user.isAdmin && (
                    <View style={[styles.verBadge, { backgroundColor: colors.boost }]}>
                      <Text style={[styles.verText, { color: colors.boostForeground }]}>Admin</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.profileEmail, { color: colors.mutedForeground }]}>{user.email}</Text>
                {(user.city || user.phone) && (
                  <Text style={[styles.profilePhone, { color: colors.mutedForeground }]}>
                    {[user.city, user.phone].filter(Boolean).join(" · ")}
                  </Text>
                )}
              </View>
              <View style={[styles.editBtn, { backgroundColor: colors.secondary }]}>
                <Ionicons name="settings-outline" size={16} color={colors.mutedForeground} />
              </View>
            </Pressable>

            {/* Boost promo banner */}
            <Pressable style={[styles.boostBanner, { backgroundColor: colors.boost + "12", borderColor: colors.boost + "30" }]}>
              <View style={[styles.boostIcon, { backgroundColor: colors.boost }]}>
                <Ionicons name="rocket-outline" size={18} color={colors.boostForeground} />
              </View>
              <View style={styles.boostInfo}>
                <Text style={[styles.boostTitle, { color: colors.boost }]}>Boost a Listing for €2.99</Text>
                <Text style={[styles.boostSub, { color: colors.mutedForeground }]}>Get 3× more views and sell faster</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.boost} />
            </Pressable>

            {/* Account section */}
            <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>ACCOUNT</Text>
              <SettingsRow
                icon="person-outline"
                label="Account Settings"
                desc="Name, email, password"
                onPress={() => router.push("/account-settings")}
              />
              <SettingsRow
                icon="shield-checkmark-outline"
                label="Verification"
                value={verLabel}
                onPress={() => router.push("/verification")}
              />
              <SettingsRow
                icon="notifications-outline"
                label="Notifications"
                onPress={() => router.push("/notifications")}
                noBorder
              />
            </View>

            {/* Grow section */}
            <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>GROW</Text>
              <SettingsRow
                icon="people-outline"
                label="Invite Friends"
                badge="Free Boosts"
                onPress={() => router.push("/invite")}
              />
              {user.isAdmin && (
                <SettingsRow
                  icon="shield-half-outline"
                  label="Admin Panel"
                  onPress={() => router.push("/admin")}
                  noBorder
                />
              )}
            </View>
          </>
        ) : (
          /* Not logged in */
          <View style={[styles.authCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.authIcon, { backgroundColor: colors.primary + "15" }]}>
              <Ionicons name="person-outline" size={36} color={colors.primary} />
            </View>
            <Text style={[styles.authTitle, { color: colors.foreground }]}>Join SELLO</Text>
            <Text style={[styles.authSub, { color: colors.mutedForeground }]}>
              Create an account to sell items, save favourites, and chat with buyers.
            </Text>
            <Pressable
              style={[styles.authBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
              onPress={() => router.push("/auth?mode=register")}
            >
              <Text style={[styles.authBtnText, { color: colors.primaryForeground }]}>Create Account</Text>
            </Pressable>
            <Pressable onPress={() => router.push("/auth?mode=login")}>
              <Text style={[styles.loginLink, { color: colors.primary }]}>Already have an account? Log In</Text>
            </Pressable>
          </View>
        )}

        {/* Preferences */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>PREFERENCES</Text>
          <SettingsRow
            icon="language-outline"
            label="Language"
            value={LANGUAGES.find((l) => l.code === language)?.name}
            onPress={() => setLangModal(true)}
          />
          <SettingsRow
            icon="moon-outline"
            label="Appearance"
            value={themeMode === "dark" ? "Dark" : themeMode === "light" ? "Light" : "System"}
            onPress={() => setThemeModal(true)}
            noBorder
          />
        </View>

        {/* Legal */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>LEGAL</Text>
          <SettingsRow icon="document-text-outline" label="Privacy Policy" onPress={() => router.push("/privacy")} />
          <SettingsRow icon="newspaper-outline" label="Terms of Service" onPress={() => router.push("/terms")} noBorder />
        </View>

        <View style={styles.footer}>
          <Text style={{ fontSize: 16 }}>🇱🇺</Text>
          <Text style={[styles.footerText, { color: colors.mutedForeground }]}>SELLO v1.0 · Luxembourg</Text>
        </View>
      </ScrollView>

      {/* Language Modal */}
      <Modal visible={langModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <View style={{ width: 48 }} />
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Language</Text>
            <Pressable onPress={() => setLangModal(false)} style={styles.modalClose}>
              <Ionicons name="close" size={20} color={colors.foreground} />
            </Pressable>
          </View>
          <View style={styles.list}>
            {LANGUAGES.map((lang) => (
              <Pressable
                key={lang.code}
                style={[styles.listRow, { borderBottomColor: colors.border }]}
                onPress={() => { setLanguage(lang.code as Language); setLangModal(false); Haptics.selectionAsync(); }}
              >
                <Text style={{ fontSize: 26 }}>{lang.flag}</Text>
                <Text style={[styles.listLabel, { color: colors.foreground }]}>{lang.name}</Text>
                {language === lang.code && (
                  <View style={[styles.checkWrap, { backgroundColor: colors.primary }]}>
                    <Ionicons name="checkmark" size={14} color={colors.primaryForeground} />
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      {/* Theme Modal */}
      <Modal visible={themeModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <View style={{ width: 48 }} />
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Appearance</Text>
            <Pressable onPress={() => setThemeModal(false)} style={styles.modalClose}>
              <Ionicons name="close" size={20} color={colors.foreground} />
            </Pressable>
          </View>
          <View style={styles.list}>
            {THEME_OPTIONS.map((opt) => (
              <Pressable
                key={opt.mode}
                style={[styles.listRow, { borderBottomColor: colors.border }]}
                onPress={() => { setThemeMode(opt.mode); setThemeModal(false); Haptics.selectionAsync(); }}
              >
                <View style={[styles.themeIconWrap, { backgroundColor: colors.secondary }]}>
                  <Ionicons name={opt.icon} size={20} color={colors.foreground} />
                </View>
                <Text style={[styles.listLabel, { color: colors.foreground }]}>{opt.label}</Text>
                {themeMode === opt.mode && (
                  <View style={[styles.checkWrap, { backgroundColor: colors.primary }]}>
                    <Ionicons name="checkmark" size={14} color={colors.primaryForeground} />
                  </View>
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
  header: { paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: 1 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold" },

  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    gap: 14,
  },
  avatarCircle: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 26, fontFamily: "Inter_700Bold" },
  profileInfo: { flex: 1, gap: 3 },
  nameRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 },
  profileName: { fontSize: 18, fontFamily: "Inter_700Bold" },
  profileEmail: { fontSize: 13, fontFamily: "Inter_400Regular" },
  profilePhone: { fontSize: 13, fontFamily: "Inter_400Regular" },
  verBadge: { flexDirection: "row", alignItems: "center", borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2, gap: 3 },
  verText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  editBtn: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },

  boostBanner: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginTop: 12,
    padding: 14,
    borderWidth: 1,
    borderRadius: 14,
    gap: 12,
  },
  boostIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  boostInfo: { flex: 1, gap: 2 },
  boostTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  boostSub: { fontSize: 12, fontFamily: "Inter_400Regular" },

  authCard: {
    margin: 20,
    padding: 28,
    borderWidth: 1,
    borderRadius: 20,
    alignItems: "center",
    gap: 12,
  },
  authIcon: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center" },
  authTitle: { fontSize: 22, fontFamily: "Inter_700Bold" },
  authSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  authBtn: { paddingVertical: 14, paddingHorizontal: 40, marginTop: 4 },
  authBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  loginLink: { fontSize: 14, fontFamily: "Inter_500Medium" },

  section: {
    marginHorizontal: 16,
    marginTop: 12,
    borderWidth: 1,
    borderRadius: 16,
    overflow: "hidden",
  },
  sectionTitle: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 },
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, gap: 12 },
  rowIcon: { width: 34, height: 34, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  rowLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
  rowValue: { fontSize: 13, fontFamily: "Inter_400Regular", maxWidth: 120 },
  badge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },

  footer: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 28 },
  footerText: { fontSize: 12, fontFamily: "Inter_400Regular" },

  modal: { flex: 1 },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  modalClose: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  list: {},
  listRow: { flexDirection: "row", alignItems: "center", padding: 18, borderBottomWidth: 1, gap: 14 },
  listLabel: { flex: 1, fontSize: 16, fontFamily: "Inter_500Medium" },
  checkWrap: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  themeIconWrap: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
});
