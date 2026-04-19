import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  KeyboardAvoidingView,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useChat, Message } from "@/context/ChatContext";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

function timeStr(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function ConversationScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getConversation, sendMessage, sendImage, sendOffer, respondToOffer, markAsRead } = useChat();
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState("");
  const [offerModal, setOfferModal] = useState(false);
  const [offerAmount, setOfferAmount] = useState("");
  const [lightboxUri, setLightboxUri] = useState<string | null>(null);
  const [sendingImage, setSendingImage] = useState(false);
  const flatRef = useRef<FlatList>(null);

  const conv = getConversation(id);

  useEffect(() => {
    if (id) markAsRead(id);
  }, [id, markAsRead]);

  if (!conv || !user) {
    return (
      <View style={[styles.notFound, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.foreground }}>Conversation not found</Text>
      </View>
    );
  }

  const other = conv.buyerId === user.id ? conv.sellerName : conv.buyerName;
  const messages = [...conv.messages].reverse();

  const handleSend = async () => {
    if (!text.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await sendMessage(conv.id, user.id, user.name, text.trim());
    setText("");
  };

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"] as any,
      allowsMultipleSelection: false,
      quality: 0.6,
      base64: true,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const uri = asset.base64
      ? `data:image/jpeg;base64,${asset.base64}`
      : asset.uri;
    setSendingImage(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await sendImage(conv.id, user.id, user.name, uri);
    } finally {
      setSendingImage(false);
    }
  };

  const handleSendOffer = async () => {
    const amount = parseFloat(offerAmount);
    if (!amount || amount <= 0) { Alert.alert("Enter a valid amount."); return; }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await sendOffer(conv.id, user.id, user.name, amount);
    setOfferAmount("");
    setOfferModal(false);
  };

  const handleOfferResponse = async (msgId: string, status: "accepted" | "declined") => {
    Haptics.notificationAsync(
      status === "accepted" ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning
    );
    await respondToOffer(conv.id, msgId, status);
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isMe = item.senderId === user.id;

    if (item.type === "offer") {
      const statusColor = item.offerStatus === "accepted" ? colors.success : item.offerStatus === "declined" ? colors.destructive : colors.warning;
      return (
        <View style={[styles.msgWrapper, isMe ? styles.myWrapper : styles.theirWrapper]}>
          <View style={[styles.offerCard, { backgroundColor: colors.card, borderColor: colors.primary, borderRadius: colors.radius }]}>
            <View style={[styles.offerHeader, { backgroundColor: colors.primary + "15" }]}>
              <Ionicons name="pricetag" size={16} color={colors.primary} />
              <Text style={[styles.offerLabel, { color: colors.primary }]}>{t.makeOffer}</Text>
            </View>
            <Text style={[styles.offerAmount, { color: colors.foreground }]}>€{item.offerAmount}</Text>
            <View style={[styles.offerStatus, { backgroundColor: statusColor + "20", borderRadius: 6 }]}>
              <Text style={[styles.offerStatusText, { color: statusColor }]}>
                {item.offerStatus === "pending" ? "Pending" : item.offerStatus === "accepted" ? t.offerAccepted : t.offerDeclined}
              </Text>
            </View>
            {item.offerStatus === "pending" && !isMe && (
              <View style={styles.offerActions}>
                <Pressable
                  style={[styles.offerBtn, { backgroundColor: colors.success, borderRadius: 8 }]}
                  onPress={() => handleOfferResponse(item.id, "accepted")}
                >
                  <Text style={{ color: colors.successForeground, fontSize: 13, fontFamily: "Inter_600SemiBold" }}>{t.acceptOffer}</Text>
                </Pressable>
                <Pressable
                  style={[styles.offerBtn, { backgroundColor: colors.destructive, borderRadius: 8 }]}
                  onPress={() => handleOfferResponse(item.id, "declined")}
                >
                  <Text style={{ color: colors.destructiveForeground, fontSize: 13, fontFamily: "Inter_600SemiBold" }}>{t.declineOffer}</Text>
                </Pressable>
              </View>
            )}
            <Text style={[styles.msgTime, { color: colors.mutedForeground, textAlign: "right" }]}>{timeStr(item.createdAt)}</Text>
          </View>
        </View>
      );
    }

    if (item.type === "image" && item.imageUrl) {
      return (
        <View style={[styles.msgWrapper, isMe ? styles.myWrapper : styles.theirWrapper]}>
          <Pressable
            onPress={() => setLightboxUri(item.imageUrl!)}
            style={[
              styles.imageBubble,
              isMe
                ? { borderRadius: 18, borderBottomRightRadius: 4 }
                : { borderRadius: 18, borderBottomLeftRadius: 4 },
            ]}
          >
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.chatImage}
              resizeMode="cover"
            />
            <View style={[styles.imageTimeRow, { backgroundColor: "rgba(0,0,0,0.35)" }]}>
              <Text style={styles.imageTime}>{timeStr(item.createdAt)}</Text>
            </View>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={[styles.msgWrapper, isMe ? styles.myWrapper : styles.theirWrapper]}>
        <View style={[
          styles.bubble,
          isMe
            ? { backgroundColor: colors.primary, borderRadius: colors.radius }
            : { backgroundColor: colors.secondary, borderRadius: colors.radius, borderWidth: 1, borderColor: colors.border },
        ]}>
          <Text style={[styles.msgText, { color: isMe ? colors.primaryForeground : colors.foreground }]}>
            {item.text}
          </Text>
          <Text style={[styles.msgTime, { color: isMe ? colors.primaryForeground + "80" : colors.mutedForeground }]}>
            {timeStr(item.createdAt)}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <View style={styles.headerInfo}>
          <Text style={[styles.headerName, { color: colors.foreground }]}>{other}</Text>
          <Text style={[styles.headerListing, { color: colors.primary }]} numberOfLines={1}>
            {conv.listingTitle} — €{conv.listingPrice}
          </Text>
        </View>
        <View style={[styles.headerAvatar, { backgroundColor: colors.primary }]}>
          <Text style={[styles.headerAvatarText, { color: colors.primaryForeground }]}>
            {other.charAt(0).toUpperCase()}
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        {/* Cash only reminder */}
        <View style={[styles.reminder, { backgroundColor: colors.warning + "15", borderColor: colors.warning + "30" }]}>
          <Ionicons name="information-circle-outline" size={14} color={colors.warning} />
          <Text style={[styles.reminderText, { color: colors.warning }]}>{t.cashOnly} — {t.meetInPerson}</Text>
        </View>

        <FlatList
          ref={flatRef}
          data={messages}
          keyExtractor={(i) => i.id}
          inverted
          contentContainerStyle={styles.msgs}
          renderItem={renderMessage}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Say hi and ask about the item!
              </Text>
            </View>
          }
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
        />

        {/* Input Bar */}
        <View style={[styles.inputBar, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: insets.bottom + 8 }]}>
          {/* Offer button */}
          <Pressable
            style={[styles.iconBtn, { backgroundColor: colors.secondary, borderRadius: colors.radius }]}
            onPress={() => setOfferModal(true)}
          >
            <Ionicons name="pricetag-outline" size={20} color={colors.primary} />
          </Pressable>

          {/* Image picker button */}
          <Pressable
            style={[styles.iconBtn, { backgroundColor: colors.secondary, borderRadius: colors.radius, opacity: sendingImage ? 0.5 : 1 }]}
            onPress={handlePickImage}
            disabled={sendingImage}
          >
            <Ionicons name={sendingImage ? "hourglass-outline" : "image-outline"} size={20} color={colors.primary} />
          </Pressable>

          <TextInput
            style={[styles.textInput, { backgroundColor: colors.secondary, borderRadius: 20, color: colors.foreground }]}
            placeholder={t.typeMessage}
            placeholderTextColor={colors.mutedForeground}
            value={text}
            onChangeText={setText}
            multiline
            maxLength={1000}
          />

          <Pressable
            style={[styles.sendBtn, { backgroundColor: text.trim() ? colors.primary : colors.secondary, borderRadius: 20 }]}
            onPress={handleSend}
            disabled={!text.trim()}
          >
            <Ionicons name="send" size={18} color={text.trim() ? colors.primaryForeground : colors.mutedForeground} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {/* Offer Modal */}
      <Modal visible={offerModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Pressable onPress={() => setOfferModal(false)}>
              <Text style={[styles.modalCancel, { color: colors.mutedForeground }]}>{t.cancel}</Text>
            </Pressable>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>{t.makeOffer}</Text>
            <View style={{ width: 60 }} />
          </View>
          <View style={styles.offerContent}>
            <Text style={[styles.offerListingTitle, { color: colors.foreground }]}>{conv.listingTitle}</Text>
            <Text style={[styles.offerListingPrice, { color: colors.mutedForeground }]}>Listed at €{conv.listingPrice}</Text>
            <TextInput
              style={[styles.offerInput, { backgroundColor: colors.secondary, borderColor: colors.border, borderRadius: colors.radius, color: colors.foreground }]}
              placeholder="€ Your offer"
              placeholderTextColor={colors.mutedForeground}
              value={offerAmount}
              onChangeText={setOfferAmount}
              keyboardType="numeric"
              autoFocus
            />
            <Pressable
              style={[styles.sendOfferBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
              onPress={handleSendOffer}
            >
              <Text style={[styles.sendOfferText, { color: colors.primaryForeground }]}>{t.sendOffer}</Text>
            </Pressable>
            <View style={[styles.cashNote, { backgroundColor: colors.warning + "15", borderRadius: colors.radius }]}>
              <Ionicons name="cash-outline" size={16} color={colors.warning} />
              <Text style={[styles.cashNoteText, { color: colors.warning }]}>{t.cashOnly} — {t.meetInPerson}</Text>
            </View>
          </View>
        </View>
      </Modal>

      {/* Image Lightbox */}
      <Modal
        visible={!!lightboxUri}
        transparent
        animationType="fade"
        onRequestClose={() => setLightboxUri(null)}
      >
        <Pressable style={styles.lightboxBackdrop} onPress={() => setLightboxUri(null)}>
          <View style={styles.lightboxContainer}>
            {lightboxUri && (
              <Image
                source={{ uri: lightboxUri }}
                style={styles.lightboxImage}
                resizeMode="contain"
              />
            )}
            <Pressable style={styles.lightboxClose} onPress={() => setLightboxUri(null)}>
              <Ionicons name="close-circle" size={34} color="#fff" />
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  notFound: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, gap: 10 },
  headerInfo: { flex: 1 },
  headerName: { fontSize: 16, fontFamily: "Inter_700Bold" },
  headerListing: { fontSize: 12, fontFamily: "Inter_500Medium" },
  headerAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  headerAvatarText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  reminder: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1 },
  reminderText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1 },
  msgs: { padding: 16, gap: 8 },
  msgWrapper: { marginBottom: 4 },
  myWrapper: { alignItems: "flex-end" },
  theirWrapper: { alignItems: "flex-start" },
  bubble: { maxWidth: "75%", paddingHorizontal: 14, paddingVertical: 10, gap: 4 },
  msgText: { fontSize: 15, fontFamily: "Inter_400Regular" },
  msgTime: { fontSize: 10, fontFamily: "Inter_400Regular" },

  // Image bubble
  imageBubble: { overflow: "hidden", maxWidth: "72%" },
  chatImage: { width: 220, height: 220 },
  imageTimeRow: {
    position: "absolute",
    bottom: 0,
    right: 0,
    left: 0,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: "flex-end",
  },
  imageTime: { fontSize: 10, fontFamily: "Inter_400Regular", color: "#fff" },

  // Offer
  offerCard: { maxWidth: "88%", borderWidth: 2, overflow: "hidden" },
  offerHeader: { flexDirection: "row", alignItems: "center", gap: 6, padding: 10 },
  offerLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  offerAmount: { fontSize: 24, fontFamily: "Inter_700Bold", padding: 12, paddingTop: 4 },
  offerStatus: { marginHorizontal: 12, marginBottom: 8, paddingVertical: 4, paddingHorizontal: 8, alignSelf: "flex-start" },
  offerStatusText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  offerActions: { flexDirection: "row", gap: 8, padding: 12, paddingTop: 4 },
  offerBtn: { flex: 1, paddingVertical: 10, paddingHorizontal: 10, alignItems: "center", justifyContent: "center" },

  // Input bar
  inputBar: { flexDirection: "row", alignItems: "flex-end", paddingHorizontal: 12, paddingTop: 10, borderTopWidth: 1, gap: 8 },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  textInput: { flex: 1, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, maxHeight: 100, fontFamily: "Inter_400Regular" },
  sendBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },

  empty: { flex: 1, alignItems: "center", paddingTop: 60 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },

  // Offer modal
  modal: { flex: 1 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomWidth: 1 },
  modalTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  modalCancel: { fontSize: 15, fontFamily: "Inter_400Regular" },
  offerContent: { padding: 24, gap: 16 },
  offerListingTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  offerListingPrice: { fontSize: 14, fontFamily: "Inter_400Regular" },
  offerInput: { borderWidth: 1, paddingHorizontal: 16, paddingVertical: 14, fontSize: 20, fontFamily: "Inter_700Bold" },
  sendOfferBtn: { paddingVertical: 14, alignItems: "center" },
  sendOfferText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  cashNote: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12 },
  cashNoteText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular" },

  // Lightbox
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  lightboxContainer: { width: SCREEN_W, height: SCREEN_H, alignItems: "center", justifyContent: "center" },
  lightboxImage: { width: SCREEN_W, height: SCREEN_H * 0.8 },
  lightboxClose: {
    position: "absolute",
    top: 54,
    right: 20,
  },
});
