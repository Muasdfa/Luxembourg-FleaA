import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { useLanguage, Language, LANGUAGES } from "@/context/LanguageContext";
import { useTheme, ThemeMode } from "@/context/ThemeContext";

// ── Simple flat row ───────────────────────────────────────────────────────────
function Row({
  icon,
  label,
  value,
  onPress,
  danger,
  badge,
  last,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress: () => void;
  danger?: boolean;
  badge?: string;
  last?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
        { opacity: pressed ? 0.55 : 1 },
      ]}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
    >
      <Ionicons name={icon} size={22} color={danger ? colors.destructive : colors.mutedForeground} style={styles.rowIcon} />
      <Text style={[styles.rowLabel, { color: danger ? colors.destructive : colors.foreground }]}>{label}</Text>
      {badge && (
        <View style={[styles.badge, { backgroundColor: colors.primary + "20" }]}>
          <Text style={[styles.badgeText, { color: colors.primary }]}>{badge}</Text>
        </View>
      )}
      {value && <Text style={[styles.rowValue, { color: colors.mutedForeground }]}>{value}</Text>}
      <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
    </Pressable>
  );
}

function SectionLabel({ label }: { label: string }) {
  const colors = useColors();
  return <Text style={[styles.sectionLabel, { color: colors.foreground }]}>{label}</Text>;
}

