import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

export function VerifiedBadge({ size = "sm" }: { size?: "sm" | "md" }) {
  const colors = useColors();
  const iconSize = size === "sm" ? 12 : 16;
  const fontSize = size === "sm" ? 10 : 12;

  return (
    <View style={[styles.badge, { backgroundColor: colors.verified }]}>
      <Ionicons name="checkmark-circle" size={iconSize} color={colors.verifiedForeground} />
      {size === "md" && (
        <Text style={[styles.text, { color: colors.verifiedForeground, fontSize }]}>Verified</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    paddingHorizontal: 6,
    paddingVertical: 2,
    gap: 3,
  },
  text: {
    fontFamily: "Inter_600SemiBold",
  },
});
