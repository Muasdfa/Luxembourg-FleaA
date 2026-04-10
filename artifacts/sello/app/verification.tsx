import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";

export default function VerificationScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { user, updateVerificationStatus, refreshProfile } = useAuth();

  // Refresh profile from server every time this screen is opened
  // so the user sees admin's decision (approved/rejected) immediately
  useFocusEffect(
    useCallback(() => {
      refreshProfile();
    }, [])
  );
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;

  const [idImage, setIdImage] = useState<string | null>(null);
  const [selfieImage, setSelfieImage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const toDataUri = (asset: ImagePicker.ImagePickerAsset) =>
    asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;

  const pickID = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== "granted") {
      Alert.alert("Permission required", "Please allow access to your photo library.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"] as any,
      quality: 0.6,
      base64: true,
    });
    if (!result.canceled) setIdImage(toDataUri(result.assets[0]));
  };

  const takeSelfie = async () => {
    if (Platform.OS === "web") {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (perm.status !== "granted") {
        Alert.alert("Permission required", "Please allow access to your photo library.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"] as any,
        quality: 0.6,
        base64: true,
      });
      if (!result.canceled) setSelfieImage(toDataUri(result.assets[0]));
    } else {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (perm.status !== "granted") {
        Alert.alert("Permission required", "Please allow camera access to take a selfie.");
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"] as any,
        quality: 0.6,
        base64: true,
        cameraType: ImagePicker.CameraType.front,
      });
      if (!result.canceled) setSelfieImage(toDataUri(result.assets[0]));
    }
  };

  const handleSubmit = async () => {
    if (!idImage || !selfieImage) {
      Alert.alert("Please provide both your ID and a selfie.");
      return;
    }
    setSubmitting(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await updateVerificationStatus("pending", idImage ?? undefined, selfieImage ?? undefined);
    setSubmitting(false);
    Alert.alert("", t.verificationSubmitted, [
      { text: "OK", onPress: () => router.back() },
    ]);
  };

  const status = user?.verificationStatus;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: topInset + 8 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.title, { color: colors.foreground }]}>{t.verificationTitle}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Status Banner */}
        {status === "approved" && (
          <View style={[styles.statusBanner, { backgroundColor: colors.success + "15", borderColor: colors.success, borderRadius: colors.radius }]}>
            <Ionicons name="checkmark-circle" size={24} color={colors.success} />
            <View style={styles.statusInfo}>
              <Text style={[styles.statusTitle, { color: colors.success }]}>You are verified!</Text>
              <Text style={[styles.statusSub, { color: colors.success }]}>{t.verificationApproved}</Text>
            </View>
          </View>
        )}

        {status === "pending" && (
          <View style={[styles.statusBanner, { backgroundColor: colors.warning + "15", borderColor: colors.warning, borderRadius: colors.radius }]}>
            <Ionicons name="hourglass-outline" size={24} color={colors.warning} />
            <View style={styles.statusInfo}>
              <Text style={[styles.statusTitle, { color: colors.warning }]}>{t.pendingVerification}</Text>
              <Text style={[styles.statusSub, { color: colors.warning }]}>{t.verificationPending}</Text>
            </View>
          </View>
        )}

        {status === "rejected" && (
          <View style={[styles.statusBanner, { backgroundColor: colors.destructive + "15", borderColor: colors.destructive, borderRadius: colors.radius }]}>
            <Ionicons name="close-circle" size={24} color={colors.destructive} />
            <View style={styles.statusInfo}>
              <Text style={[styles.statusTitle, { color: colors.destructive }]}>Rejected</Text>
              <Text style={[styles.statusSub, { color: colors.destructive }]}>{t.verificationRejected}</Text>
            </View>
          </View>
        )}

        {/* Description */}
        <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
          <View style={[styles.verifiedExample, { backgroundColor: colors.verified }]}>
            <Ionicons name="checkmark-circle" size={16} color={colors.verifiedForeground} />
            <Text style={[styles.verifiedExText, { color: colors.verifiedForeground }]}>Verified Seller</Text>
          </View>
          <Text style={[styles.infoText, { color: colors.foreground }]}>{t.verificationDesc}</Text>

          <View style={[styles.stepRow, { borderTopColor: colors.border }]}>
            <View style={[styles.step, { backgroundColor: colors.primary }]}>
              <Text style={{ color: colors.primaryForeground, fontFamily: "Inter_700Bold" }}>1</Text>
            </View>
            <Text style={[styles.stepText, { color: colors.foreground }]}>{t.uploadID}</Text>
          </View>
          <View style={styles.stepRow}>
            <View style={[styles.step, { backgroundColor: colors.primary }]}>
              <Text style={{ color: colors.primaryForeground, fontFamily: "Inter_700Bold" }}>2</Text>
            </View>
            <Text style={[styles.stepText, { color: colors.foreground }]}>{t.takeSelfie}</Text>
          </View>
          <View style={styles.stepRow}>
            <View style={[styles.step, { backgroundColor: colors.primary }]}>
              <Text style={{ color: colors.primaryForeground, fontFamily: "Inter_700Bold" }}>3</Text>
            </View>
            <Text style={[styles.stepText, { color: colors.foreground }]}>Admin reviews and approves your account</Text>
          </View>
        </View>

        {/* Only show upload if not approved or pending */}
        {status !== "approved" && status !== "pending" && (
          <>
            {/* ID Upload */}
            <Pressable
              style={[styles.uploadCard, { backgroundColor: colors.card, borderColor: idImage ? colors.primary : colors.border, borderRadius: colors.radius }]}
              onPress={pickID}
            >
              {idImage ? (
                <Image source={{ uri: idImage }} style={styles.previewImg} resizeMode="cover" />
              ) : (
                <View style={styles.uploadPlaceholder}>
                  <Ionicons name="card-outline" size={40} color={colors.mutedForeground} />
                  <Text style={[styles.uploadTitle, { color: colors.foreground }]}>{t.uploadID}</Text>
                  <Text style={[styles.uploadSub, { color: colors.mutedForeground }]}>Passport, ID card, or Driving license</Text>
                </View>
              )}
              {idImage && (
                <View style={[styles.checkOverlay]}>
                  <Ionicons name="checkmark-circle" size={28} color={colors.success} />
                </View>
              )}
            </Pressable>

            {/* Selfie */}
            <Pressable
              style={[styles.uploadCard, { backgroundColor: colors.card, borderColor: selfieImage ? colors.primary : colors.border, borderRadius: colors.radius }]}
              onPress={takeSelfie}
            >
              {selfieImage ? (
                <Image source={{ uri: selfieImage }} style={styles.previewImg} resizeMode="cover" />
              ) : (
                <View style={styles.uploadPlaceholder}>
                  <Ionicons name="camera-outline" size={40} color={colors.mutedForeground} />
                  <Text style={[styles.uploadTitle, { color: colors.foreground }]}>{t.takeSelfie}</Text>
                  <Text style={[styles.uploadSub, { color: colors.mutedForeground }]}>Take a photo of yourself holding your ID</Text>
                </View>
              )}
              {selfieImage && (
                <View style={styles.checkOverlay}>
                  <Ionicons name="checkmark-circle" size={28} color={colors.success} />
                </View>
              )}
            </Pressable>

            {/* Submit */}
            <Pressable
              style={({ pressed }) => [
                styles.submitBtn,
                {
                  backgroundColor: idImage && selfieImage ? colors.primary : colors.muted,
                  borderRadius: colors.radius,
                  opacity: pressed || submitting ? 0.8 : 1,
                },
              ]}
              onPress={handleSubmit}
              disabled={submitting || !idImage || !selfieImage}
            >
              <Text style={[styles.submitText, { color: idImage && selfieImage ? colors.primaryForeground : colors.mutedForeground }]}>
                {submitting ? t.loading : t.submit}
              </Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, gap: 12 },
  title: { flex: 1, fontSize: 17, fontFamily: "Inter_700Bold", textAlign: "center" },
  content: { padding: 16, gap: 16, paddingBottom: 60 },
  statusBanner: { flexDirection: "row", alignItems: "center", padding: 16, borderWidth: 1, gap: 12 },
  statusInfo: { flex: 1 },
  statusTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  statusSub: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  infoCard: { padding: 16, borderWidth: 1, gap: 12 },
  verifiedExample: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, alignSelf: "flex-start" },
  verifiedExText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  infoText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 8 },
  step: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  stepText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  uploadCard: { borderWidth: 2, borderStyle: "dashed", overflow: "hidden", height: 160 },
  uploadPlaceholder: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, padding: 16 },
  uploadTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  uploadSub: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center" },
  previewImg: { width: "100%", height: "100%" },
  checkOverlay: { position: "absolute", bottom: 8, right: 8 },
  submitBtn: { paddingVertical: 16, alignItems: "center" },
  submitText: { fontSize: 16, fontFamily: "Inter_700Bold" },
});
