import { Tabs, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { BlurView } from "expo-blur";

import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/context/ChatContext";
import * as Haptics from "expo-haptics";

// ── Shared constant so screens can pad their content ────────────────────────
export const TAB_BAR_HEIGHT = 64;
export const TAB_BAR_MARGIN = 12;

// ── Icon map ────────────────────────────────────────────────────────────────
const ICONS: Record<string, { on: any; off: any }> = {
  index:  { on: "home",         off: "home-outline" },
  search: { on: "search",       off: "search-outline" },
  sell:   { on: "add",          off: "add" },
  chat:   { on: "chatbubble",   off: "chatbubble-outline" },
  more:   { on: "person",       off: "person-outline" },
};

// ── Custom floating tab bar ──────────────────────────────────────────────────
function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { unreadCount } = useChat();

  const LABELS = [t.home, t.search, "", t.chat, t.more];
  const chatBadge = user ? unreadCount(user.id) : 0;
  const isDark = colors.background === "#0A0A0B" || colors.background === "#111827";

  const bottomOffset = Platform.OS === "ios"
    ? insets.bottom + TAB_BAR_MARGIN
    : TAB_BAR_MARGIN;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.barContainer, { bottom: bottomOffset }]}
    >
      <BlurView
        intensity={isDark ? 55 : 75}
        tint={isDark ? "dark" : "light"}
        style={styles.blurWrap}
      >
        {/* Overlay tint to ensure legibility */}
        <View
          style={[
            styles.overlay,
            { backgroundColor: isDark ? "rgba(18,18,20,0.55)" : "rgba(255,255,255,0.55)" },
          ]}
        />

        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const isSell = route.name === "sell";
          const icon = ICONS[route.name];
          const activeColor = colors.primary;
          const inactiveColor = colors.mutedForeground;

          const onPress = () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          // ── Sell (center) button ──────────────────────────────────────────
          if (isSell) {
            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                style={styles.sellWrap}
                hitSlop={6}
              >
                <View style={[styles.sellBtn, { backgroundColor: colors.primary }]}>
                  <Ionicons name="add" size={30} color="#fff" />
                </View>
              </Pressable>
            );
          }

          // ── Regular tab ───────────────────────────────────────────────────
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={styles.tabItem}
              hitSlop={4}
            >
              {/* Active pill background */}
              {focused && (
                <View
                  style={[
                    styles.activePill,
                    { backgroundColor: isDark ? "rgba(91,201,132,0.15)" : "rgba(91,201,132,0.12)" },
                  ]}
                />
              )}

              {/* Icon with badge */}
              <View style={styles.iconWrap}>
                <Ionicons
                  name={focused ? icon?.on : icon?.off}
                  size={22}
                  color={focused ? activeColor : inactiveColor}
                />
                {route.name === "chat" && chatBadge > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {chatBadge > 9 ? "9+" : chatBadge}
                    </Text>
                  </View>
                )}
              </View>

              {/* Label */}
              <Text
                style={[
                  styles.label,
                  {
                    color: focused ? activeColor : inactiveColor,
                    fontFamily: focused ? "Inter_600SemiBold" : "Inter_400Regular",
                  },
                ]}
                numberOfLines={1}
              >
                {LABELS[i]}
              </Text>
            </Pressable>
          );
        })}
      </BlurView>
    </View>
  );
}

// ── Layout ───────────────────────────────────────────────────────────────────
export default function TabLayout() {
  const colors = useColors();
  const { t } = useLanguage();

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index"  options={{ title: t.home }} />
      <Tabs.Screen name="search" options={{ title: t.search }} />
      <Tabs.Screen name="sell"   options={{ title: t.sell }} />
      <Tabs.Screen name="chat"   options={{ title: t.chat }} />
      <Tabs.Screen name="more"   options={{ title: t.more }} />
    </Tabs>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  barContainer: {
    position: "absolute",
    left: 16,
    right: 16,
    height: TAB_BAR_HEIGHT,
    borderRadius: 26,
    overflow: "hidden",
    // Outer shadow
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 16,
  },
  blurWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 26,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.22)",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 26,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    gap: 3,
  },
  // Soft filled pill behind the active icon
  activePill: {
    position: "absolute",
    width: 52,
    height: 44,
    borderRadius: 14,
  },
  iconWrap: {
    width: 28,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 10,
    letterSpacing: 0.1,
  },
  // Sell button
  sellWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
  },
  sellBtn: {
    width: 50,
    height: 50,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#5BC984",
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
    marginTop: -10,
  },
  // Chat badge
  badge: {
    position: "absolute",
    top: -3,
    right: -5,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: "#EF4444",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: "#fff",
  },
  badgeText: {
    color: "#fff",
    fontSize: 8,
    fontFamily: "Inter_700Bold",
    lineHeight: 12,
  },
});
