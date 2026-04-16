import { Tabs, useRouter } from "expo-router";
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

  const bottomOffset = Platform.OS === "ios" ? insets.bottom + 8 : 12;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.barContainer, { bottom: bottomOffset }]}
    >
      <View style={[styles.bar, { backgroundColor: colors.card }]}>
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const isSell = route.name === "sell";
          const icon = ICONS[route.name];
          const color = focused ? colors.primary : colors.mutedForeground;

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
                style={styles.tabItem}
                hitSlop={6}
              >
                <View style={[styles.sellBtn, { backgroundColor: colors.primary }]}>
                  <Ionicons name="add" size={28} color="#fff" />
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
              {/* Active top line */}
              <View
                style={[
                  styles.activeBar,
                  { backgroundColor: focused ? colors.primary : "transparent" },
                ]}
              />

              {/* Icon (with badge for chat) */}
              <View style={styles.iconWrap}>
                <Ionicons
                  name={focused ? icon?.on : icon?.off}
                  size={23}
                  color={color}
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
                    color,
                    fontFamily: focused
                      ? "Inter_600SemiBold"
                      : "Inter_400Regular",
                  },
                ]}
              >
                {LABELS[i]}
              </Text>
            </Pressable>
          );
        })}
      </View>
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
    left: 14,
    right: 14,
    alignItems: "center",
  },
  bar: {
    flexDirection: "row",
    borderRadius: 22,
    width: "100%",
    height: 62,
    alignItems: "center",
    // shadow
    shadowColor: "#000",
    shadowOpacity: 0.10,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
    // hairline border for light mode definition
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(0,0,0,0.07)",
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 2,
    height: "100%",
    gap: 2,
  },
  activeBar: {
    position: "absolute",
    top: 0,
    width: 24,
    height: 3,
    borderRadius: 2,
  },
  iconWrap: {
    width: 30,
    height: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 10,
    letterSpacing: 0.1,
  },
  // Sell button — elevated pill above the bar
  sellBtn: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#5BC984",
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
    marginTop: -6,
  },
  // Chat badge
  badge: {
    position: "absolute",
    top: -2,
    right: -4,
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
