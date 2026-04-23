import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Image,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SELLO_LOGO = require("../assets/images/logo.png");

const { width } = Dimensions.get("window");

// ── Palette ──────────────────────────────────────────────────────────────────
const BG      = "#0B2D1C";
const BRIGHT  = "#5BC984";   // SELLO green — category labels
const MUTED   = "#1A5C38";   // dark muted green — item words
const BTN_BG  = "#5BC984";
const BTN_FG  = "#0B2D1C";

// ── Slide data ────────────────────────────────────────────────────────────────
const SLIDES = [
  { stat: "+10,000",   sub: "active listings in Luxembourg", bg: "#0B2D1C" },
  { stat: "Zero fees", sub: "buy and sell for free, always",  bg: "#0C1F3E" },
  { stat: "100% local", sub: "meet in person, stay safe",    bg: "#260D3C" },
];

// ── Scrolling row data ────────────────────────────────────────────────────────
// Each sub-array: [categoryName, ...items]
const ROWS: string[][] = [
  ["Electronics", "iPhone", "Samsung", "MacBook", "PlayStation", "iPad", "AirPods", "Sony"],
  ["Clothing",    "Shirts", "Jackets", "Dresses", "Sneakers", "Coats", "Jeans", "Bags"],
  ["Furniture",   "Sofas", "Tables", "Chairs", "Desks", "Wardrobes", "Shelves", "Beds"],
  ["Vehicles",    "Cars", "Bikes", "Scooters", "Parts", "Helmets", "Electric"],
  ["Sports",      "Football", "Tennis", "Running", "Cycling", "Gym", "Swimming"],
  ["Books",       "Novels", "Textbooks", "Comics", "Magazines", "Children's"],
  ["Music",       "Guitar", "Piano", "Vinyl", "Records", "Keyboards", "Drums"],
  ["Garden",      "Plants", "Pots", "Tools", "Seeds", "Outdoor", "Décor"],
  ["Jewelry",     "Rings", "Necklaces", "Bracelets", "Watches", "Earrings"],
  ["Art",         "Paintings", "Prints", "Photography", "Sculptures", "Crafts"],
  ["Toys",        "LEGO", "Board Games", "Figures", "Cards", "Puzzles"],
  ["Baby & Kids", "Strollers", "Clothes", "Toys", "Books", "Furniture"],
  ["Health",      "Skincare", "Perfumes", "Makeup", "Vitamins", "Equipment"],
  ["Pets",        "Dogs", "Cats", "Accessories", "Food", "Grooming", "Beds"],
];

// ── Marquee row ───────────────────────────────────────────────────────────────
function MarqueeRow({ words, reverse, duration }: {
  words: string[];
  reverse: boolean;
  duration: number;
}) {
  const offset = useRef(new Animated.Value(reverse ? -width * 0.6 : 0)).current;

  useEffect(() => {
    const dist = width * 1.2;
    const anim = Animated.loop(
      Animated.timing(offset, {
        toValue: reverse ? 0 : -dist,
        duration,
        useNativeDriver: true,
      }),
    );
    // start with a small initial offset so rows feel staggered
    anim.start();
    return () => anim.stop();
  }, []);

  // Repeat content 4× so it fills the screen while scrolling
  const repeated = [...words, ...words, ...words, ...words];

  return (
    <Animated.View style={[styles.row, { transform: [{ translateX: offset }] }]}>
      {repeated.map((word, i) => {
        const isCategory = i % words.length === 0;
        return (
          <Text
            key={i}
            style={[
              styles.word,
              { color: isCategory ? BRIGHT : MUTED },
            ]}
          >
            {word}{"  "}
          </Text>
        );
      })}
    </Animated.View>
  );
}

