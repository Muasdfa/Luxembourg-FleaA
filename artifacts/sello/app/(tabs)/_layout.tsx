import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";

import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/context/ChatContext";
import * as Haptics from "expo-haptics";

export const TAB_BAR_INNER_H = 52;

const TABS: { name: string; label: string; on: any; off: any }[] = [
  { name: "index",     label: "Home",      on: "home",              off: "home-outline" },
  { name: "favorites", label: "Favorites", on: "heart",             off: "heart-outline" },
  { name: "sell",      label: "Sell",      on: "add-circle",        off: "add-circle-outline" },
  { name: "chat",      label: "Inbox",     on: "mail",              off: "mail-outline" },
  { name: "more",      label: "You",       on: "person",            off: "person-outline" },
];

function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const colors          = useColors();
  const insets          = useSafeAreaInsets();
  const { user }        = useAuth();
  const { unreadCount } = useChat();

  const chatBadge = user ? unreadCount(user.id) : 0;
  const isDark    = colors.isDark;

  const barBg      = isDark ? "#111113" : "#FFFFFF";
  const activeCl   = isDark ? "#F5F5F5" : "#111111";
  const inactiveCl = isDark ? "#555555" : "#BBBBBB";
  const bottomPad  = Platform.OS === "ios" ? insets.bottom : 8;

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: barBg,
          paddingBottom: bottomPad,
          borderTopColor: isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)",
        },
      ]}
    >
      {state.routes.map((route, i) => {
        const tab     = TABS.find((t) => t.name === route.name);
        if (!tab) return null;

        const focused = state.index === i;
        const iconName = focused ? tab.on : tab.off;
        const color    = focused ? activeCl : inactiveCl;
        const isSell   = route.name === "sell";

        const onPress = () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          const event = navigation.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
        };

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            style={styles.tabItem}
            android_ripple={{ color: "transparent" }}
          >
            <View style={styles.iconWrap}>
              <Ionicons
                name={iconName}
                size={isSell ? 30 : 26}
                color={isSell && !focused ? colors.primary : color}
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
                  color: isSell && !focused ? colors.primary : color,
                  fontFamily: focused ? "Inter_600SemiBold" : "Inter_400Regular",
                },
              ]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index"     options={{ title: "Home" }} />
      <Tabs.Screen name="favorites" options={{ title: "Favorites" }} />
      <Tabs.Screen name="sell"      options={{ title: "Sell" }} />
      <Tabs.Screen name="chat"      options={{ title: "Inbox" }} />
      <Tabs.Screen name="more"      options={{ title: "You" }} />
      <Tabs.Screen name="search"    options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    width: "100%",
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 8,
    height: TAB_BAR_INNER_H,
    gap: 3,
  },
  iconWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 10,
    letterSpacing: 0.1,
  },
  badge: {
    position: "absolute",
    top: -3,
    right: -6,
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
  badgeText: { color: "#fff", fontSize: 8, fontFamily: "Inter_700Bold", lineHeight: 12 },
});
