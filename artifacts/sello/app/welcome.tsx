import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

const { width } = Dimensions.get("window");

const SLIDES = [
  {
    emoji: "🛍️",
    title: "Luxembourg's\nMarketplace",
    desc: "Buy and sell second-hand items right here in Luxembourg. Thousands of listings, zero fees.",
  },
  {
    emoji: "✅",
    title: "Verified\nSellers",
    desc: "Browse with confidence. Our verified badge means the seller's identity has been confirmed.",
  },
  {
    emoji: "💶",
    title: "Cash & Local,\nAlways Safe",
    desc: "Meet in person, pay in cash. No hidden fees, no online payments. Simple and safe.",
  },
];

export default function WelcomeScreen() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList>(null);

  const goNext = () => {
    if (index < SLIDES.length - 1) {
      const next = index + 1;
      setIndex(next);
      listRef.current?.scrollToIndex({ index: next, animated: true });
    }
  };

  const isLast = index === SLIDES.length - 1;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.topBar, { paddingTop: (Platform.OS === "web" ? 24 : insets.top) + 12 }]}>
        <Image source={require("@/assets/images/logo.png")} style={styles.logoImg} resizeMode="contain" />
        <View style={styles.flagRow}>
          <Text style={styles.flag}>🇱🇺</Text>
          <Text style={[styles.flagText, { color: colors.mutedForeground }]}>Luxembourg only</Text>
        </View>
      </View>

      {/* Slides */}
      <FlatList
        ref={listRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        keyExtractor={(_, i) => String(i)}
        style={styles.slideList}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View style={[styles.emojiWrap, { backgroundColor: colors.muted }]}>
              <Text style={styles.slideEmoji}>{item.emoji}</Text>
            </View>
            <Text style={[styles.slideTitle, { color: colors.foreground }]}>{item.title}</Text>
            <Text style={[styles.slideDesc, { color: colors.mutedForeground }]}>{item.desc}</Text>
          </View>
        )}
      />

      {/* Dots */}
      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              {
                backgroundColor: i === index ? colors.primary : colors.border,
                width: i === index ? 24 : 8,
              },
            ]}
          />
        ))}
      </View>

      {/* Actions */}
      <View style={[styles.actions, { paddingBottom: insets.bottom + 32 }]}>
        {!isLast ? (
          /* Show a big Next button on slides 1 and 2 */
          <Pressable
            style={({ pressed }) => [
              styles.nextBig,
              { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
            ]}
            onPress={goNext}
          >
            <Text style={[styles.nextBigText, { color: colors.primaryForeground }]}>Next</Text>
            <Ionicons name="arrow-forward" size={18} color={colors.primaryForeground} />
          </Pressable>
        ) : (
          /* On last slide — show auth buttons */
          <>
            <Pressable
              style={({ pressed }) => [
                styles.primaryBtn,
                { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
              ]}
              onPress={() => router.push("/auth?mode=register")}
            >
              <Text style={[styles.primaryBtnText, { color: colors.primaryForeground }]}>
                Create Account
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.secondaryBtn,
                { borderColor: colors.border, backgroundColor: colors.card, opacity: pressed ? 0.85 : 1 },
              ]}
              onPress={() => router.push("/auth?mode=login")}
            >
              <Text style={[styles.secondaryBtnText, { color: colors.foreground }]}>
                Log In
              </Text>
            </Pressable>
          </>
        )}

        {/* Always show direct access to login below */}
        {!isLast && (
          <Pressable onPress={() => router.push("/auth?mode=login")}>
            <Text style={[styles.alreadyHave, { color: colors.mutedForeground }]}>
              Already have an account?{" "}
              <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>Log in</Text>
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
  logoImg: { width: 96, height: 38 },
  flagRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  flag: { fontSize: 16 },
  flagText: { fontSize: 12, fontFamily: "Inter_400Regular" },

  slideList: { flex: 1 },
  slide: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    gap: 24,
    paddingBottom: 20,
  },
  emojiWrap: {
    width: 148,
    height: 148,
    borderRadius: 74,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  slideEmoji: { fontSize: 72 },
  slideTitle: { fontSize: 34, fontFamily: "Inter_700Bold", textAlign: "center", lineHeight: 42 },
  slideDesc: { fontSize: 16, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 25, maxWidth: 300 },

  dots: { alignSelf: "center", flexDirection: "row", gap: 6, marginBottom: 24 },
  dot: { height: 8, borderRadius: 4 },

  actions: {
    paddingHorizontal: 24,
    gap: 12,
  },
  nextBig: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 14,
  },
  nextBigText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },

  primaryBtn: { paddingVertical: 16, alignItems: "center", borderRadius: 14 },
  primaryBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  secondaryBtn: { paddingVertical: 16, alignItems: "center", borderRadius: 14, borderWidth: 1 },
  secondaryBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },

  alreadyHave: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", paddingVertical: 4 },
});
