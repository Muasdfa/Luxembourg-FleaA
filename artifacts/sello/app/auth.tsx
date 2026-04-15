import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { apiSendOtp, apiVerifyOtp } from "@/lib/api";
import { LUXEMBOURG_CITIES_SORTED } from "@/constants/cities";

export default function AuthScreen() {
  const colors = useColors();
  const { login, register } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ mode?: string }>();

  const [mode, setMode] = useState<"login" | "register">(
    params.mode === "register" ? "register" : "login"
  );

  // Form fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+352 ");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("Luxembourg City");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showCityModal, setShowCityModal] = useState(false);
  const [citySearch, setCitySearch] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);

  // OTP step
  const [step, setStep] = useState<"form" | "otp">("form");
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [otpError, setOtpError] = useState("");
  const [devCode, setDevCode] = useState<string | undefined>(undefined);
  const [resendCooldown, setResendCooldown] = useState(0);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const otpRefs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    return () => { if (cooldownRef.current) clearInterval(cooldownRef.current); };
  }, []);

  const startCooldown = () => {
    setResendCooldown(60);
    if (cooldownRef.current) clearInterval(cooldownRef.current);
    cooldownRef.current = setInterval(() => {
      setResendCooldown((n) => {
        if (n <= 1) { clearInterval(cooldownRef.current!); return 0; }
        return n - 1;
      });
    }, 1000);
  };

  const pickAvatar = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setAvatar(asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri);
    }
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (mode === "register" && !name.trim()) e.name = "Name is required";
    if (!email.trim() || !email.includes("@")) e.email = "Valid email required";
    if (mode === "register" && phone.trim().replace(/\D/g, "").length < 8)
      e.phone = "Enter a valid phone number";
    if (!password || password.length < 6) e.password = "Password must be at least 6 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      if (mode === "login") {
        const ok = await login(email.trim(), password);
        if (!ok) {
          setErrors({ email: "Invalid email or password" });
        } else {
          router.replace("/(tabs)");
        }
      } else {
        // Send OTP before registering
        const { sent, devCode: dc } = await apiSendOtp(phone.trim());
        setDevCode(dc);
        setOtpDigits(["", "", "", "", "", ""]);
        setOtpError("");
        setStep("otp");
        startCooldown();
        setTimeout(() => otpRefs.current[0]?.focus(), 300);
      }
    } catch (err: any) {
      setErrors({ email: err?.message ?? "Something went wrong" });
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    try {
      const { devCode: dc } = await apiSendOtp(phone.trim());
      setDevCode(dc);
      setOtpDigits(["", "", "", "", "", ""]);
      setOtpError("");
      startCooldown();
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      setOtpError(err?.message ?? "Could not resend code");
    }
  };

  const handleOtpChange = (idx: number, val: string) => {
    const digit = val.replace(/\D/g, "").slice(-1);
    const next = [...otpDigits];
    next[idx] = digit;
    setOtpDigits(next);
    setOtpError("");
    if (digit && idx < 5) {
      otpRefs.current[idx + 1]?.focus();
    }
  };

  const handleOtpKeyPress = (idx: number, key: string) => {
    if (key === "Backspace" && !otpDigits[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
      const next = [...otpDigits];
      next[idx - 1] = "";
      setOtpDigits(next);
    }
  };

  const handleVerify = async () => {
    const code = otpDigits.join("");
    if (code.length < 6) { setOtpError("Enter all 6 digits"); return; }
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await apiVerifyOtp(phone.trim(), code);
      // Phone verified — now complete registration
      const ok = await register(name.trim(), email.trim(), password, phone.trim(), city, avatar ?? undefined);
      if (!ok) {
        setOtpError("This email is already registered");
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.replace("/(tabs)");
      }
    } catch (err: any) {
      setOtpError(err?.message ?? "Incorrect code. Please try again.");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const filteredCities = LUXEMBOURG_CITIES_SORTED.filter((c) =>
    c.toLowerCase().includes(citySearch.toLowerCase())
  );

  const field = (err?: string) => [
    styles.field,
    { borderColor: err ? colors.destructive : colors.border, backgroundColor: colors.muted, borderRadius: 10 },
  ];

  const topPad = Platform.OS === "web" ? 24 : insets.top;

  // ── OTP step ─────────────────────────────────────────────────────────────
  if (step === "otp") {
    return (
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: colors.background }]}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Pressable
          style={[styles.closeBtn, { top: topPad + 8 }]}
          onPress={() => { setStep("form"); setOtpError(""); }}
        >
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>

        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingTop: topPad + 72, paddingBottom: insets.bottom + 40 }]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.otpHeader}>
            <View style={[styles.otpIconWrap, { backgroundColor: colors.primary + "18" }]}>
              <Ionicons name="phone-portrait-outline" size={32} color={colors.primary} />
            </View>
            <Text style={[styles.otpTitle, { color: colors.text }]}>Verify your number</Text>
            <Text style={[styles.otpSubtitle, { color: colors.mutedForeground }]}>
              We sent a 6-digit code to{"\n"}
              <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>
                {phone.trim()}
              </Text>
            </Text>
          </View>

          {/* Dev mode banner */}
          {devCode && (
            <View style={[styles.devBanner, { backgroundColor: "#F59E0B18", borderColor: "#F59E0B60" }]}>
              <Ionicons name="construct-outline" size={15} color="#F59E0B" />
              <Text style={[styles.devText, { color: "#B45309" }]}>
                Test mode — SMS not sent. Your code: <Text style={{ fontFamily: "Inter_700Bold", fontSize: 16, letterSpacing: 2 }}>{devCode}</Text>
              </Text>
            </View>
          )}

          {/* 6-digit inputs */}
          <View style={styles.otpRow}>
            {otpDigits.map((d, i) => (
              <TextInput
                key={i}
                ref={(r) => { otpRefs.current[i] = r; }}
                style={[
                  styles.otpBox,
                  {
                    borderColor: d ? colors.primary : otpError ? colors.destructive : colors.border,
                    backgroundColor: colors.muted,
                    color: colors.foreground,
                  },
                ]}
                value={d}
                onChangeText={(v) => handleOtpChange(i, v)}
                onKeyPress={({ nativeEvent }) => handleOtpKeyPress(i, nativeEvent.key)}
                keyboardType="number-pad"
                maxLength={1}
                textAlign="center"
                selectTextOnFocus
              />
            ))}
          </View>

          {!!otpError && (
            <Text style={[styles.errText, { color: colors.destructive, textAlign: "center" }]}>{otpError}</Text>
          )}

          {/* Verify button */}
          <Pressable
            style={({ pressed }) => [
              styles.submitBtn,
              { backgroundColor: colors.primary, borderRadius: 12, opacity: pressed || loading ? 0.85 : 1 },
            ]}
            onPress={handleVerify}
            disabled={loading}
          >
            <Text style={[styles.submitText, { color: colors.primaryForeground }]}>
              {loading ? "Verifying…" : "Verify & Create Account"}
            </Text>
          </Pressable>

          {/* Resend */}
          <View style={styles.resendRow}>
            <Text style={[styles.resendLabel, { color: colors.mutedForeground }]}>
              Didn't receive the code?
            </Text>
            <Pressable onPress={handleResend} disabled={resendCooldown > 0}>
              <Text style={[styles.resendLink, { color: resendCooldown > 0 ? colors.mutedForeground : colors.primary }]}>
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}
              </Text>
            </Pressable>
          </View>

          <Text style={[styles.expireNote, { color: colors.mutedForeground }]}>
            Code expires in 10 minutes
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // ── Registration / login form ─────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Pressable
        style={[styles.closeBtn, { top: topPad + 8 }]}
        onPress={() => (router.canGoBack() ? router.back() : router.replace("/welcome"))}
      >
        <Ionicons name="close" size={22} color={colors.text} />
      </Pressable>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: topPad + 64, paddingBottom: insets.bottom + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Logo */}
        <View style={styles.logoArea}>
          <Image source={require("@/assets/images/logo.png")} style={styles.logoImg} resizeMode="contain" />
          <Text style={[styles.tagline, { color: colors.mutedForeground }]}>Luxembourg's Marketplace 🇱🇺</Text>
        </View>

        {/* Tab switcher */}
        <View style={[styles.tabRow, { backgroundColor: colors.muted, borderRadius: 12 }]}>
          {(["login", "register"] as const).map((m) => (
            <Pressable
              key={m}
              style={[
                styles.tab,
                { borderRadius: 9 },
                mode === m && { backgroundColor: colors.card },
              ]}
              onPress={() => { setMode(m); setErrors({}); }}
            >
              <Text style={[styles.tabText, { color: mode === m ? colors.text : colors.mutedForeground }]}>
                {m === "login" ? "Log In" : "Sign Up"}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Form */}
        <View style={styles.form}>
          {mode === "register" && (
            <View style={styles.avatarPickerWrap}>
              <Pressable style={[styles.avatarPicker, { backgroundColor: colors.muted, borderColor: colors.border }]} onPress={pickAvatar}>
                {avatar ? (
                  <Image source={{ uri: avatar }} style={styles.avatarPreview} />
                ) : (
                  <View style={[styles.avatarIconCircle, { backgroundColor: colors.primary + "20" }]}>
                    <Ionicons name="camera" size={24} color={colors.primary} />
                  </View>
                )}
                {avatar && (
                  <View style={[styles.avatarEditBadge, { backgroundColor: colors.primary }]}>
                    <Ionicons name="pencil" size={10} color="#fff" />
                  </View>
                )}
              </Pressable>
              <Text style={[styles.avatarHint, { color: colors.mutedForeground }]}>
                {avatar ? "Tap to change photo" : "Add profile photo (optional)"}
              </Text>
            </View>
          )}

          {mode === "register" && (
            <View>
              <View style={field(errors.name)}>
                <Ionicons name="person-outline" size={18} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="Full name"
                  placeholderTextColor={colors.mutedForeground}
                  value={name}
                  onChangeText={(v) => { setName(v); setErrors((e) => ({ ...e, name: "" })); }}
                  autoCapitalize="words"
                />
              </View>
              {!!errors.name && <Text style={[styles.errText, { color: colors.destructive }]}>{errors.name}</Text>}
            </View>
          )}

          <View>
            <View style={field(errors.email)}>
              <Ionicons name="mail-outline" size={18} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="Email address"
                placeholderTextColor={colors.mutedForeground}
                value={email}
                onChangeText={(v) => { setEmail(v); setErrors((e) => ({ ...e, email: "" })); }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            {!!errors.email && <Text style={[styles.errText, { color: colors.destructive }]}>{errors.email}</Text>}
          </View>

          {mode === "register" && (
            <View>
              <View style={field(errors.phone)}>
                <Ionicons name="call-outline" size={18} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="+352 …"
                  placeholderTextColor={colors.mutedForeground}
                  value={phone}
                  onChangeText={(v) => { setPhone(v); setErrors((e) => ({ ...e, phone: "" })); }}
                  keyboardType="phone-pad"
                />
              </View>
              {!!errors.phone && <Text style={[styles.errText, { color: colors.destructive }]}>{errors.phone}</Text>}
            </View>
          )}

          {mode === "register" && (
            <Pressable
              style={[styles.cityPicker, { backgroundColor: colors.muted, borderColor: colors.border }]}
              onPress={() => setShowCityModal(true)}
            >
              <Ionicons name="location-outline" size={18} color={colors.mutedForeground} />
              <Text style={[styles.cityText, { color: colors.text }]}>{city}</Text>
              <Ionicons name="chevron-down" size={15} color={colors.mutedForeground} />
            </Pressable>
          )}

          <View>
            <View style={field(errors.password)}>
              <Ionicons name="lock-closed-outline" size={18} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder={mode === "register" ? "Password (min. 6 chars)" : "Password"}
                placeholderTextColor={colors.mutedForeground}
                value={password}
                onChangeText={(v) => { setPassword(v); setErrors((e) => ({ ...e, password: "" })); }}
                secureTextEntry={!showPass}
              />
              <Pressable onPress={() => setShowPass(!showPass)} hitSlop={8}>
                <Ionicons name={showPass ? "eye-off-outline" : "eye-outline"} size={18} color={colors.mutedForeground} />
              </Pressable>
            </View>
            {!!errors.password && <Text style={[styles.errText, { color: colors.destructive }]}>{errors.password}</Text>}
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.submitBtn,
              { backgroundColor: colors.primary, borderRadius: 12, opacity: pressed || loading ? 0.85 : 1 },
            ]}
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text style={[styles.submitText, { color: colors.primaryForeground }]}>
              {loading
                ? "Please wait…"
                : mode === "login"
                ? "Log In"
                : "Continue →"}
            </Text>
          </Pressable>

          {mode === "register" && (
            <View style={[styles.phoneNote, { backgroundColor: colors.primary + "10", borderColor: colors.primary + "30" }]}>
              <Ionicons name="shield-checkmark-outline" size={14} color={colors.primary} />
              <Text style={[styles.phoneNoteText, { color: colors.primary }]}>
                We'll send a verification code to your phone number
              </Text>
            </View>
          )}

          {mode === "login" && (
            <Pressable style={styles.forgotRow}>
              <Text style={[styles.forgotText, { color: colors.primary }]}>Forgot password?</Text>
            </Pressable>
          )}

          <View style={styles.switchRow}>
            <Text style={[styles.switchText, { color: colors.mutedForeground }]}>
              {mode === "login" ? "New to SELLO?" : "Already have an account?"}
            </Text>
            <Pressable onPress={() => { setMode(mode === "login" ? "register" : "login"); setErrors({}); }}>
              <Text style={[styles.switchLink, { color: colors.primary }]}>
                {mode === "login" ? "Sign Up" : "Log In"}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* City picker modal */}
      <Modal visible={showCityModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Where do you live?</Text>
            <Pressable onPress={() => { setShowCityModal(false); setCitySearch(""); }}>
              <Ionicons name="close" size={24} color={colors.text} />
            </Pressable>
          </View>
          <View style={[styles.citySearchBox, { backgroundColor: colors.muted, margin: 16, borderRadius: 10 }]}>
            <Ionicons name="search-outline" size={16} color={colors.mutedForeground} />
            <TextInput
              style={[styles.citySearchInput, { color: colors.text }]}
              placeholder="Search cities…"
              placeholderTextColor={colors.mutedForeground}
              value={citySearch}
              onChangeText={setCitySearch}
              autoFocus
            />
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 50 }}>
            {filteredCities.map((c) => (
              <TouchableOpacity
                key={c}
                style={[styles.cityItem, { borderBottomColor: colors.border }]}
                onPress={() => { setCity(c); setShowCityModal(false); setCitySearch(""); }}
              >
                <Ionicons
                  name={city === c ? "radio-button-on" : "radio-button-off"}
                  size={20}
                  color={city === c ? colors.primary : colors.mutedForeground}
                />
                <Text style={[styles.cityName, { color: colors.text }]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  closeBtn: { position: "absolute", left: 16, zIndex: 10, width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  scroll: { paddingHorizontal: 24, gap: 20 },
  logoArea: { alignItems: "center", gap: 8, marginBottom: 4 },
  logoImg: { width: 160, height: 64 },
  tagline: { fontSize: 13, fontFamily: "Inter_400Regular" },
  tabRow: { flexDirection: "row", padding: 4 },
  tab: { flex: 1, paddingVertical: 10, alignItems: "center" },
  tabText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  form: { gap: 10 },
  field: { flexDirection: "row", alignItems: "center", borderWidth: 1, paddingHorizontal: 14, paddingVertical: 13, gap: 10 },
  input: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  errText: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 4, marginLeft: 4 },
  cityPicker: {
    flexDirection: "row", alignItems: "center", gap: 10,
    borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 13,
  },
  cityText: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  submitBtn: { paddingVertical: 16, alignItems: "center", marginTop: 4 },
  submitText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  phoneNote: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 8, padding: 10 },
  phoneNoteText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1 },
  forgotRow: { alignItems: "flex-end" },
  forgotText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingTop: 4 },
  switchText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  switchLink: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  avatarPickerWrap: { alignItems: "center", gap: 8, paddingVertical: 4 },
  avatarPicker: { width: 88, height: 88, borderRadius: 44, borderWidth: 2, borderStyle: "dashed", alignItems: "center", justifyContent: "center", overflow: "visible" },
  avatarPreview: { width: 88, height: 88, borderRadius: 44 },
  avatarIconCircle: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  avatarEditBadge: { position: "absolute", bottom: 2, right: 2, width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  avatarHint: { fontSize: 12, fontFamily: "Inter_400Regular" },
  modal: { flex: 1 },
  modalHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  citySearchBox: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 13, paddingVertical: 10 },
  citySearchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  cityItem: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth },
  cityName: { fontSize: 15, fontFamily: "Inter_400Regular" },
  // OTP styles
  otpHeader: { alignItems: "center", gap: 12, marginBottom: 8 },
  otpIconWrap: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  otpTitle: { fontSize: 24, fontFamily: "Inter_700Bold" },
  otpSubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  devBanner: { flexDirection: "row", alignItems: "flex-start", gap: 8, borderWidth: 1, borderRadius: 10, padding: 12 },
  devText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 20 },
  otpRow: { flexDirection: "row", gap: 10, justifyContent: "center", marginVertical: 8 },
  otpBox: {
    width: 46, height: 56, borderWidth: 2, borderRadius: 12,
    fontSize: 24, fontFamily: "Inter_700Bold", textAlign: "center",
  },
  resendRow: { flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center" },
  resendLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  resendLink: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  expireNote: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center" },
});
