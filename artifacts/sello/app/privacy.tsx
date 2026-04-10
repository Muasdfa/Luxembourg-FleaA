import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";

const SECTIONS = [
  {
    title: "1. Information We Collect",
    content: `SELLO collects information you provide directly to us, such as when you create an account, create or respond to a listing, or send a message. This includes:

• Name, email address, and phone number
• Profile information
• Photos and descriptions of items you list for sale
• Messages sent through our platform
• Device information and usage data`,
  },
  {
    title: "2. How We Use Your Information",
    content: `We use the information we collect to:

• Provide, maintain, and improve our services
• Process transactions and facilitate communication between users
• Send you technical notices and support messages
• Respond to your comments and questions
• Verify your identity for the Verified Seller program`,
  },
  {
    title: "3. Information Sharing",
    content: `SELLO does not sell your personal information. We share your information only in the following circumstances:

• With other users as part of normal platform operation (e.g., your name and listing details are visible to others)
• With service providers who help us operate the platform
• When required by law or to protect rights and safety`,
  },
  {
    title: "4. Data Storage",
    content: `Your data is stored securely. SELLO operates exclusively in Luxembourg and complies with applicable Luxembourg and European Union data protection laws, including GDPR.`,
  },
  {
    title: "5. Verification Data",
    content: `Identity documents and selfies submitted for the Verified Seller program are used solely for identity verification purposes. They are reviewed by SELLO administrators and are not shared with other users or third parties. Documents are deleted after verification is complete.`,
  },
  {
    title: "6. Cash Transactions",
    content: `SELLO facilitates communication between buyers and sellers. All transactions are conducted in person with cash. SELLO is not responsible for the outcome of any transaction. We strongly recommend meeting in a safe, public location.`,
  },
  {
    title: "7. Your Rights",
    content: `Under GDPR, you have the right to:

• Access your personal data
• Correct inaccurate data
• Request deletion of your data
• Object to processing of your data
• Data portability

To exercise these rights, contact us at privacy@sello.lu`,
  },
  {
    title: "8. Cookies",
    content: `SELLO uses minimal cookies and similar tracking technologies to operate the platform and improve user experience.`,
  },
  {
    title: "9. Contact",
    content: `If you have questions about this Privacy Policy, please contact us at:

SELLO Luxembourg
Email: privacy@sello.lu
Luxembourg City, Luxembourg`,
  },
];

export default function PrivacyScreen() {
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
        <Text style={[styles.title, { color: colors.foreground }]}>{t.privacyPolicy}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.intro, { backgroundColor: colors.primary + "10", borderRadius: colors.radius }]}>
          <Text style={[styles.introTitle, { color: colors.primary }]}>SELLO Privacy Policy</Text>
          <Text style={[styles.introDate, { color: colors.mutedForeground }]}>Last updated: January 2025</Text>
          <Text style={[styles.introText, { color: colors.foreground }]}>
            This Privacy Policy explains how SELLO ("we", "us", or "our") collects, uses, and protects your information when you use our marketplace application in Luxembourg.
          </Text>
        </View>

        {SECTIONS.map((section, i) => (
          <View key={i} style={[styles.section, { borderBottomColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{section.title}</Text>
            <Text style={[styles.sectionContent, { color: colors.foreground }]}>{section.content}</Text>
          </View>
        ))}

        <View style={[styles.flag, { backgroundColor: colors.secondary, borderRadius: colors.radius }]}>
          <Text style={{ fontSize: 20 }}>🇱🇺</Text>
          <Text style={[styles.flagText, { color: colors.mutedForeground }]}>
            SELLO is exclusively for Luxembourg. This service complies with Luxembourg law and EU regulations.
          </Text>
        </View>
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
  section: { borderBottomWidth: 1, paddingBottom: 16 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 8 },
  sectionContent: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  flag: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14 },
  flagText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
});
