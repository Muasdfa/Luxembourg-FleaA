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
import * as Haptics from "expo-haptics";
import { useChat } from "@/context/ChatContext";
import { useAuth } from "@/context/AuthContext";

export const TAB_BAR_INNER_H = 63;

const ICONS: Record<string, { on: any; off: any; label: string }> = {
  index: { on: "home", off: "storefront-outline", label: "Home" },
  search: { on: "heart", off: "heart-outline", label: "Favorites" },
  sell: { on: "add-circle-outline", off: "add-circle-outline", label: "Sell" },
  chat: { on: "mail", off: "mail-outline", label: "Inbox" },
  more: { on: "person", off: "person-outline", label: "You" },
};

function TabItem({ route, focused, chatBadge, onPress }: {
  route: any;
  focused: boolean;
  chatBadge: number;
  onPress: () => void;
}) {
  const icon = ICONS[route.name];
  const color = focused ? "#111D20" : "#526064";
  const size = route.name === "sell" ? 31 : 28;

  return (
    <Pressable onPress={onPress} style={styles.tabItem} hitSlop={6}>
      <View style={styles.iconWrap}>
        <Ionicons name={focused ? icon?.on : icon?.off} size={size} color={color} />
        {route.name === "chat" && chatBadge > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{chatBadge > 9 ? "9+" : chatBadge}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.label, { color, fontFamily: focused ? "Inter_600SemiBold" : "Inter_400Regular" }]} numberOfLines={1}>
        {icon?.label}
      </Text>
    </Pressable>
  );
}

function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { unreadCount } = useChat();
  const chatBadge = user ? unreadCount(user.id) : 0;
  const bottomPad = Platform.OS === "ios" ? Math.max(insets.bottom, 4) : 6;

  return (
    <View style={[styles.bar, { paddingBottom: bottomPad }]}> 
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

        return <TabItem key={route.key} route={route} focused={focused} chatBadge={chatBadge} onPress={onPress} />;
      })}
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs tabBar={(props) => <CustomTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="search" options={{ title: "Favorites" }} />
      <Tabs.Screen name="sell" options={{ title: "Sell" }} />
      <Tabs.Screen name="chat" options={{ title: "Inbox" }} />
      <Tabs.Screen name="more" options={{ title: "You" }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#D9DEE0",
    paddingTop: 4,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-start",
    height: TAB_BAR_INNER_H,
  },
  iconWrap: {
    width: 34,
    height: 31,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: -0.2,
  },
  badge: {
    position: "absolute",
    top: -2,
    right: -3,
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
