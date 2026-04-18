import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import React, { useRef } from "react";
import {
  Animated,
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

export const TAB_BAR_INNER_H = 56;

const ICONS: Record<string, { on: any; off: any }> = {
  index:     { on: "home",         off: "home-outline" },
  favorites: { on: "heart",        off: "heart-outline" },
  sell:      { on: "add",          off: "add" },
  chat:      { on: "mail",         off: "mail-outline" },
  more:      { on: "person",       off: "person-outline" },
};

const LABELS: Record<string, string> = {
  index:     "Home",
  favorites: "Favorites",
  sell:      "Sell",
  chat:      "Inbox",
  more:      "You",
};

function TabItem({
  route,
  focused,
  chatBadge,
  colors,
  onPress,
}: {
  route: any;
  focused: boolean;
  chatBadge: number;
  colors: any;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const icon  = ICONS[route.name];
  const label = LABELS[route.name] ?? route.name;
  const activeClr   = colors.foreground;
  const inactiveClr = colors.isDark ? "#666" : "#B0B0B0";

  const handlePressIn = () => {
    Animated.spring(scale, { toValue: 0.85, useNativeDriver: true, speed: 50, bounciness: 0 }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 3 }).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.tabItem}
      hitSlop={4}
    >
      {({ pressed }) => (
        <Animated.View
          style={[styles.innerWrap, { transform: [{ scale }], opacity: pressed ? 0.65 : 1 }]}
        >
          <View style={styles.iconWrap}>
            <Ionicons
              name={focused ? icon?.on : icon?.off}
              size={24}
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
            {label}
          </Text>
        </Animated.View>
      )}
    </Pressable>
  );
}

function SellTab({ colors, onPress }: { colors: any; onPress: () => void }) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, { toValue: 0.88, useNativeDriver: true, speed: 50, bounciness: 0 }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 5 }).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.sellWrap}
      hitSlop={6}
    >
      {({ pressed }) => (
        <Animated.View style={{ alignItems: "center", gap: 3, transform: [{ scale }], opacity: pressed ? 0.85 : 1 }}>
          <View style={[styles.sellCircle, { backgroundColor: colors.primary }]}>
            <Ionicons name="add" size={30} color={colors.isDark ? "#111" : "#fff"} />
          </View>
          <Text style={[styles.label, { color: colors.isDark ? "#666" : "#B0B0B0", fontFamily: "Inter_400Regular" }]}>
            Sell
          </Text>
        </Animated.View>
      )}
    </Pressable>
  );
}

function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const colors      = useColors();
  const insets      = useSafeAreaInsets();
  const { user }    = useAuth();
  const { unreadCount } = useChat();

  const chatBadge  = user ? unreadCount(user.id) : 0;
  const { isDark } = colors;

  const barBg     = isDark ? "#111113" : "#FFFFFF";
  const topBorder = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.09)";
  const bottomPad = Platform.OS === "ios" ? insets.bottom : 6;

  return (
    <View style={[styles.outerWrap, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.bar,
          {
            backgroundColor: barBg,
            borderTopColor: topBorder,
            paddingBottom: bottomPad,
          },
        ]}
      >
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const onPress = () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
          };

          if (route.name === "sell") {
            return <SellTab key={route.key} colors={colors} onPress={onPress} />;
          }

          return (
            <TabItem
              key={route.key}
              route={route}
              focused={focused}
              chatBadge={chatBadge}
              colors={colors}
              onPress={onPress}
            />
          );
        })}
      </View>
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
  outerWrap: { width: "100%" },
  bar: {
    flexDirection: "row",
    width: "100%",
    borderTopWidth: StyleSheet.hairlineWidth,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: -1 },
    elevation: 10,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: TAB_BAR_INNER_H,
  },
  innerWrap: { alignItems: "center", gap: 3 },
  iconWrap: {
    width: 28,
    height: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { fontSize: 10, letterSpacing: 0.1 },
  sellWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: TAB_BAR_INNER_H,
  },
  sellCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#5BC984",
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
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
  badgeText: { color: "#fff", fontSize: 8, fontFamily: "Inter_700Bold", lineHeight: 12 },
});
