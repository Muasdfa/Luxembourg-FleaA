import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { apiAskSupport } from "@/lib/api";

const FAQS = [
  {
    q: "How do I list an item?",
    a: "Tap the Sell tab, fill in the title, category, condition and price, add up to 20 photos, then tap Post Listing. Your item goes live instantly.",
  },
  {
    q: "How much does it cost to sell?",
    a: "Listing is completely free. You can optionally boost a listing for €2.99, €4.99, or €7.99 to increase visibility for 7, 14, or 30 days.",
  },
  {
    q: "How does payment work?",
    a: "SELLO is cash-on-pickup only. You agree on a price in the chat, then meet in person in Luxembourg to exchange the item and cash.",
  },
  {
    q: "How do I contact a seller?",
    a: "Open any listing and tap 'Contact Seller'. You'll be taken directly into a chat. You can also send an offer from the chat screen.",
  },
  {
    q: "What is verification?",
    a: "You can verify your identity with an ID photo and selfie. Verified sellers display a blue checkmark badge, which builds buyer trust.",
  },
  {
    q: "How does boosting work?",
    a: "Boosted listings appear at the top of the feed with a ⚡ badge. Go to My Listings → Boost, choose a duration and pay via card.",
  },
  {
    q: "Can I delete my listing?",
    a: "Yes — go to My Listings, tap the trash icon on any listing, and confirm. This removes it from the app immediately.",
  },
  {
    q: "What is the Deal Score?",
    a: "The Deal Score (🟢 Great Deal / 🟡 Fair Price / 🔴 Overpriced) compares a listing's price to similar items in that category so you can decide quickly.",
  },
];

type Message = { role: "user" | "assistant"; content: string };

