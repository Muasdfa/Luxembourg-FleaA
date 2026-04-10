import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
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
    icon: "storefront-outline" as const,
    title: "Luxembourg's\nMarketplace",
    desc: "Buy and sell second-hand items right here in Luxembourg. Thousands of listings, zero fees.",
    accent: "#5BC984",
  },
  {
    icon: "shield-checkmark-outline" as const,
    title: "Verified\nSellers",
    desc: "Browse with confidence. Our verified badge means the seller's identity has been confirmed.",
    accent: "#5BC984",
  },
  {
    icon: "cash-outline" as const,
    title: "Cash & Local,\nAlways Safe",
    desc: "Meet in person, pay in cash. No hidden fees, no online payments. Simple and safe.",
    accent: "#5BC984",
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
    } else {
      router.replace("/(tabs)");
    }
  };

  const skip = () => router.replace("/(tabs)");

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Skip */}
      {index < SLIDES.length - 1 && (
        <Pressable
          style={[styles.skip, { top: (Platform.OS === "web" ? 24 : insets.top) + 12 }]}
          onPress={skip}
        >
          <Text style={[styles.skipText, { color: colors.mutedForeground }]}>Skip</Text>
        </Pressable>
      )}

      {/* Slides */}
      <FlatList
        ref={listRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        keyExtractor={(_, i) => String(i)}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View style={[styles.iconWrap, { backgroundColor: colors.primary + "18", borderRadius: 60 }]}>
              <Ionicons name={item.icon} size={80} color={colors.primary} />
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
      <View style={[styles.actions, { paddingBottom: insets.bottom + 24 }]}>
        <Pressable
          style={({ pressed }) => [
            styles.primaryBtn,
            { backgroundColor: colors.primary, borderRadius: colors.radius, opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={() => router.push("/auth?mode=register")}
        >
          <Text style={[styles.primaryBtnText, { color: colors.primaryForeground }]}>Create Account</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.secondaryBtn,
            { borderColor: colors.border, borderRadius: colors.radius, backgroundColor: colors.card, opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={() => router.push("/auth?mode=login")}
        >
          <Text style={[styles.secondaryBtnText, { color: colors.foreground }]}>Log In</Text>
        </Pressable>

        <Pressable onPress={skip}>
          <Text style={[styles.browseText, { color: colors.mutedForeground }]}>Browse without account →</Text>
        </Pressable>
      </View>

      {/* Nav arrows */}
      {index < SLIDES.length - 1 && (
        <Pressable
          style={[styles.nextBtn, { bottom: insets.bottom + 160, backgroundColor: colors.primary }]}
          onPress={goNext}
        >
          <Ionicons name="arrow-forward" size={22} color={colors.primaryForeground} />
        </Pressable>
      )}

      {/* Flag */}
      <View style={[styles.flagRow, { bottom: insets.bottom + 120 }]}>
        <Text style={{ fontSize: 14 }}>🇱🇺</Text>
        <Text style={[styles.flagText, { color: colors.mutedForeground }]}>Exclusively Luxembourg</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  skip: { position: "absolute", right: 20, zIndex: 10 },
  skipText: { fontSize: 15, fontFamily: "Inter_400Regular" },
  slide: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    paddingTop: 80,
    paddingBottom: 260,
    gap: 20,
  },
  iconWrap: { width: 160, height: 160, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  slideTitle: { fontSize: 34, fontFamily: "Inter_700Bold", textAlign: "center", lineHeight: 40 },
  slideDesc: { fontSize: 16, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 24 },
  dots: { position: "absolute", bottom: 280, alignSelf: "center", flexDirection: "row", gap: 6 },
  dot: { height: 8, borderRadius: 4 },
  flagRow: { position: "absolute", alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 6 },
  flagText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  actions: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    gap: 12,
  },
  primaryBtn: { paddingVertical: 16, alignItems: "center" },
  primaryBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  secondaryBtn: { paddingVertical: 16, alignItems: "center", borderWidth: 1 },
  secondaryBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  browseText: { textAlign: "center", fontSize: 14, fontFamily: "Inter_400Regular", paddingVertical: 4 },
  nextBtn: {
    position: "absolute",
    right: 24,
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
});
