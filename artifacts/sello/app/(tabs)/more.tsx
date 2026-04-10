import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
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
import { getLevel, getNextLevel, xpProgress, getTrustBadge, calcTrustScore } from "@/lib/gamification";
import { useListings } from "@/context/ListingsContext";
import { apiGetReviews } from "@/lib/api";

type RowProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress: () => void;
  danger?: boolean;
  badge?: string;
  noBorder?: boolean;
  iconBg?: string;
  iconColor?: string;
};

function Row({ icon, label, value, onPress, danger, badge, noBorder, iconBg, iconColor }: RowProps) {
  const colors = useColors();
  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: noBorder ? "transparent" : colors.border, opacity: pressed ? 0.6 : 1 },
      ]}
      onPress={onPress}
    >
      <View style={[styles.rowIconWrap, { backgroundColor: iconBg ?? colors.muted }]}>
        <Ionicons name={icon} size={18} color={iconColor ?? (danger ? colors.destructive : colors.foreground)} />
      </View>
      <Text style={[styles.rowLabel, { color: danger ? colors.destructive : colors.foreground }]}>{label}</Text>
      {badge && (
        <View style={[styles.badge, { backgroundColor: colors.primary }]}>
          <Text style={[styles.badgeText, { color: colors.primaryForeground }]}>{badge}</Text>
        </View>
      )}
      {value && <Text style={[styles.rowValue, { color: colors.mutedForeground }]}>{value}</Text>}
      <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
    </Pressable>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

