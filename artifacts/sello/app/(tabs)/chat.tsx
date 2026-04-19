import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/context/ChatContext";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

export default function ChatScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { getConversationsForUser, deleteConversation, isConversationUnread } = useChat();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const [editMode, setEditMode] = useState(false);

  if (!user) {
    return (
      <View style={[styles.authWall, { backgroundColor: colors.background, paddingTop: topInset + 60 }]}>
        <Ionicons name="chatbubbles-outline" size={64} color={colors.mutedForeground} />
        <Text style={[styles.authTitle, { color: colors.foreground }]}>{t.messages}</Text>
        <Text style={[styles.authSub, { color: colors.mutedForeground }]}>Login to chat with sellers</Text>
        <Pressable
          style={[styles.authBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
          onPress={() => router.push("/auth")}
        >
          <Text style={[styles.authBtnText, { color: colors.primaryForeground }]}>{t.login}</Text>
        </Pressable>
      </View>
    );
  }

  const conversations = getConversationsForUser(user.id);

  const handleDelete = (id: string, name: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      "Delete conversation",
      `Delete your chat with ${name}? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deleteConversation(id);
            if (conversations.length <= 1) setEditMode(false);
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.background, borderBottomColor: colors.border, paddingTop: topInset + 12 }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>{t.messages}</Text>
        {conversations.length > 0 && (
          <Pressable onPress={() => setEditMode((v) => !v)} hitSlop={12}>
            <Text style={[styles.editBtn, { color: colors.primary }]}>
              {editMode ? "Done" : "Edit"}
            </Text>
          </Pressable>
        )}
      </View>

      <FlatList
        data={conversations}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 100 }}
        renderItem={({ item }) => {
          const lastMsg = item.messages[item.messages.length - 1];
          const isMe = lastMsg?.senderId === user.id;
          const other = item.buyerId === user.id ? item.sellerName : item.buyerName;
          const unread = isConversationUnread(item.id, user.id);

          return (
            <Pressable
              style={({ pressed }) => [
                styles.convRow,
                { borderBottomColor: colors.border, opacity: pressed ? 0.8 : 1 },
                unread && { backgroundColor: colors.primary + "0D" },
              ]}
              onPress={() => {
                if (editMode) return;
                router.push(`/chat/${item.id}` as any);
              }}
            >
              {editMode && (
                <Pressable
                  style={[styles.deleteCircle, { backgroundColor: colors.destructive }]}
                  onPress={() => handleDelete(item.id, other)}
                >
                  <Ionicons name="remove" size={18} color="#fff" />
                </Pressable>
              )}

              <View style={{ position: "relative" }}>
                <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                  <Text style={[styles.avatarText, { color: colors.primaryForeground }]}>
                    {other.charAt(0).toUpperCase()}
                  </Text>
                </View>
                {unread && (
                  <View style={[styles.unreadDot, { backgroundColor: colors.primary, borderColor: colors.background }]} />
                )}
              </View>

              <View style={styles.convContent}>
                <View style={styles.convTop}>
                  <Text style={[
                    styles.convName,
                    { color: colors.foreground },
                    unread && styles.convNameUnread,
                  ]}>
                    {other}
                  </Text>
                  <Text style={[
                    styles.convTime,
                    { color: unread ? colors.primary : colors.mutedForeground },
                    unread && styles.convTimeUnread,
                  ]}>
                    {timeAgo(item.lastMessageAt)}
                  </Text>
                </View>
                <Text style={[styles.convTitle, { color: colors.primary }]} numberOfLines={1}>
                  {item.listingTitle} — €{item.listingPrice}
                </Text>
                {lastMsg && (
                  <Text
                    style={[
                      styles.convLast,
                      { color: unread ? colors.foreground : colors.mutedForeground },
                      unread && styles.convLastUnread,
                    ]}
                    numberOfLines={1}
                  >
                    {isMe ? "You: " : ""}{lastMsg.type === "offer" ? `Offer: €${lastMsg.offerAmount}` : lastMsg.text}
                  </Text>
                )}
              </View>

              {editMode && (
                <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
              )}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="chatbubble-ellipses-outline" size={52} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.foreground }]}>{t.noMessages}</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Browse listings and contact sellers to start chatting
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  authWall: { flex: 1, alignItems: "center", paddingHorizontal: 32, gap: 16 },
  authTitle: { fontSize: 24, fontFamily: "Inter_700Bold" },
  authSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  authBtn: { paddingHorizontal: 32, paddingVertical: 14, marginTop: 8 },
  authBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 24, fontFamily: "Inter_700Bold" },
  editBtn: { fontSize: 16, fontFamily: "Inter_500Medium" },
  convRow: { flexDirection: "row", paddingVertical: 14, paddingRight: 16, paddingLeft: 12, borderBottomWidth: 1, gap: 12, alignItems: "center" },
  deleteCircle: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 20, fontFamily: "Inter_700Bold" },
  unreadDot: { position: "absolute", bottom: 1, right: 1, width: 13, height: 13, borderRadius: 7, borderWidth: 2 },
  convContent: { flex: 1, gap: 2 },
  convTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  convName: { fontSize: 15, fontFamily: "Inter_500Medium" },
  convNameUnread: { fontFamily: "Inter_700Bold" },
  convTime: { fontSize: 12, fontFamily: "Inter_400Regular" },
  convTimeUnread: { fontFamily: "Inter_600SemiBold" },
  convTitle: { fontSize: 12, fontFamily: "Inter_500Medium" },
  convLast: { fontSize: 13, fontFamily: "Inter_400Regular" },
  convLastUnread: { fontFamily: "Inter_600SemiBold" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 32 },
  emptyText: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  emptySub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
