import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth, User, VerificationStatus } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import {
  apiGetVerifications,
  apiUpdateVerification,
  apiDeleteVerification,
  apiGetScamFlags,
  apiDismissScamFlag,
  apiBanUser,
  apiUnbanUser,
} from "@/lib/api";

type ScamFlag = {
  id: string;
  title: string;
  description: string;
  price: number;
  images: string[];
  scamReason: string | null;
  createdAt: string;
  seller: {
    id: string;
    name: string;
    email: string;
    phone: string;
    city: string;
    banned: boolean;
  } | null;
};

type Tab = "verifications" | "scam";

export default function AdminScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const [activeTab, setActiveTab] = useState<Tab>("verifications");
  const [pendingUsers, setPendingUsers] = useState<User[]>([]);
  const [scamFlags, setScamFlags] = useState<ScamFlag[]>([]);
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.isAdmin) return;
    loadPendingUsers();
    loadScamFlags();
  }, [user]);

  const loadPendingUsers = async () => {
    try {
      const { users } = await apiGetVerifications();
      const sorted = [...users].sort((a, b) => a.verificationStatus === "pending" ? -1 : 1);
      setPendingUsers(sorted as User[]);
    } catch (err) {
      console.error("Failed to load verifications", err);
    }
  };

  const loadScamFlags = async () => {
    try {
      const { flags } = await apiGetScamFlags();
      setScamFlags(flags);
    } catch (err) {
      console.error("Failed to load scam flags", err);
    }
  };

  const handleVerificationDecision = async (targetUser: User, decision: VerificationStatus) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await apiUpdateVerification(targetUser.id, decision as "approved" | "rejected");
      await loadPendingUsers();
      Alert.alert("Done", `${targetUser.name} is now ${decision}`);
    } catch {
      Alert.alert("Error", "Could not update verification status");
    }
  };

  const handleDeleteVerification = (targetUser: User) => {
    Alert.alert(
      "Delete Verification",
      `Remove ${targetUser.name}'s verification request?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            try {
              await apiDeleteVerification(targetUser.id);
              await loadPendingUsers();
            } catch {
              Alert.alert("Error", "Could not delete verification");
            }
          },
        },
      ]
    );
  };

  const handleDismissFlag = async (flag: ScamFlag) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await apiDismissScamFlag(flag.id);
      setScamFlags((prev) => prev.filter((f) => f.id !== flag.id));
    } catch {
      Alert.alert("Error", "Could not dismiss flag");
    }
  };

  const handleBanUser = (flag: ScamFlag) => {
    if (!flag.seller) return;
    const isBanned = flag.seller.banned;
    Alert.alert(
      isBanned ? "Unban User" : "Ban User",
      isBanned
        ? `Restore access for ${flag.seller.name}?`
        : `Ban ${flag.seller.name}? All their listings will be deactivated.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: isBanned ? "Unban" : "Ban",
          style: isBanned ? "default" : "destructive",
          onPress: async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            try {
              if (isBanned) {
                await apiUnbanUser(flag.seller!.id);
              } else {
                await apiBanUser(flag.seller!.id);
              }
              await loadScamFlags();
              Alert.alert("Done", isBanned ? "User unbanned." : "User banned and listings deactivated.");
            } catch {
              Alert.alert("Error", "Could not update ban status");
            }
          },
        },
      ]
    );
  };

  if (!user?.isAdmin) {
    return (
      <View style={[styles.noAccess, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.foreground }}>Admin access required</Text>
      </View>
    );
  }

  const statusColor = (s: VerificationStatus) => ({
    pending: colors.warning,
    approved: colors.success,
    rejected: colors.destructive,
    none: colors.mutedForeground,
  }[s]);

  const pendingCount = pendingUsers.filter((u) => u.verificationStatus === "pending").length;
  const scamCount = scamFlags.length;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Full-screen image preview modal */}
      <Modal visible={!!previewUri} transparent animationType="fade" onRequestClose={() => setPreviewUri(null)}>
        <Pressable style={styles.modalOverlay} onPress={() => setPreviewUri(null)}>
          <Image source={{ uri: previewUri ?? "" }} style={styles.modalImage} resizeMode="contain" />
          <Pressable style={[styles.modalClose, { backgroundColor: "rgba(0,0,0,0.6)" }]} onPress={() => setPreviewUri(null)}>
            <Ionicons name="close" size={22} color="#fff" />
          </Pressable>
        </Pressable>
      </Modal>

      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: topInset + 8 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.title, { color: colors.foreground }]}>Admin Panel</Text>
        <Pressable onPress={() => { loadPendingUsers(); loadScamFlags(); }}>
          <Ionicons name="refresh-outline" size={22} color={colors.primary} />
        </Pressable>
      </View>

      {/* Tab bar */}
      <View style={[styles.tabBar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Pressable
          style={[styles.tab, activeTab === "verifications" && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
          onPress={() => setActiveTab("verifications")}
        >
          <Text style={[styles.tabText, { color: activeTab === "verifications" ? colors.primary : colors.mutedForeground }]}>
            Verifications
          </Text>
          {pendingCount > 0 && (
            <View style={[styles.badge, { backgroundColor: colors.warning }]}>
              <Text style={styles.badgeText}>{pendingCount}</Text>
            </View>
          )}
        </Pressable>
        <Pressable
          style={[styles.tab, activeTab === "scam" && { borderBottomColor: "#EF4444", borderBottomWidth: 2 }]}
          onPress={() => setActiveTab("scam")}
        >
          <Text style={[styles.tabText, { color: activeTab === "scam" ? "#EF4444" : colors.mutedForeground }]}>
            Possible Scammers
          </Text>
          {scamCount > 0 && (
            <View style={[styles.badge, { backgroundColor: "#EF4444" }]}>
              <Text style={styles.badgeText}>{scamCount}</Text>
            </View>
          )}
        </Pressable>
      </View>

      {/* ── VERIFICATIONS TAB ── */}
      {activeTab === "verifications" && (
        <>
          <View style={[styles.statRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.stat}>
              <Text style={[styles.statNum, { color: colors.primary }]}>
                {pendingUsers.filter((u) => u.verificationStatus === "pending").length}
              </Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Pending</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.stat}>
              <Text style={[styles.statNum, { color: colors.success }]}>
                {pendingUsers.filter((u) => u.verificationStatus === "approved").length}
              </Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Approved</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.stat}>
              <Text style={[styles.statNum, { color: colors.destructive }]}>
                {pendingUsers.filter((u) => u.verificationStatus === "rejected").length}
              </Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Rejected</Text>
            </View>
          </View>

          <FlatList
            data={pendingUsers}
            keyExtractor={(i) => i.id}
            contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 60 }}
            renderItem={({ item }) => (
              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
                <View style={styles.cardTop}>
                  <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                    <Text style={[styles.avatarText, { color: colors.primaryForeground }]}>
                      {item.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.info}>
                    <Text style={[styles.name, { color: colors.foreground }]}>{item.name}</Text>
                    <Text style={[styles.email, { color: colors.mutedForeground }]}>{item.email}</Text>
                    <Text style={[styles.phone, { color: colors.mutedForeground }]}>{item.phone}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: statusColor(item.verificationStatus) + "20", borderRadius: 8 }]}>
                    <Text style={[styles.statusText, { color: statusColor(item.verificationStatus) }]}>
                      {item.verificationStatus}
                    </Text>
                  </View>
                </View>

                <View style={[styles.photosRow, { borderTopColor: colors.border, backgroundColor: colors.muted + "40" }]}>
                  {item.verificationIdImage ? (
                    <View style={styles.photoWrap}>
                      <Text style={[styles.photoLabel, { color: colors.mutedForeground }]}>ID Document</Text>
                      <Pressable onPress={() => setPreviewUri(item.verificationIdImage!)}>
                        <Image source={{ uri: item.verificationIdImage }} style={[styles.photoImg, { borderColor: colors.primary }]} resizeMode="cover" />
                        <View style={styles.zoomHint}><Ionicons name="expand-outline" size={13} color="#fff" /></View>
                      </Pressable>
                    </View>
                  ) : (
                    <View style={styles.photoWrap}>
                      <Text style={[styles.photoLabel, { color: colors.mutedForeground }]}>ID Document</Text>
                      <View style={[styles.photoMissing, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                        <Ionicons name="image-outline" size={24} color={colors.mutedForeground} />
                        <Text style={[styles.photoMissingText, { color: colors.mutedForeground }]}>Not provided</Text>
                      </View>
                    </View>
                  )}
                  {item.verificationSelfieImage ? (
                    <View style={styles.photoWrap}>
                      <Text style={[styles.photoLabel, { color: colors.mutedForeground }]}>Selfie</Text>
                      <Pressable onPress={() => setPreviewUri(item.verificationSelfieImage!)}>
                        <Image source={{ uri: item.verificationSelfieImage }} style={[styles.photoImg, { borderColor: colors.primary }]} resizeMode="cover" />
                        <View style={styles.zoomHint}><Ionicons name="expand-outline" size={13} color="#fff" /></View>
                      </Pressable>
                    </View>
                  ) : (
                    <View style={styles.photoWrap}>
                      <Text style={[styles.photoLabel, { color: colors.mutedForeground }]}>Selfie</Text>
                      <View style={[styles.photoMissing, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                        <Ionicons name="person-outline" size={24} color={colors.mutedForeground} />
                        <Text style={[styles.photoMissingText, { color: colors.mutedForeground }]}>Not provided</Text>
                      </View>
                    </View>
                  )}
                </View>

                {item.verificationStatus === "pending" && (
                  <View style={[styles.actions, { borderTopColor: colors.border }]}>
                    <Pressable style={[styles.actionBtn, { backgroundColor: colors.success, borderRadius: 8 }]} onPress={() => handleVerificationDecision(item, "approved")}>
                      <Ionicons name="checkmark" size={16} color={colors.successForeground} />
                      <Text style={[styles.actionText, { color: colors.successForeground }]}>Approve</Text>
                    </Pressable>
                    <Pressable style={[styles.actionBtn, { backgroundColor: colors.destructive, borderRadius: 8 }]} onPress={() => handleVerificationDecision(item, "rejected")}>
                      <Ionicons name="close" size={16} color={colors.destructiveForeground} />
                      <Text style={[styles.actionText, { color: colors.destructiveForeground }]}>Reject</Text>
                    </Pressable>
                  </View>
                )}
                {item.verificationStatus !== "pending" && (
                  <View style={[styles.actions, { borderTopColor: colors.border }]}>
                    {item.verificationStatus === "approved" && (
                      <Pressable style={[styles.actionBtn, { backgroundColor: colors.destructive, borderRadius: 8 }]} onPress={() => handleVerificationDecision(item, "rejected")}>
                        <Text style={[styles.actionText, { color: colors.destructiveForeground }]}>Revoke</Text>
                      </Pressable>
                    )}
                    {item.verificationStatus === "rejected" && (
                      <Pressable style={[styles.actionBtn, { backgroundColor: colors.success, borderRadius: 8 }]} onPress={() => handleVerificationDecision(item, "approved")}>
                        <Text style={[styles.actionText, { color: colors.successForeground }]}>Approve</Text>
                      </Pressable>
                    )}
                  </View>
                )}
                <View style={[styles.deleteRow, { borderTopColor: colors.border }]}>
                  <Pressable style={[styles.deleteBtn, { borderColor: colors.destructive + "60" }]} onPress={() => handleDeleteVerification(item)}>
                    <Ionicons name="trash-outline" size={14} color={colors.destructive} />
                    <Text style={[styles.deleteText, { color: colors.destructive }]}>Delete Request</Text>
                  </Pressable>
                </View>
              </View>
            )}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Ionicons name="people-outline" size={48} color={colors.mutedForeground} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No verification requests yet</Text>
              </View>
            }
          />
        </>
      )}

      {/* ── SCAM FLAGS TAB ── */}
      {activeTab === "scam" && (
        <FlatList
          data={scamFlags}
          keyExtractor={(f) => f.id}
          contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 60 }}
          renderItem={({ item: flag }) => (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: "#EF4444", borderRadius: colors.radius }]}>
              {/* Warning banner */}
              <View style={[styles.scamBanner, { backgroundColor: "#EF444420" }]}>
                <Ionicons name="warning" size={16} color="#EF4444" />
                <Text style={styles.scamBannerText}>{flag.scamReason ?? "Suspicious content detected"}</Text>
              </View>

              {/* Listing preview */}
              <View style={styles.cardTop}>
                {flag.images[0] ? (
                  <Pressable onPress={() => setPreviewUri(flag.images[0])}>
                    <Image source={{ uri: flag.images[0] }} style={styles.scamThumb} resizeMode="cover" />
                  </Pressable>
                ) : (
                  <View style={[styles.scamThumb, { backgroundColor: colors.muted, alignItems: "center", justifyContent: "center" }]}>
                    <Ionicons name="image-outline" size={24} color={colors.mutedForeground} />
                  </View>
                )}
                <View style={styles.info}>
                  <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={2}>{flag.title}</Text>
                  <Text style={[styles.email, { color: colors.mutedForeground }]} numberOfLines={3}>{flag.description}</Text>
                  <Text style={[styles.phone, { color: colors.primary, fontFamily: "Inter_600SemiBold" }]}>{flag.price} €</Text>
                </View>
              </View>

              {/* Seller info */}
              {flag.seller && (
                <View style={[styles.sellerRow, { borderTopColor: colors.border, backgroundColor: colors.muted + "30" }]}>
                  <View style={[styles.avatar, { backgroundColor: flag.seller.banned ? "#EF4444" : colors.primary, width: 36, height: 36, borderRadius: 18 }]}>
                    <Text style={[styles.avatarText, { color: "#fff", fontSize: 14 }]}>{flag.seller.name.charAt(0).toUpperCase()}</Text>
                  </View>
                  <View style={styles.info}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <Text style={[styles.name, { color: colors.foreground, fontSize: 14 }]}>{flag.seller.name}</Text>
                      {flag.seller.banned && (
                        <View style={[styles.statusBadge, { backgroundColor: "#EF444420", borderRadius: 6 }]}>
                          <Text style={[styles.statusText, { color: "#EF4444" }]}>BANNED</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.email, { color: colors.mutedForeground }]}>{flag.seller.email}</Text>
                    <Text style={[styles.phone, { color: colors.mutedForeground }]}>{flag.seller.city}</Text>
                  </View>
                </View>
              )}

              {/* Actions */}
              <View style={[styles.actions, { borderTopColor: colors.border }]}>
                <Pressable
                  style={[styles.actionBtn, { backgroundColor: colors.muted, borderRadius: 8 }]}
                  onPress={() => handleDismissFlag(flag)}
                >
                  <Ionicons name="checkmark-circle-outline" size={16} color={colors.foreground} />
                  <Text style={[styles.actionText, { color: colors.foreground }]}>Dismiss</Text>
                </Pressable>
                {flag.seller && (
                  <Pressable
                    style={[styles.actionBtn, { backgroundColor: flag.seller.banned ? colors.success : "#EF4444", borderRadius: 8 }]}
                    onPress={() => handleBanUser(flag)}
                  >
                    <Ionicons name={flag.seller.banned ? "person-add-outline" : "ban-outline"} size={16} color="#fff" />
                    <Text style={[styles.actionText, { color: "#fff" }]}>{flag.seller.banned ? "Unban" : "Ban User"}</Text>
                  </Pressable>
                )}
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="shield-checkmark-outline" size={48} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No suspicious listings</Text>
              <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
                Listings with scam keywords will appear here automatically
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  noAccess: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, gap: 12 },
  title: { flex: 1, fontSize: 17, fontFamily: "Inter_700Bold", textAlign: "center" },
  tabBar: { flexDirection: "row", borderBottomWidth: 1 },
  tab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 12, gap: 6 },
  tabText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  badge: { minWidth: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  badgeText: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#fff" },
  statRow: { flexDirection: "row", padding: 20, borderBottomWidth: 1, borderTopWidth: 1 },
  stat: { flex: 1, alignItems: "center", gap: 4 },
  statNum: { fontSize: 28, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  statDivider: { width: 1 },
  card: { borderWidth: 1, overflow: "hidden" },
  cardTop: { flexDirection: "row", alignItems: "flex-start", padding: 14, gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 18, fontFamily: "Inter_700Bold" },
  info: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  email: { fontSize: 12, fontFamily: "Inter_400Regular" },
  phone: { fontSize: 12, fontFamily: "Inter_400Regular" },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4 },
  statusText: { fontSize: 11, fontFamily: "Inter_600SemiBold", textTransform: "uppercase" },
  photosRow: { flexDirection: "row", gap: 12, padding: 14, borderTopWidth: 1 },
  photoWrap: { flex: 1, gap: 6 },
  photoLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", textTransform: "uppercase", letterSpacing: 0.5 },
  photoImg: { width: "100%", aspectRatio: 4 / 3, borderRadius: 10, borderWidth: 1.5 },
  photoMissing: { width: "100%", aspectRatio: 4 / 3, borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "center", gap: 4 },
  photoMissingText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  zoomHint: { position: "absolute", bottom: 6, right: 6, width: 24, height: 24, borderRadius: 6, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.92)", alignItems: "center", justifyContent: "center" },
  modalImage: { width: "100%", height: "80%" },
  modalClose: { position: "absolute", top: 52, right: 16, width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  actions: { flexDirection: "row", gap: 8, padding: 12, borderTopWidth: 1 },
  actionBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 10, gap: 6 },
  actionText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  deleteRow: { paddingHorizontal: 12, paddingBottom: 12, borderTopWidth: 1 },
  deleteBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 8, borderRadius: 8, borderWidth: 1 },
  deleteText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  empty: { alignItems: "center", paddingTop: 60, gap: 8 },
  emptyText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  emptySub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", paddingHorizontal: 32 },
  scamBanner: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 8 },
  scamBannerText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#EF4444", flex: 1 },
  scamThumb: { width: 80, height: 80, borderRadius: 8 },
  sellerRow: { flexDirection: "row", alignItems: "center", padding: 12, borderTopWidth: 1, gap: 10 },
});
