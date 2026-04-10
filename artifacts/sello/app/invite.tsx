import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Clipboard,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";

const REFERRAL_CODE = "SELLO2025LU";
const REFERRAL_LINK = "https://sello.lu/join?ref=" + REFERRAL_CODE;

const HOW_IT_WORKS = [
  { icon: "share-social-outline" as const, title: "Share your link", desc: "Send your unique invite link to friends" },
  { icon: "person-add-outline" as const, title: "They sign up", desc: "Your friend downloads SELLO and creates an account" },
  { icon: "gift-outline" as const, title: "Both get rewarded", desc: "You both get a free 3-day boost on your next listing" },
];

export default function InviteScreen() {
  const colors = useColors();
  const router = useRouter();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    Clipboard.setString(REFERRAL_LINK);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Hey! Join me on SELLO — Luxembourg's marketplace for buying and selling second-hand items. Sign up with my link: ${REFERRAL_LINK}`,
        title: "Join SELLO Luxembourg",
      });
    } catch {
      Alert.alert("Could not share at this time.");
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: topInset + 8 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.title, { color: colors.foreground }]}>Invite Friends</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Hero */}
        <View style={[styles.hero, { backgroundColor: colors.primary + "12", borderRadius: colors.radius + 4 }]}>
          <View style={[styles.heroIcon, { backgroundColor: colors.primary }]}>
            <Ionicons name="gift-outline" size={40} color={colors.primaryForeground} />
          </View>
          <Text style={[styles.heroTitle, { color: colors.foreground }]}>Invite & Earn Free Boosts</Text>
          <Text style={[styles.heroDesc, { color: colors.mutedForeground }]}>
            For every friend who joins SELLO, you both get a free 3-day listing boost — worth €2.99!
          </Text>
        </View>

        {/* Referral link card */}
        <View style={[styles.linkCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
          <Text style={[styles.linkLabel, { color: colors.mutedForeground }]}>YOUR INVITE LINK</Text>
          <View style={[styles.linkBox, { backgroundColor: colors.secondary, borderRadius: 8, borderColor: colors.border }]}>
            <Text style={[styles.linkText, { color: colors.foreground }]} numberOfLines={1}>{REFERRAL_LINK}</Text>
          </View>
          <View style={styles.linkActions}>
            <Pressable
              style={({ pressed }) => [
                styles.copyBtn,
                { backgroundColor: copied ? colors.success : colors.secondary, borderRadius: 8, opacity: pressed ? 0.8 : 1 },
              ]}
              onPress={handleCopy}
            >
              <Ionicons name={copied ? "checkmark" : "copy-outline"} size={16} color={copied ? colors.successForeground : colors.foreground} />
              <Text style={[styles.copyText, { color: copied ? colors.successForeground : colors.foreground }]}>
                {copied ? "Copied!" : "Copy"}
              </Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.shareBtn,
                { backgroundColor: colors.primary, borderRadius: 8, opacity: pressed ? 0.8 : 1, flex: 1 },
              ]}
              onPress={handleShare}
            >
              <Ionicons name="share-social-outline" size={16} color={colors.primaryForeground} />
              <Text style={[styles.shareBtnText, { color: colors.primaryForeground }]}>Share</Text>
            </Pressable>
          </View>
        </View>

        {/* Referral code */}
        <View style={[styles.codeCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
          <Text style={[styles.codeLabel, { color: colors.mutedForeground }]}>OR SHARE CODE</Text>
          <Pressable style={styles.codeRow} onPress={handleCopy}>
            <Text style={[styles.code, { color: colors.primary, borderColor: colors.primary + "40", borderRadius: 8, backgroundColor: colors.primary + "10" }]}>
              {REFERRAL_CODE}
            </Text>
            <Ionicons name="copy-outline" size={18} color={colors.mutedForeground} />
          </Pressable>
        </View>

        {/* How it works */}
        <Text style={[styles.howLabel, { color: colors.mutedForeground }]}>HOW IT WORKS</Text>
        {HOW_IT_WORKS.map((step, i) => (
          <View key={i} style={[styles.step, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <View style={[styles.stepNum, { backgroundColor: colors.primary }]}>
              <Text style={[styles.stepNumText, { color: colors.primaryForeground }]}>{i + 1}</Text>
            </View>
            <View style={[styles.stepIcon, { backgroundColor: colors.secondary, borderRadius: 20 }]}>
              <Ionicons name={step.icon} size={22} color={colors.primary} />
            </View>
            <View style={styles.stepInfo}>
              <Text style={[styles.stepTitle, { color: colors.foreground }]}>{step.title}</Text>
              <Text style={[styles.stepDesc, { color: colors.mutedForeground }]}>{step.desc}</Text>
            </View>
          </View>
        ))}

        {/* Stats */}
        <View style={[styles.statsCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
          <View style={styles.statItem}>
            <Text style={[styles.statNum, { color: colors.primary }]}>0</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Friends Invited</Text>
          </View>
          <View style={[styles.statDiv, { backgroundColor: colors.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statNum, { color: colors.primary }]}>0</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Free Boosts Earned</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, gap: 12 },
  title: { flex: 1, fontSize: 17, fontFamily: "Inter_700Bold", textAlign: "center" },
  content: { padding: 16, gap: 16, paddingBottom: 60 },
  hero: { alignItems: "center", padding: 24, gap: 12 },
  heroIcon: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  heroTitle: { fontSize: 22, fontFamily: "Inter_700Bold", textAlign: "center" },
  heroDesc: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  linkCard: { padding: 16, borderWidth: 1, gap: 10 },
  linkLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1 },
  linkBox: { padding: 12, borderWidth: 1 },
  linkText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  linkActions: { flexDirection: "row", gap: 10 },
  copyBtn: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 10, gap: 6 },
  copyText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  shareBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 10, gap: 6 },
  shareBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  codeCard: { padding: 16, borderWidth: 1, gap: 8 },
  codeLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1 },
  codeRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  code: { fontSize: 22, fontFamily: "Inter_700Bold", letterSpacing: 3, paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1 },
  howLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1 },
  step: { flexDirection: "row", alignItems: "center", padding: 14, borderWidth: 1, gap: 12 },
  stepNum: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", position: "absolute", left: 24, top: 10, zIndex: 1 },
  stepNumText: { fontSize: 10, fontFamily: "Inter_700Bold" },
  stepIcon: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  stepInfo: { flex: 1, gap: 3 },
  stepTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  stepDesc: { fontSize: 13, fontFamily: "Inter_400Regular" },
  statsCard: { flexDirection: "row", padding: 20, borderWidth: 1 },
  statItem: { flex: 1, alignItems: "center", gap: 4 },
  statNum: { fontSize: 28, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center" },
  statDiv: { width: 1 },
});