// ── Main screen ───────────────────────────────────────────────────────────────
export default function MoreScreen() {
  const colors = useColors();
  const { t, language, setLanguage } = useLanguage();
  const { themeMode, setThemeMode } = useTheme();
  const { user, logout, refreshProfile } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 44 : insets.top;
  const botPad = Platform.OS === "web" ? 20 : insets.bottom;

  const [langModal, setLangModal]   = useState(false);
  const [themeModal, setThemeModal] = useState(false);

  useFocusEffect(useCallback(() => { refreshProfile(); }, []));

  const THEME_OPTIONS: { mode: ThemeMode; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { mode: "light",  label: t.light,         icon: "sunny-outline" },
    { mode: "dark",   label: t.dark,          icon: "moon-outline" },
    { mode: "system", label: t.systemDefault, icon: "phone-portrait-outline" },
  ];

  const joinYear = user?.createdAt ? new Date(user.createdAt).getFullYear() : new Date().getFullYear();
  const xp       = user?.xp ?? 0;

  // ── Not logged in ──────────────────────────────────────────────────────────
  if (!user) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.background }]}>
        {/* Green banner (slim) */}
        <View style={[styles.banner, { backgroundColor: colors.primary, paddingTop: topPad }]}>
          <Text style={styles.bannerBrand}>SELLO</Text>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: botPad + 80 }}>
          <View style={[styles.guestCard, { backgroundColor: colors.card }]}>
            <View style={[styles.guestAvatarWrap, { backgroundColor: colors.primary + "20" }]}>
              <Ionicons name="person-outline" size={40} color={colors.primary} />
            </View>
            <Text style={[styles.guestTitle, { color: colors.foreground }]}>{t.joinSello}</Text>
            <Text style={[styles.guestSub, { color: colors.mutedForeground }]}>{t.joinSelloSub}</Text>
            <Pressable style={[styles.guestBtn, { backgroundColor: colors.primary }]} onPress={() => router.push("/auth?mode=register")}>
              <Text style={[styles.guestBtnText, { color: colors.primaryForeground }]}>{t.createAccount}</Text>
            </Pressable>
            <Pressable onPress={() => router.push("/auth?mode=login")}>
              <Text style={[styles.loginLink, { color: colors.primary }]}>{t.alreadyHaveAccountLogIn}</Text>
            </Pressable>
          </View>

          <View style={[styles.section, { backgroundColor: colors.card }]}>
            <Row icon="language-outline" label={t.language} value={LANGUAGES.find((l) => l.code === language)?.name} onPress={() => setLangModal(true)} />
            <Row icon="moon-outline" label={t.appearance} value={themeMode === "dark" ? t.dark : themeMode === "light" ? t.light : t.systemDefault} onPress={() => setThemeModal(true)} />
            <Row icon="help-circle-outline" label={t.helpSupport} onPress={() => router.push("/support" as any)} />
            <Row icon="document-text-outline" label={t.privacyPolicy} onPress={() => router.push("/privacy")} />
            <Row icon="newspaper-outline" label={t.termsOfService} onPress={() => router.push("/terms")} last />
          </View>

          <Footer />
        </ScrollView>

        <LangModal visible={langModal} onClose={() => setLangModal(false)} language={language} setLanguage={setLanguage} colors={colors} t={t} />
        <ThemePickerModal visible={themeModal} onClose={() => setThemeModal(false)} themeMode={themeMode} setThemeMode={setThemeMode} options={THEME_OPTIONS} colors={colors} t={t} />
      </View>
    );
  }

  // ── Logged in ─────────────────────────────────────────────────────────────
  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>

      {/* ── Green banner ── */}
      <View style={[styles.banner, { backgroundColor: colors.primary, paddingTop: topPad }]}>
        {/* Points badge top right */}
        <View style={[styles.pointsBadge, { top: topPad + 10 }]}>
          <Ionicons name="star" size={13} color={colors.primary} />
          <Text style={styles.pointsText}>{xp} points</Text>
        </View>

        {/* Decorative emoji coins */}
        <Text style={styles.coinEmoji1}>💰</Text>
        <Text style={styles.coinEmoji2}>💶</Text>
        <Text style={styles.coinEmoji3}>🪙</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: botPad + 80 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Profile row ── */}
        <Pressable
          style={[styles.profileRow, { borderBottomColor: colors.border }]}
          onPress={() => router.push("/account-settings")}
        >
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            {user.avatar ? (
              <Image source={{ uri: user.avatar }} style={styles.avatarImg} />
            ) : (
              <Text style={[styles.avatarText, { color: colors.primaryForeground }]}>
                {user.name.charAt(0).toUpperCase()}
              </Text>
            )}
          </View>

          <View style={styles.profileInfo}>
            <View style={styles.nameRow}>
              <Text style={[styles.profileName, { color: colors.foreground }]}>{user.name}</Text>
              {user.verificationStatus === "approved" && (
                <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
              )}
              {user.isAdmin && (
                <View style={[styles.adminBadge, { backgroundColor: colors.boost }]}>
                  <Text style={[styles.adminText, { color: colors.boostForeground }]}>Admin</Text>
                </View>
              )}
            </View>
            {/* Star row */}
            <View style={styles.starsRow}>
              {[1,2,3,4,5].map((s) => (
                <Ionicons key={s} name="star" size={13} color={colors.border} />
              ))}
              <Text style={[styles.ratingCount, { color: colors.mutedForeground }]}>0</Text>
            </View>
            <Text style={[styles.joinDate, { color: colors.mutedForeground }]}>On Sello since {joinYear}</Text>
          </View>

          <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
        </Pressable>

        {/* ── My Activity ── */}
        <SectionLabel label="My activity" />
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Row icon="bag-handle-outline"  label={t.myListings}  onPress={() => router.push("/my-listings" as any)} />
          <Row icon="heart-outline"       label={t.savedItems}  onPress={() => router.push("/saved" as any)} last />
        </View>

        {/* ── Account ── */}
        <SectionLabel label="Account" />
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Row icon="rocket-outline"        label={t.boostListing}   onPress={() => router.push("/my-listings" as any)} />
          <Row icon="people-outline"        label={t.inviteFriends}  badge={t.freeBoosts} onPress={() => router.push("/invite")} />
          <Row
            icon="shield-checkmark-outline"
            label={t.verification}
            value={
              user.verificationStatus === "approved" ? "Verified ✓"
              : user.verificationStatus === "pending" ? "Pending"
              : undefined
            }
            onPress={() => router.push("/verification")}
            last={!user.isAdmin}
          />
          {user.isAdmin && (
            <Row icon="shield-half-outline" label={t.adminPanel} onPress={() => router.push("/admin")} last />
          )}
        </View>

        {/* ── Preferences ── */}
        <SectionLabel label="Preferences" />
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Row
            icon="language-outline"
            label={t.language}
            value={LANGUAGES.find((l) => l.code === language)?.name}
            onPress={() => setLangModal(true)}
          />
          <Row
            icon="moon-outline"
            label={t.appearance}
            value={themeMode === "dark" ? t.dark : themeMode === "light" ? t.light : t.systemDefault}
            onPress={() => setThemeModal(true)}
            last
          />
        </View>

        {/* ── Support & Legal ── */}
        <SectionLabel label="Support" />
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Row icon="help-circle-outline"   label={t.helpSupport}    onPress={() => router.push("/support" as any)} />
          <Row icon="document-text-outline" label={t.privacyPolicy}  onPress={() => router.push("/privacy")} />
          <Row icon="newspaper-outline"     label={t.termsOfService} onPress={() => router.push("/terms")} last />
        </View>

        {/* ── Log out ── */}
        <View style={[styles.section, { backgroundColor: colors.card, marginTop: 20 }]}>
          <Row icon="log-out-outline" label={t.logOut} danger onPress={logout} last />
        </View>

        <Footer />
      </ScrollView>

      <LangModal visible={langModal} onClose={() => setLangModal(false)} language={language} setLanguage={setLanguage} colors={colors} t={t} />
      <ThemePickerModal visible={themeModal} onClose={() => setThemeModal(false)} themeMode={themeMode} setThemeMode={setThemeMode} options={THEME_OPTIONS} colors={colors} t={t} />
    </View>
  );
}

// ── Footer ────────────────────────────────────────────────────────────────────
function Footer() {
  return (
    <View style={styles.footer}>
      <Text style={{ fontSize: 18 }}>🇱🇺</Text>
      <Text style={styles.footerText}>SELLO · Made in Luxembourg</Text>
    </View>
  );
}

