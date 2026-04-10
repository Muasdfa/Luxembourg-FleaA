import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";

const SECTIONS = [
  {
    title: "1. Acceptance of Terms",
    content: "By accessing or using SELLO, you agree to be bound by these Terms of Service and all applicable laws and regulations. SELLO is a marketplace exclusively for residents and users in Luxembourg.",
  },
  {
    title: "2. Service Description",
    content: "SELLO is a peer-to-peer marketplace platform that enables users in Luxembourg to list, discover, and arrange the purchase of second-hand goods. SELLO facilitates communication between buyers and sellers but is not a party to any transaction.",
  },
  {
    title: "3. Transactions — Cash Only",
    content: "ALL transactions on SELLO are conducted exclusively in cash. SELLO does not process payments, escrow funds, or handle money in any way. Buyers and sellers must meet in person to exchange goods and payment. SELLO strongly recommends meeting in safe, public locations. SELLO is not responsible for any disputes, losses, or damages arising from transactions.",
  },
  {
    title: "4. User Accounts",
    content: "You must provide accurate information when creating an account. You are responsible for maintaining the security of your account. You may not transfer your account to another person. Each person may have only one account.",
  },
  {
    title: "5. Listing Rules",
    content: `You may not list:
• Illegal items or substances
• Stolen property
• Counterfeit goods
• Weapons or dangerous materials
• Items prohibited under Luxembourg law

All listings must accurately describe the item. Misleading listings will be removed.`,
  },
  {
    title: "6. Verified Seller Program",
    content: "The Verified Seller badge is granted at SELLO's sole discretion after identity verification. Verification does not guarantee the quality of listings or transactions. SELLO may revoke verification status at any time.",
  },
  {
    title: "7. Prohibited Conduct",
    content: `Users may not:
• Harass, threaten, or abuse other users
• Post false or misleading information
• Attempt to circumvent the platform
• Scrape or collect data from the platform
• Use the platform for commercial spam`,
  },
  {
    title: "8. Limitation of Liability",
    content: "SELLO is a communications platform only. We are not responsible for the accuracy of listings, the quality of items, the conduct of users, or the outcome of any transaction. Use of SELLO is at your own risk.",
  },
  {
    title: "9. Governing Law",
    content: "These terms are governed by the laws of the Grand Duchy of Luxembourg. Any disputes shall be resolved in Luxembourg courts.",
  },
  {
    title: "10. Changes to Terms",
    content: "SELLO reserves the right to modify these terms at any time. Continued use of the platform after changes constitutes acceptance of the new terms.",
  },
  {
    title: "11. Contact",
    content: "For questions about these terms, contact legal@sello.lu",
  },
];

export default function TermsScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: topInset + 8 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.title, { color: colors.foreground }]}>{t.termsOfService}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.intro, { backgroundColor: colors.primary + "10", borderRadius: colors.radius }]}>
          <Text style={[styles.introTitle, { color: colors.primary }]}>SELLO Terms of Service</Text>
          <Text style={[styles.introDate, { color: colors.mutedForeground }]}>Effective: January 2025</Text>
          <Text style={[styles.introText, { color: colors.foreground }]}>
            Welcome to SELLO — Luxembourg's second-hand marketplace. Please read these terms carefully before using our platform.
          </Text>
        </View>

        <View style={[styles.cashWarning, { backgroundColor: colors.warning + "15", borderColor: colors.warning, borderRadius: colors.radius }]}>
          <Ionicons name="cash-outline" size={20} color={colors.warning} />
          <Text style={[styles.cashText, { color: colors.warning }]}>
            IMPORTANT: All transactions on SELLO are cash-only and conducted in person. SELLO does not handle payments.
          </Text>
        </View>

        {SECTIONS.map((section, i) => (
          <View key={i} style={[styles.section, { borderBottomColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{section.title}</Text>
            <Text style={[styles.sectionContent, { color: colors.foreground }]}>{section.content}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, gap: 12 },
  title: { flex: 1, fontSize: 17, fontFamily: "Inter_700Bold", textAlign: "center" },
  content: { padding: 16, gap: 16, paddingBottom: 60 },
  intro: { padding: 16, gap: 6 },
  introTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  introDate: { fontSize: 12, fontFamily: "Inter_400Regular" },
  introText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20, marginTop: 4 },
  cashWarning: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 14, borderWidth: 1 },
  cashText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium", lineHeight: 18 },
  section: { borderBottomWidth: 1, paddingBottom: 16 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 8 },
  sectionContent: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22, whiteSpace: "pre-line" },
});
