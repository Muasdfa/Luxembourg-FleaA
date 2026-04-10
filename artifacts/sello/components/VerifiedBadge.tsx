import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

export function VerifiedBadge({ size = "sm" }: { size?: "sm" | "md" }) {
  const colors = useColors();
  const iconSize = size === "sm" ? 12 : 15;
  const fontSize = size === "sm" ? 10 : 12;

  return (
    <View style={[styles.badge, { backgroundColor: colors.verified }]}>
      <Ionicons name="checkmark-circle" size={iconSize} color={colors.verifiedForeground} />
      <Text style={[styles.text, { color: colors.verifiedForeground, fontSize }]}>
        {size === "md" ? "Verified Seller" : "Verified"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    paddingHorizontal: 7,
    paddingVertical: 3,
    gap: 3,
  },
  text: {
    fontFamily: "Inter_600SemiBold",
  },
});