// ── Language modal ────────────────────────────────────────────────────────────
function LangModal({ visible, onClose, language, setLanguage, colors, t }: any) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.modal, { backgroundColor: colors.background }]}>
        <View style={[styles.modalHeader, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
          <View style={{ width: 40 }} />
          <Text style={[styles.modalTitle, { color: colors.foreground }]}>{t.language}</Text>
          <Pressable onPress={onClose} style={styles.modalClose}>
            <Ionicons name="close" size={22} color={colors.foreground} />
          </Pressable>
        </View>
        {LANGUAGES.map((lang) => (
          <Pressable
            key={lang.code}
            style={[styles.modalRow, { borderBottomColor: colors.border, backgroundColor: colors.card }]}
            onPress={() => { setLanguage(lang.code as Language); onClose(); Haptics.selectionAsync(); }}
          >
            <Text style={{ fontSize: 26 }}>{lang.flag}</Text>
            <Text style={[styles.modalRowLabel, { color: colors.foreground }]}>{lang.name}</Text>
            {language === lang.code && <Ionicons name="checkmark-circle" size={22} color={colors.primary} />}
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}

// ── Theme modal ───────────────────────────────────────────────────────────────
function ThemePickerModal({ visible, onClose, themeMode, setThemeMode, options, colors, t }: any) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.modal, { backgroundColor: colors.background }]}>
        <View style={[styles.modalHeader, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
          <View style={{ width: 40 }} />
          <Text style={[styles.modalTitle, { color: colors.foreground }]}>{t.appearance}</Text>
          <Pressable onPress={onClose} style={styles.modalClose}>
            <Ionicons name="close" size={22} color={colors.foreground} />
          </Pressable>
        </View>
        {options.map((opt: any) => (
          <Pressable
            key={opt.mode}
            style={[styles.modalRow, { borderBottomColor: colors.border, backgroundColor: colors.card }]}
            onPress={() => { setThemeMode(opt.mode); onClose(); Haptics.selectionAsync(); }}
          >
            <View style={[styles.themeIcon, { backgroundColor: colors.muted }]}>
              <Ionicons name={opt.icon} size={20} color={colors.foreground} />
            </View>
            <Text style={[styles.modalRowLabel, { color: colors.foreground }]}>{opt.label}</Text>
            {themeMode === opt.mode && <Ionicons name="checkmark-circle" size={22} color={colors.primary} />}
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  flex: { flex: 1 },

  // Banner
  banner: {
    height: 130,
    paddingHorizontal: 16,
    paddingBottom: 16,
    overflow: "hidden",
  },
  bannerBrand: { color: "#fff", fontSize: 22, fontFamily: "Inter_700Bold", marginTop: 8 },
  pointsBadge: {
    position: "absolute",
    top: 16,
    right: 16,
    backgroundColor: "#fff",
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 5,
  },
  pointsText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: "#1A1A1A" },
  coinEmoji1: { position: "absolute", bottom: 12, left: 20,  fontSize: 28, opacity: 0.85 },
  coinEmoji2: { position: "absolute", bottom: 28, left: 70,  fontSize: 22, opacity: 0.7 },
  coinEmoji3: { position: "absolute", bottom: 14, left: 110, fontSize: 18, opacity: 0.6 },

  // Scroll
  scroll: { paddingTop: 0 },

  // Profile row
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 14,
    marginBottom: 8,
  },
  avatar: { width: 58, height: 58, borderRadius: 29, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  avatarImg: { width: 58, height: 58, borderRadius: 29 },
  avatarText: { fontSize: 24, fontFamily: "Inter_700Bold" },
  profileInfo: { flex: 1, gap: 4 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  profileName: { fontSize: 18, fontFamily: "Inter_700Bold" },
  adminBadge: { borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  adminText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  starsRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  ratingCount: { fontSize: 12, fontFamily: "Inter_400Regular", marginLeft: 4 },
  joinDate: { fontSize: 12, fontFamily: "Inter_400Regular" },

  // Section label
  sectionLabel: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 8,
  },

  // Section (flat card)
  section: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "transparent",
  },

  // Row
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 16,
  },
  rowIcon: { width: 24, textAlign: "center" },
  rowLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  rowValue: { fontSize: 13, fontFamily: "Inter_400Regular", maxWidth: 120, textAlign: "right" },
  badge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },

  // Guest (not logged in)
  guestCard: { margin: 0, padding: 36, alignItems: "center", gap: 12 },
  guestAvatarWrap: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  guestTitle: { fontSize: 22, fontFamily: "Inter_700Bold" },
  guestSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  guestBtn: { paddingVertical: 14, paddingHorizontal: 40, borderRadius: 25, marginTop: 4 },
  guestBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  loginLink: { fontSize: 14, fontFamily: "Inter_500Medium" },

  // Footer
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 32 },
  footerText: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#888" },

  // Modals
  modal: { flex: 1 },
  modalHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  modalClose: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  modalRow: {
    flexDirection: "row", alignItems: "center",
    padding: 18, borderBottomWidth: StyleSheet.hairlineWidth, gap: 14,
  },
  modalRowLabel: { flex: 1, fontSize: 16, fontFamily: "Inter_500Medium" },
  themeIcon: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
});
