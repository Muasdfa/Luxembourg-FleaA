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
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/context/ChatContext";
import * as Haptics from "expo-haptics";

export const TAB_BAR_INNER_H = 56;

const ICONS: Record<string, { on: any; off: any }> = {
  index:  { on: "home",       off: "home-outline" },
  search: { on: "search",     off: "search-outline" },
  sell:   { on: "add",        off: "add" },
  chat:   { on: "chatbubble", off: "chatbubble-outline" },
  more:   { on: "person",     off: "person-outline" },
};

// ── Animated tab item ────────────────────────────────────────────────────────
function TabItem({
  route,
  focused,
  label,
  chatBadge,
  colors,
  onPress,
}: {
  route: any;
  focused: boolean;
  label: string;
  chatBadge: number;
  colors: any;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const icon  = ICONS[route.name];
  const { isDark } = colors;
  const activeClr   = colors.primary;
  const inactiveClr = isDark ? "#606060" : "#ABABAB";

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.82,
      useNativeDriver: true,
      speed: 50,
      bounciness: 0,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 30,
      bounciness: 4,
    }).start();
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
        <>
          {/* Top active indicator */}
          <View
            style={[
              styles.topIndicator,
              { backgroundColor: focused ? activeClr : "transparent" },
            ]}
          />

          <Animated.View
            style={[
              styles.innerWrap,
              { transform: [{ scale }], opacity: pressed ? 0.7 : 1 },
            ]}
          >
            {/* Icon */}
            <View style={styles.iconWrap}>
              <Ionicons
                name={focused ? icon?.on : icon?.off}
                size={23}
                color={focused ? activeClr : inactiveClr}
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
                  color: focused ? activeClr : inactiveClr,
                  fontFamily: focused ? "Inter_600SemiBold" : "Inter_400Regular",
                },
              ]}
              numberOfLines={1}
            >
              {label}
            </Text>
          </Animated.View>
        </>
      )}
    </Pressable>
  );
}

// ── Sell button ───────────────────────────────────────────────────────────────
function SellTab({
  colors,
  onPress,
}: {
  colors: any;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.88,
      useNativeDriver: true,
      speed: 50,
      bounciness: 0,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 30,
      bounciness: 5,
    }).start();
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
        <Animated.View
          style={[
            styles.sellBtn,
            {
              backgroundColor: colors.primary,
              transform: [{ scale }],
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Ionicons
            name="add"
            size={28}
            color={colors.isDark ? "#111" : "#fff"}
          />
        </Animated.View>
      )}
    </Pressable>
  );
}

// ── Custom tab bar ───────────────────────────────────────────────────────────
function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const colors  = useColors();
  const insets  = useSafeAreaInsets();
  const { t }   = useLanguage();
  const { user }= useAuth();
  const { unreadCount } = useChat();

  const LABELS   = [t.home, t.search, "", t.chat, t.more];
  const chatBadge = user ? unreadCount(user.id) : 0;
  const { isDark } = colors;

  const barBg    = isDark ? "#111113" : "#FFFFFF";
  const topBorder = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.09)";

  // Bottom padding = safe area so content doesn't sit behind home indicator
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
            label={LABELS[i]}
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

// ── Layout ───────────────────────────────────────────────────────────────────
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

// ── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  outerWrap: {
    width: "100%",
  },
  bar: {
    flexDirection: "row",
    width: "100%",
    height: undefined,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    // iOS shadow above the bar
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: -2 },
    elevation: 12,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    height: TAB_BAR_INNER_H,
  },
  topIndicator: {
    width: 28,
    height: 2.5,
    borderRadius: 2,
    marginBottom: 6,
    marginTop: 0,
  },
  innerWrap: {
    alignItems: "center",
    gap: 3,
  },
  iconWrap: {
    width: 28,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 10,
    letterSpacing: 0.15,
  },
  sellWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: TAB_BAR_INNER_H,
  },
  sellBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#5BC984",
    shadowOpacity: 0.4,
    shadowRadius: 10,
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
  badgeText: {
    color: "#fff",
    fontSize: 8,
    fontFamily: "Inter_700Bold",
    lineHeight: 12,
  },
});