export default function SupportScreen() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);

  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);

  const sendQuestion = async () => {
    const q = question.trim();
    if (!q || loading) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next: Message[] = [...messages, { role: "user", content: q }];
    setMessages(next);
    setQuestion("");
    setLoading(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    try {
      const history = next.map((m) => ({ role: m.role, content: m.content }));
      const { answer } = await apiAskSupport(q, history.slice(0, -1));
      setMessages([...next, { role: "assistant", content: answer }]);
    } catch {
      setMessages([...next, { role: "assistant", content: "Sorry, I'm having trouble connecting right now. Please try again in a moment." }]);
    } finally {
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: (Platform.OS === "web" ? 0 : insets.top) + 12 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Help & Support</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 160 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Hero */}
        <View style={[styles.hero, { backgroundColor: colors.primary + "12" }]}>
          <Text style={styles.heroEmoji}>💬</Text>
          <Text style={[styles.heroTitle, { color: colors.foreground }]}>How can we help?</Text>
          <Text style={[styles.heroSub, { color: colors.mutedForeground }]}>Browse the FAQ below or ask our AI assistant anything about SELLO.</Text>
        </View>

        {/* FAQ */}
        <View style={styles.sectionLabel}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Frequently Asked Questions</Text>
        </View>
        <View style={[styles.faqCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {FAQS.map((item, idx) => (
            <View key={idx}>
              <Pressable
                style={[styles.faqRow, idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setOpenFaq(openFaq === idx ? null : idx);
                }}
              >
                <Text style={[styles.faqQ, { color: colors.foreground }]}>{item.q}</Text>
                <Ionicons
                  name={openFaq === idx ? "chevron-up" : "chevron-down"}
                  size={16}
                  color={colors.mutedForeground}
                />
              </Pressable>
              {openFaq === idx && (
                <View style={[styles.faqAnswer, { backgroundColor: colors.muted }]}>
                  <Text style={[styles.faqA, { color: colors.foreground }]}>{item.a}</Text>
                </View>
              )}
            </View>
          ))}
        </View>

        {/* AI Chat */}
        <View style={styles.sectionLabel}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>AI Assistant</Text>
          <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>Ask anything about SELLO</Text>
        </View>

        {messages.length === 0 && (
          <View style={[styles.chatEmpty, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={styles.chatEmptyEmoji}>🤖</Text>
            <Text style={[styles.chatEmptyText, { color: colors.mutedForeground }]}>
              Hi! I'm the SELLO assistant. Ask me anything — how to sell, boost, chat with sellers, or anything else.
            </Text>
          </View>
        )}

        {messages.map((msg, idx) => (
          <View
            key={idx}
            style={[
              styles.bubble,
              msg.role === "user"
                ? [styles.userBubble, { backgroundColor: colors.primary }]
                : [styles.aiBubble, { backgroundColor: colors.card, borderColor: colors.border }],
            ]}
          >
            {msg.role === "assistant" && (
              <Text style={[styles.bubbleRole, { color: colors.primary }]}>SELLO Assistant</Text>
            )}
            <Text style={[styles.bubbleText, { color: msg.role === "user" ? colors.primaryForeground : colors.foreground }]}>
              {msg.content}
            </Text>
          </View>
        ))}

        {loading && (
          <View style={[styles.bubble, styles.aiBubble, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <ActivityIndicator size="small" color={colors.primary} />
          </View>
        )}

        {/* Contact email */}
        <View style={styles.contactWrap}>
          <Text style={[styles.contactText, { color: colors.mutedForeground }]}>
            Still need help? Email us at{" "}
            <Text style={{ color: colors.primary }}>support@sello.lu</Text>
          </Text>
        </View>
      </ScrollView>

      {/* Input bar */}
      <View style={[styles.inputBar, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: insets.bottom + 8 }]}>
        <TextInput
          style={[styles.input, { color: colors.foreground, backgroundColor: colors.muted }]}
          placeholder="Ask a question…"
          placeholderTextColor={colors.mutedForeground}
          value={question}
          onChangeText={setQuestion}
          onSubmitEditing={sendQuestion}
          returnKeyType="send"
          multiline={false}
        />
        <Pressable
          style={[styles.sendBtn, { backgroundColor: question.trim() ? colors.primary : colors.muted }]}
          onPress={sendQuestion}
          disabled={!question.trim() || loading}
        >
          <Ionicons name="send" size={18} color={question.trim() ? colors.primaryForeground : colors.mutedForeground} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { flex: 1, fontSize: 17, fontFamily: "Inter_700Bold", textAlign: "center" },
  hero: { paddingHorizontal: 24, paddingVertical: 28, alignItems: "center", gap: 8 },
  heroEmoji: { fontSize: 40 },
  heroTitle: { fontSize: 22, fontFamily: "Inter_700Bold" },
  heroSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  sectionLabel: { flexDirection: "row", alignItems: "baseline", gap: 8, paddingHorizontal: 16, paddingTop: 20, paddingBottom: 8 },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  sectionSub: { fontSize: 13, fontFamily: "Inter_400Regular" },
  faqCard: { marginHorizontal: 16, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, overflow: "hidden" },
  faqRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  faqQ: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold", lineHeight: 20 },
  faqAnswer: { paddingHorizontal: 16, paddingBottom: 14 },
  faqA: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  chatEmpty: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 8,
    alignItems: "center",
  },
  chatEmptyEmoji: { fontSize: 32 },
  chatEmptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  bubble: { marginHorizontal: 16, marginVertical: 4, padding: 12, borderRadius: 14, gap: 4 },
  userBubble: { alignSelf: "flex-end", borderBottomRightRadius: 4, maxWidth: "80%" },
  aiBubble: { alignSelf: "flex-start", borderWidth: StyleSheet.hairlineWidth, borderBottomLeftRadius: 4, maxWidth: "85%" },
  bubbleRole: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  bubbleText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  contactWrap: { paddingHorizontal: 16, paddingTop: 24, paddingBottom: 8, alignItems: "center" },
  contactText: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
  inputBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 22 },
  sendBtn: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
});