// ── Welcome screen ────────────────────────────────────────────────────────────
export default function WelcomeScreen() {
  const router   = useRouter();
  const insets   = useSafeAreaInsets();
  const [idx, setIdx] = useState(0);
  const idxRef  = useRef(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const bgAnim   = useRef(new Animated.Value(0)).current;

  const isLast = idx === SLIDES.length - 1;

  const goTo = (next: number) => {
    const cur = idxRef.current;
    if (next < 0 || next >= SLIDES.length || next === cur) return;
    idxRef.current = next;
    Animated.parallel([
      Animated.sequence([
        Animated.timing(fadeAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
      ]),
      Animated.timing(bgAnim, { toValue: next, duration: 500, useNativeDriver: false }),
    ]).start();
    setTimeout(() => setIdx(next), 180);
  };

  const advance = () => goTo(idxRef.current + 1);

  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dy) < 40,
      onPanResponderRelease: (_, g) => {
        if (g.dx < -40) goTo(idxRef.current + 1);
        else if (g.dx > 40) goTo(idxRef.current - 1);
      },
    })
  ).current;

  const animatedBg = bgAnim.interpolate({
    inputRange: SLIDES.map((_, i) => i),
    outputRange: SLIDES.map((s) => s.bg),
  });

  const topPad = Platform.OS === "web" ? 24 : insets.top;
  const botPad = Platform.OS === "ios" ? insets.bottom + 16 : 24;

  return (
    <Animated.View style={[styles.container, { backgroundColor: animatedBg }]} {...swipe.panHandlers}>
      {/* ── Scrolling background text ── */}
      <View style={styles.rowsContainer}>
        {ROWS.map((words, i) => (
          <MarqueeRow
            key={i}
            words={words}
            reverse={i % 2 === 1}
            duration={18000 + i * 1200}
          />
        ))}
      </View>

      {/* ── Bottom gradient scrim ── */}
      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.72)"]}
        style={styles.scrim}
        pointerEvents="none"
      />

      {/* ── Logo at top ── */}
      <View style={[styles.logoWrap, { top: topPad + 24 }]} pointerEvents="none">
        <Image source={SELLO_LOGO} style={styles.logo} resizeMode="contain" />
      </View>

      {/* ── Bottom stat section ── */}
      <Animated.View style={[styles.bottom, { opacity: fadeAnim, paddingBottom: botPad }]}>
        <Text style={styles.stat}>{SLIDES[idx].stat}</Text>
        <Text style={styles.sub}>{SLIDES[idx].sub}</Text>
      </Animated.View>

      {/* ── Dots ── */}
      <View style={[styles.dots, { bottom: botPad + 72 }]}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              { backgroundColor: i === idx ? "#fff" : "rgba(255,255,255,0.35)", width: i === idx ? 20 : 7 },
            ]}
          />
        ))}
      </View>

      {/* ── Button ── */}
      <View style={[styles.btnRow, { bottom: botPad + 10 }]}>
        {!isLast ? (
          <Pressable
            style={({ pressed }) => [styles.btn, { opacity: pressed ? 0.85 : 1 }]}
            onPress={advance}
          >
            <Text style={styles.btnText}>Next</Text>
          </Pressable>
        ) : (
          <Pressable
            style={({ pressed }) => [styles.btn, { opacity: pressed ? 0.85 : 1 }]}
            onPress={() => router.push("/auth")}
          >
            <Text style={styles.btnText}>Get started</Text>
          </Pressable>
        )}
      </View>

      {/* ── Always visible login link ── */}
      <Pressable
        style={[styles.loginLink, { bottom: botPad - 12 }]}
        onPress={() => router.push("/auth?mode=login")}
      >
        <Text style={styles.loginText}>
          Already have an account?{"  "}
          <Text style={{ color: BRIGHT }}>Log in</Text>
        </Text>
      </Pressable>
    </Animated.View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: "hidden",
  },
  scrim: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "55%",
  },
  rowsContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    gap: 0,
    paddingTop: 20,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
    width: width * 8,
  },
  word: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    lineHeight: 38,
  },

  // Bottom stat
  bottom: {
    position: "absolute",
    left: 24,
    right: 24,
    bottom: 130,
  },
  stat: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
    lineHeight: 44,
    flexShrink: 1,
  },
  sub: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
    lineHeight: 40,
    flexShrink: 1,
  },

  // Dots
  dots: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: { height: 7, borderRadius: 4 },

  // Button
  btnRow: {
    position: "absolute",
    left: 24,
    right: 24,
  },
  btn: {
    backgroundColor: BTN_BG,
    borderRadius: 50,
    paddingVertical: 18,
    alignItems: "center",
  },
  btnText: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: BTN_FG,
  },

  // Login link
  loginLink: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  loginText: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    color: "rgba(255,255,255,0.6)",
  },

  // Logo
  logoWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 10,
  },
  logo: {
    width: 130,
    height: 48,
  },
});
