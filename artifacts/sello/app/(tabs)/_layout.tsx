import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";

import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/context/ChatContext";
import * as Haptics from "expo-haptics";

export const TAB_BAR_HEIGHT = 64;
export const TAB_BAR_MARGIN = 12;

const ICONS: Record<string, { on: any; off: any }> = {
  index:  { on: "home",       off: "home-outline" },
  search: { on: "search",     off: "search-outline" },
  sell:   { on: "add",        off: "add" },
  chat:   { on: "chatbubble", off: "chatbubble-outline" },
  more:   { on: "person",     off: "person-outline" },
};

function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { unreadCount } = useChat();

  const LABELS = [t.home, t.search, "", t.chat, t.more];
  const chatBadge = user ? unreadCount(user.id) : 0;
  const { isDark } = colors;

  const bottomOffset = Platform.OS === "ios"
    ? insets.bottom + TAB_BAR_MARGIN
    : TAB_BAR_MARGIN;

  // Bar background — opaque, using the design token
  const barBg   = isDark ? "#161618" : "#FFFFFF";
  const border   = isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.07)";
  const pillBg   = isDark ? "rgba(91,201,132,0.14)" : "rgba(91,201,132,0.11)";
  const shadow   = isDark ? "rgba(0,0,0,0.7)"       : "rgba(0,0,0,0.12)";

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.barContainer,
        {
          bottom: bottomOffset,
          backgroundColor: barBg,
          borderColor: border,
          shadowColor: shadow,
        },
      ]}
    >
      {/* Thin top accent line */}
      <View style={[styles.topLine, { backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)" }]} />

      {state.routes.map((route, i) => {
        const focused  = state.index === i;
        const isSell   = route.name === "sell";
        const icon     = ICONS[route.name];
        const activeClr   = colors.primary;
        const inactiveClr = isDark ? "#555" : "#9A9A9A";

        const onPress = () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          const event = navigation.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
        };

        if (isSell) {
          return (
            <Pressable key={route.key} onPress={onPress} style={styles.sellWrap} hitSlop={6}>
              <View style={[styles.sellBtn, { backgroundColor: colors.primary }]}>
                <Ionicons name="add" size={28} color={isDark ? "#111" : "#fff"} />
              </View>
            </Pressable>
          );
        }

        return (
          <Pressable key={route.key} onPress={onPress} style={styles.tabItem} hitSlop={4}>
            {focused && (
              <View style={[styles.activePill, { backgroundColor: pillBg }]} />
            )}

            <View style={styles.iconWrap}>
              <Ionicons
                name={focused ? icon?.on : icon?.off}
                size={22}
                color={focused ? activeClr : inactiveClr}
              />
              {route.name === "chat" && chatBadge > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{chatBadge > 9 ? "9+" : chatBadge}</Text>
                </View>
              )}
            </View>

            <Text
              style={[
                styles.label,
                {
                  color: focused ? activeClr : inactiveClr,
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
    </View>
  );
}

export default function TabLayout() {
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

const styles = StyleSheet.create({
  barContainer: {
    position: "absolute",
    left: 16,
    right: 16,
    height: TAB_BAR_HEIGHT,
    borderRadius: 22,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    // shadow
    shadowOpacity: 1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 6 },
    elevation: 14,
    overflow: "hidden",
  },
  topLine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    gap: 3,
  },
  activePill: {
    position: "absolute",
    width: 54,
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
  sellWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
  },
  sellBtn: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#5BC984",
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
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