export default function MoreScreen() {
  const colors = useColors();
  const { t, language, setLanguage } = useLanguage();
  const { themeMode, setThemeMode } = useTheme();
  const { user, refreshProfile } = useAuth();
  const { listings } = useListings();
  const [myReviews, setMyReviews] = useState<{ rating: number }[]>([]);

  useFocusEffect(
    useCallback(() => {
      refreshProfile();
    }, [])
  );

  useEffect(() => {
    if (user) {
      apiGetReviews(user.id).then(({ reviews }) => {
        setMyReviews(reviews.map((r: any) => ({ rating: r.rating })));
      }).catch(() => {});
    }
  }, [user?.id]);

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

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.background, paddingTop: topInset + 8 }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Profile</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {user ? (
          <>
            {/* Profile card */}
            <Pressable
              style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => router.push("/account-settings")}
            >
              <View style={[styles.avatarCircle, { backgroundColor: colors.primary }]}>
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
                  {verStatus === "approved" && (
                    <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
                  )}
                  {user.isAdmin && (
                    <View style={[styles.adminBadge, { backgroundColor: colors.boost }]}>
                      <Text style={[styles.adminText, { color: colors.boostForeground }]}>Admin</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.profileSub, { color: colors.mutedForeground }]}>
                  Tap to edit your profile
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
            </Pressable>

            {/* Verification */}
            <Pressable
              style={[styles.verCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => router.push("/verification")}
            >
              <View style={[styles.verIconWrap, { backgroundColor: verStatus === "approved" ? colors.primary + "20" : colors.muted }]}>
                <Ionicons
                  name="shield-checkmark"
                  size={22}
                  color={verStatus === "approved" ? colors.primary : colors.mutedForeground}
                />
              </View>
              <View style={styles.verInfo}>
                <Text style={[styles.verTitle, { color: colors.foreground }]}>Verification</Text>
                <Text style={[styles.verSub, { color: colors.mutedForeground }]}>
                  {verStatus === "approved"
                    ? "You are verified ✓"
                    : verStatus === "pending"
                    ? "Under review…"
                    : "Verify to get the verified badge"}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
            </Pressable>

            {/* XP / Level card */}
            {(() => {
              const xp = user.xp ?? 0;
              const level = getLevel(xp);
              const nextLevel = getNextLevel(xp);
              const progress = xpProgress(xp);
              const myListingCount = listings.filter((l) => l.sellerId === user.id).length;
              const trustScore = calcTrustScore({
                verified: user.verificationStatus === "approved",
                reviews: myReviews,
                listingCount: myListingCount,
                xp,
              });
              const trustBadge = getTrustBadge(trustScore);
              return (
                <View style={[styles.xpCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={styles.xpTop}>
                    <View style={styles.xpLevelRow}>
                      <Text style={styles.xpEmoji}>{level.emoji}</Text>
                      <View>
                        <Text style={[styles.xpLevelName, { color: colors.foreground }]}>{level.name}</Text>
                        <Text style={[styles.xpCount, { color: colors.mutedForeground }]}>{xp} XP{nextLevel ? ` · ${nextLevel.minXp - xp} to ${nextLevel.name}` : " · Max Level!"}</Text>
                      </View>
                    </View>
                    {trustBadge && (
                      <View style={[styles.trustBadge, { backgroundColor: trustBadge.color + "20", borderColor: trustBadge.color + "40" }]}>
                        <Text style={styles.trustBadgeEmoji}>{trustBadge.emoji}</Text>
                        <Text style={[styles.trustBadgeText, { color: trustBadge.color }]}>{trustBadge.label}</Text>
                      </View>
                    )}
                  </View>
                  <View style={[styles.xpBarBg, { backgroundColor: colors.muted }]}>
                    <View style={[styles.xpBarFill, { backgroundColor: level.color, width: `${Math.round(progress * 100)}%` }]} />
                  </View>
                  <View style={styles.xpStatsRow}>
                    <Text style={[styles.xpStat, { color: colors.mutedForeground }]}>🏆 Trust: {trustScore}/100</Text>
                    <Text style={[styles.xpStat, { color: colors.mutedForeground }]}>⭐ {myReviews.length} reviews</Text>
                    <Text style={[styles.xpStat, { color: colors.mutedForeground }]}>🏷️ {myListingCount} listings</Text>
                  </View>
                </View>
              );
            })()}

            <Divider />

            {/* Main actions */}
            <View style={[styles.rowGroup, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Row
                icon="bag-handle-outline"
                label="My Listings"
                onPress={() => router.push("/my-listings" as any)}
              />
              <Row
                icon="heart-outline"
                label="Saved"
                onPress={() => router.push("/saved" as any)}
              />
              <Row
                icon="people-outline"
                label="Invite Friends"
                badge="Free Boosts"
                onPress={() => router.push("/invite")}
              />
              <Row
                icon="rocket-outline"
                label="Boost a Listing"
                onPress={() => router.push("/my-listings" as any)}
              />
              {user.isAdmin && (
                <Row
                  icon="shield-half-outline"
                  label="Admin Panel"
                  onPress={() => router.push("/admin")}
                  noBorder
                />
              )}
            </View>

            <Divider />
          </>
        ) : (
          /* Not logged in */
          <View style={[styles.authCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.authIconWrap, { backgroundColor: colors.primary + "15" }]}>
              <Ionicons name="person-outline" size={36} color={colors.primary} />
            </View>
            <Text style={[styles.authTitle, { color: colors.foreground }]}>Join SELLO</Text>
            <Text style={[styles.authSub, { color: colors.mutedForeground }]}>
              Create an account to sell items, save favourites, and chat with buyers.
            </Text>
            <Pressable
              style={[styles.authBtn, { backgroundColor: colors.primary }]}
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
        <View style={[styles.rowGroup, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Row
            icon="language-outline"
            label="Language"
            value={LANGUAGES.find((l) => l.code === language)?.name}
            onPress={() => setLangModal(true)}
          />
          <Row
            icon="moon-outline"
            label="Appearance"
            value={themeMode === "dark" ? "Dark" : themeMode === "light" ? "Light" : "System"}
            onPress={() => setThemeModal(true)}
            noBorder
          />
        </View>

        <Divider />

        {/* Support */}
        <View style={[styles.rowGroup, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Row
            icon="help-circle-outline"
            label="Help & Support"
            badge="FAQ + AI"
            onPress={() => router.push("/support" as any)}
            noBorder
          />
        </View>

        <Divider />

        {/* Legal */}
        <View style={[styles.rowGroup, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Row icon="document-text-outline" label="Privacy Policy" onPress={() => router.push("/privacy")} />
          <Row icon="newspaper-outline" label="Terms of Service" onPress={() => router.push("/terms")} noBorder />
        </View>

        <View style={styles.footer}>
          <Text style={{ fontSize: 18 }}>🇱🇺</Text>
          <Text style={[styles.footerText, { color: colors.mutedForeground }]}>SELLO · Made in Luxembourg</Text>
        </View>
      </ScrollView>

      {/* Language Modal */}
      <Modal visible={langModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <View style={{ width: 40 }} />
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Language</Text>
            <Pressable onPress={() => setLangModal(false)} style={styles.modalClose}>
              <Ionicons name="close" size={22} color={colors.foreground} />
            </Pressable>
          </View>
          {LANGUAGES.map((lang) => (
            <Pressable
              key={lang.code}
              style={[styles.modalRow, { borderBottomColor: colors.border, backgroundColor: colors.card }]}
              onPress={() => { setLanguage(lang.code as Language); setLangModal(false); Haptics.selectionAsync(); }}
            >
              <Text style={{ fontSize: 26 }}>{lang.flag}</Text>
              <Text style={[styles.modalRowLabel, { color: colors.foreground }]}>{lang.name}</Text>
              {language === lang.code && (
                <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
              )}
            </Pressable>
          ))}
        </View>
      </Modal>

      {/* Theme Modal */}
      <Modal visible={themeModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
            <View style={{ width: 40 }} />
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Appearance</Text>
            <Pressable onPress={() => setThemeModal(false)} style={styles.modalClose}>
              <Ionicons name="close" size={22} color={colors.foreground} />
            </Pressable>
          </View>
          {THEME_OPTIONS.map((opt) => (
            <Pressable
              key={opt.mode}
              style={[styles.modalRow, { borderBottomColor: colors.border, backgroundColor: colors.card }]}
              onPress={() => { setThemeMode(opt.mode); setThemeModal(false); Haptics.selectionAsync(); }}
            >
              <View style={[styles.themeIcon, { backgroundColor: colors.muted }]}>
                <Ionicons name={opt.icon} size={20} color={colors.foreground} />
              </View>
              <Text style={[styles.modalRowLabel, { color: colors.foreground }]}>{opt.label}</Text>
              {themeMode === opt.mode && (
                <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
              )}
            </Pressable>
          ))}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    alignItems: "center",
  },
  headerTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },

  // Profile card
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 14,
  },
  avatarCircle: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  avatarImg: { width: 52, height: 52, borderRadius: 26 },
  avatarText: { fontSize: 22, fontFamily: "Inter_700Bold" },
  profileInfo: { flex: 1, gap: 3 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  profileName: { fontSize: 17, fontFamily: "Inter_700Bold" },
  profileSub: { fontSize: 13, fontFamily: "Inter_400Regular" },
  adminBadge: { borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  adminText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },

  // Verification card
  verCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 14,
  },
  verIconWrap: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  verInfo: { flex: 1, gap: 2 },
  verTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  verSub: { fontSize: 13, fontFamily: "Inter_400Regular" },

  // XP card
  xpCard: {
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 10,
  },
  xpTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  xpLevelRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  xpEmoji: { fontSize: 28 },
  xpLevelName: { fontSize: 16, fontFamily: "Inter_700Bold" },
  xpCount: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  xpBarBg: { height: 8, borderRadius: 4, overflow: "hidden" },
  xpBarFill: { height: 8, borderRadius: 4, minWidth: 4 },
  xpStatsRow: { flexDirection: "row", justifyContent: "space-between" },
  xpStat: { fontSize: 11, fontFamily: "Inter_400Regular" },
  trustBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  trustBadgeEmoji: { fontSize: 12 },
  trustBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },

  // Divider
  divider: { height: 12 },

  // Row group
  rowGroup: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 14,
  },
  rowIconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rowLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
  rowValue: { fontSize: 13, fontFamily: "Inter_400Regular", maxWidth: 110 },
  badge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },

  // Auth card (not logged in)
  authCard: {
    margin: 20,
    padding: 28,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    gap: 12,
  },
  authIconWrap: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center" },
  authTitle: { fontSize: 22, fontFamily: "Inter_700Bold" },
  authSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  authBtn: { paddingVertical: 14, paddingHorizontal: 40, borderRadius: 25, marginTop: 4 },
  authBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  loginLink: { fontSize: 14, fontFamily: "Inter_500Medium" },

  footer: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 32 },
  footerText: { fontSize: 12, fontFamily: "Inter_400Regular" },

  // Modals
  modal: { flex: 1 },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  modalClose: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  modalRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 14,
  },
  modalRowLabel: { flex: 1, fontSize: 16, fontFamily: "Inter_500Medium" },
  themeIcon: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
});
