import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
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

const { width: W, height: H } = Dimensions.get("window");
const GREEN = "#5BC984";
const DARK  = "#0B2D1C";

const HERO_IMAGES = [
  { src: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80", price: "€450", label: "Designer sofa", style: "heroLarge" as const },
  { src: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=700&q=80", price: "€299", label: "iPhone", style: "heroSmallTop" as const },
  { src: "https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?auto=format&fit=crop&w=700&q=80", price: "€85", label: "City bike", style: "heroSmallBottom" as const },
];

export default function AuthScreen() {
  const colors = useColors();
  const { login, register } = useAuth();
  const router  = useRouter();
  const insets  = useSafeAreaInsets();
  const params  = useLocalSearchParams<{ mode?: string }>();

  const [step, setStep] = useState<"landing" | "form" | "otp">("landing");
  const [mode, setMode] = useState<"login" | "register">("login");

  // Form state
  const [name, setName]           = useState("");
  const [email, setEmail]         = useState("");
  const [phone, setPhone]         = useState("+352 ");
  const [password, setPassword]   = useState("");
  const [city, setCity]           = useState("Luxembourg City");
  const [loading, setLoading]     = useState(false);
  const [showPass, setShowPass]   = useState(false);
  const [errors, setErrors]       = useState<Record<string, string>>({});
  const [avatar, setAvatar]       = useState<string | null>(null);
  const [showCityModal, setShowCityModal] = useState(false);
  const [citySearch, setCitySearch]       = useState("");

  // OTP state
  const [otpDigits, setOtpDigits]       = useState(["", "", "", "", "", ""]);
  const [otpError, setOtpError]         = useState("");
  const [devCode, setDevCode]           = useState<string | undefined>();
  const [resendCooldown, setResendCooldown] = useState(0);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const otpRefs     = useRef<(TextInput | null)[]>([]);

  useEffect(() => () => { if (cooldownRef.current) clearInterval(cooldownRef.current); }, []);

  const openForm = (m: "login" | "register") => { setMode(m); setErrors({}); setStep("form"); };

  const startCooldown = () => {
    setResendCooldown(60);
    if (cooldownRef.current) clearInterval(cooldownRef.current);
    cooldownRef.current = setInterval(() => {
      setResendCooldown((n) => { if (n <= 1) { clearInterval(cooldownRef.current!); return 0; } return n - 1; });
    }, 1000);
  };

  const pickAvatar = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.6, base64: true });
    if (!res.canceled && res.assets[0]) {
      const a = res.assets[0];
      setAvatar(a.base64 ? `data:image/jpeg;base64,${a.base64}` : a.uri);
    }
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (mode === "register" && !name.trim()) e.name = "Name is required";
    if (!email.trim() || !email.includes("@")) e.email = "Valid email required";
    if (mode === "register" && phone.trim().replace(/\D/g, "").length < 8) e.phone = "Valid phone required";
    if (!password || password.length < 6) e.password = "Minimum 6 characters";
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
        if (!ok) setErrors({ email: "Invalid email or password" });
        else router.replace("/(tabs)");
      } else {
        const { devCode: dc } = await apiSendOtp(phone.trim());
        setDevCode(dc);
        setOtpDigits(["", "", "", "", "", ""]);
        setOtpError("");
        setStep("otp");
        startCooldown();
        setTimeout(() => otpRefs.current[0]?.focus(), 300);
      }
    } catch (err: any) {
      setErrors({ email: err?.message ?? "Something went wrong" });
    } finally { setLoading(false); }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    try {
      const { devCode: dc } = await apiSendOtp(phone.trim());
      setDevCode(dc); setOtpDigits(["", "", "", "", "", ""]); setOtpError(""); startCooldown();
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) { setOtpError(err?.message ?? "Could not resend"); }
  };

  const handleOtpChange = (i: number, val: string) => {
    const digit = val.replace(/\D/g, "").slice(-1);
    const next = [...otpDigits]; next[i] = digit; setOtpDigits(next); setOtpError("");
    if (digit && i < 5) otpRefs.current[i + 1]?.focus();
  };

  const handleOtpKey = (i: number, key: string) => {
    if (key === "Backspace" && !otpDigits[i] && i > 0) {
      otpRefs.current[i - 1]?.focus();
      const next = [...otpDigits]; next[i - 1] = ""; setOtpDigits(next);
    }
  };

  const handleVerify = async () => {
    const code = otpDigits.join("");
    if (code.length < 6) { setOtpError("Enter all 6 digits"); return; }
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await apiVerifyOtp(phone.trim(), code);
      const ok = await register(name.trim(), email.trim(), password, phone.trim(), city, avatar ?? undefined);
      if (!ok) setOtpError("This email is already registered");
      else { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); router.replace("/(tabs)"); }
    } catch (err: any) {
      setOtpError(err?.message ?? "Incorrect code. Try again.");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally { setLoading(false); }
  };

  const filteredCities = LUXEMBOURG_CITIES_SORTED.filter((c) => c.toLowerCase().includes(citySearch.toLowerCase()));
  const topPad = Platform.OS === "web" ? 24 : insets.top;
  const botPad = Platform.OS === "ios" ? insets.bottom : 16;

  // ─────────────────────────────────────────────────────────────────────────────
  // OTP PAGE
  // ─────────────────────────────────────────────────────────────────────────────
  if (step === "otp") {
    return (
      <KeyboardAvoidingView style={[st.flex, { backgroundColor: colors.background }]} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <StatusBar barStyle="default" />
        {/* Back */}
        <Pressable style={[st.navBtn, { top: topPad + 10, left: 16 }]} onPress={() => { setStep("form"); setOtpError(""); }}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>

        <ScrollView contentContainerStyle={[st.centerScroll, { paddingTop: topPad + 80, paddingBottom: botPad + 40 }]} keyboardShouldPersistTaps="handled">
          <View style={[st.otpIcon, { backgroundColor: GREEN + "18", borderColor: GREEN + "40" }]}>
            <Ionicons name="phone-portrait-outline" size={28} color={GREEN} />
          </View>
          <Text style={[st.bigTitle, { color: colors.text }]}>Verify your number</Text>
          <Text style={[st.subText, { color: colors.mutedForeground }]}>
            We sent a 6-digit code to{"\n"}
            <Text style={{ color: colors.text, fontFamily: "Inter_600SemiBold" }}>{phone.trim()}</Text>
          </Text>

          {devCode && (
            <View style={[st.devBanner, { backgroundColor: "#F59E0B14", borderColor: "#F59E0B50" }]}>
              <Ionicons name="construct-outline" size={14} color="#F59E0B" />
              <Text style={{ color: "#B45309", fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 }}>
                Test code: <Text style={{ fontFamily: "Inter_700Bold", fontSize: 16, letterSpacing: 3 }}>{devCode}</Text>
              </Text>
            </View>
          )}

          <View style={st.otpRow}>
            {otpDigits.map((d, i) => (
              <TextInput
                key={i}
                ref={(r) => { otpRefs.current[i] = r; }}
                style={[st.otpBox, { borderColor: d ? GREEN : otpError ? "#EF4444" : colors.border, backgroundColor: colors.muted, color: colors.text }]}
                value={d}
                onChangeText={(v) => handleOtpChange(i, v)}
                onKeyPress={({ nativeEvent }) => handleOtpKey(i, nativeEvent.key)}
                keyboardType="number-pad"
                maxLength={1}
                textAlign="center"
                selectTextOnFocus
              />
            ))}
          </View>

          {!!otpError && <Text style={{ color: "#EF4444", fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" }}>{otpError}</Text>}

          <Pressable style={({ pressed }) => [st.solidBtn, { opacity: pressed || loading ? 0.82 : 1 }]} onPress={handleVerify} disabled={loading}>
            <Text style={st.solidBtnText}>{loading ? "Verifying…" : "Verify & Create Account"}</Text>
          </Pressable>

          <View style={st.resendRow}>
            <Text style={[st.mutedText, { color: colors.mutedForeground }]}>Didn't receive it?</Text>
            <Pressable onPress={handleResend} disabled={resendCooldown > 0}>
              <Text style={{ color: resendCooldown > 0 ? colors.mutedForeground : GREEN, fontSize: 13, fontFamily: "Inter_600SemiBold" }}>
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}
              </Text>
            </Pressable>
          </View>
          <Text style={[st.mutedText, { color: colors.mutedForeground }]}>Code expires in 10 minutes</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // FORM PAGE (full screen, not modal)
  // ─────────────────────────────────────────────────────────────────────────────
  if (step === "form") {
    return (
      <KeyboardAvoidingView style={[st.flex, { backgroundColor: colors.background }]} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <StatusBar barStyle="default" />

        {/* Header */}
        <View style={[st.formHeader, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
          <Pressable style={st.navBtn} onPress={() => setStep("landing")}>
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>
          <View style={st.formHeaderText}>
            <Text style={[st.bigTitle, { color: colors.text, textAlign: "left", marginBottom: 2 }]}>
              {mode === "login" ? "Welcome back!" : "Welcome to SELLO!"}
            </Text>
            <Text style={[st.subText, { color: colors.mutedForeground, textAlign: "left" }]}>
              {mode === "login" ? "Sign in to your account" : "Create your free account"}
            </Text>
          </View>
          {/* Switch mode pill */}
          <Pressable
            style={[st.modePill, { backgroundColor: colors.muted }]}
            onPress={() => { setMode(mode === "login" ? "register" : "login"); setErrors({}); }}
          >
            <Text style={[st.modePillText, { color: colors.mutedForeground }]}>
              {mode === "login" ? "Sign Up" : "Log In"}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={[st.formScroll, { paddingBottom: botPad + 90 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Avatar (register only) */}
          {mode === "register" && (
            <View style={st.avatarWrap}>
              <Pressable
                onPress={pickAvatar}
                style={[st.avatarRing, { borderColor: avatar ? GREEN : colors.border, backgroundColor: colors.muted }]}
              >
                {avatar
                  ? <Image source={{ uri: avatar }} style={st.avatarImg} />
                  : <Ionicons name="camera-outline" size={24} color={colors.mutedForeground} />
                }
                <View style={[st.avatarBadge, { backgroundColor: GREEN }]}>
                  <Ionicons name="add" size={11} color="#fff" />
                </View>
              </Pressable>
              <Text style={{ fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground }}>
                {avatar ? "Change photo" : "Add profile photo (optional)"}
              </Text>
            </View>
          )}

          {mode === "register" && (
            <CleanField label="Full name" value={name} onChangeText={(v: string) => { setName(v); setErrors((e) => ({ ...e, name: "" })); }}
              autoCapitalize="words" error={errors.name} colors={colors} />
          )}

          <CleanField label="Email address" value={email} onChangeText={(v: string) => { setEmail(v); setErrors((e) => ({ ...e, email: "" })); }}
            keyboardType="email-address" autoCapitalize="none" autoCorrect={false} error={errors.email} colors={colors} />

          {mode === "register" && (
            <CleanField label="Phone (+352 …)" value={phone} onChangeText={(v: string) => { setPhone(v); setErrors((e) => ({ ...e, phone: "" })); }}
              keyboardType="phone-pad" error={errors.phone} colors={colors} />
          )}

          {mode === "register" && (
            <Pressable
              style={[st.cleanField, { borderColor: colors.border, backgroundColor: colors.background }]}
              onPress={() => setShowCityModal(true)}
            >
              <Text style={[st.cleanFieldText, { color: colors.text }]}>{city}</Text>
              <Ionicons name="chevron-down" size={16} color={colors.mutedForeground} />
            </Pressable>
          )}

          <CleanField
            label={mode === "register" ? "Password (min. 6 chars)" : "Password"}
            value={password}
            onChangeText={(v: string) => { setPassword(v); setErrors((e) => ({ ...e, password: "" })); }}
            secureTextEntry={!showPass}
            error={errors.password}
            colors={colors}
            right={
              <Pressable onPress={() => setShowPass(!showPass)} hitSlop={10}>
                <Ionicons name={showPass ? "eye-off-outline" : "eye-outline"} size={18} color={colors.mutedForeground} />
              </Pressable>
            }
          />

          {mode === "login" && (
            <Pressable style={st.forgotRow}>
              <Text style={{ fontSize: 13, fontFamily: "Inter_500Medium", color: GREEN }}>Forgotten your password?</Text>
            </Pressable>
          )}

          {mode === "register" && (
            <View style={[st.secureNote, { backgroundColor: GREEN + "12", borderColor: GREEN + "30" }]}>
              <Ionicons name="shield-checkmark-outline" size={13} color={GREEN} />
              <Text style={{ fontSize: 12, fontFamily: "Inter_400Regular", color: GREEN, flex: 1 }}>
                We'll send a verification code to your phone number
              </Text>
            </View>
          )}
        </ScrollView>

        {/* Pinned submit button */}
        <View style={[st.submitBar, { paddingBottom: botPad + 12, borderTopColor: colors.border, backgroundColor: colors.background }]}>
          <Pressable style={({ pressed }) => [st.solidBtn, { opacity: pressed || loading ? 0.82 : 1 }]} onPress={handleSubmit} disabled={loading}>
            <Text style={st.solidBtnText}>
              {loading ? "Please wait…" : mode === "login" ? "Access SELLO" : "Continue →"}
            </Text>
          </Pressable>
        </View>

        {/* City picker modal */}
        <Modal visible={showCityModal} animationType="slide" presentationStyle="pageSheet">
          <View style={[st.flex, { backgroundColor: colors.background }]}>
            <View style={[st.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[st.bigTitle, { color: colors.text, textAlign: "left" }]}>Where do you live?</Text>
              <Pressable onPress={() => { setShowCityModal(false); setCitySearch(""); }}>
                <Ionicons name="close" size={24} color={colors.text} />
              </Pressable>
            </View>
            <View style={[st.citySearch, { backgroundColor: colors.muted, margin: 16, borderRadius: 10 }]}>
              <Ionicons name="search-outline" size={16} color={colors.mutedForeground} />
              <TextInput style={[st.cityInput, { color: colors.text }]} placeholder="Search cities…" placeholderTextColor={colors.mutedForeground} value={citySearch} onChangeText={setCitySearch} autoFocus />
            </View>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 50 }}>
              {filteredCities.map((c) => (
                <TouchableOpacity key={c} style={[st.cityRow, { borderBottomColor: colors.border }]} onPress={() => { setCity(c); setShowCityModal(false); setCitySearch(""); }}>
                  <Ionicons name={city === c ? "radio-button-on" : "radio-button-off"} size={20} color={city === c ? GREEN : colors.mutedForeground} />
                  <Text style={{ fontSize: 15, fontFamily: "Inter_400Regular", color: colors.text }}>{c}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // LANDING PAGE
  // ─────────────────────────────────────────────────────────────────────────────
  const MOSAIC_H = H * 0.44;

  return (
    <View style={[st.flex, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="default" />

      <View style={[st.mosaic, { height: MOSAIC_H }]}>
        <LinearGradient colors={[GREEN + "24", colors.background]} style={st.heroGlow} />
        {HERO_IMAGES.map((item) => (
          <View
            key={item.label}
            style={[st.heroCard, st[item.style]]}
          >
            <Image source={{ uri: item.src }} style={st.heroImage} resizeMode="cover" />
            <LinearGradient colors={["transparent", "rgba(0,0,0,0.58)"]} style={st.heroShade} />
            <View style={st.heroTextWrap}>
              <Text style={st.heroItemLabel}>{item.label}</Text>
              <View style={st.priceTag}>
                <Text style={st.priceText}>{item.price}</Text>
              </View>
            </View>
          </View>
        ))}
        <View style={st.trustBadge}>
          <Ionicons name="sparkles-outline" size={15} color={DARK} />
          <Text style={st.trustBadgeText}>Fresh finds near you</Text>
        </View>
        <View style={[st.mosaicFade, { backgroundColor: colors.background }]} />
      </View>

      {/* CTA area */}
      <View style={[st.landingBottom, { paddingBottom: botPad + 20 }]}>
        <View style={{ gap: 2 }}>
          <Text style={[st.headBlack, { color: colors.text }]}>Sign up or log in.</Text>
          <Text style={[st.headGreen]}>We're waiting for you!</Text>
        </View>

        <View style={{ gap: 12 }}>
          <Pressable
            style={({ pressed }) => [st.outlineBtn, { borderColor: colors.text, opacity: pressed ? 0.72 : 1 }]}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openForm("register"); }}
          >
            <Ionicons name="mail-outline" size={18} color={colors.text} />
            <Text style={[st.outlineBtnText, { color: colors.text }]}>Sign up with email</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [st.outlineBtn, { borderColor: colors.text, opacity: pressed ? 0.72 : 1 }]}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openForm("login"); }}
          >
            <Ionicons name="lock-closed-outline" size={18} color={colors.text} />
            <Text style={[st.outlineBtnText, { color: colors.text }]}>Log in with email</Text>
          </Pressable>
        </View>

        <View style={st.alreadyRow}>
          <Text style={{ fontSize: 14, fontFamily: "Inter_400Regular", color: colors.mutedForeground }}>Already have an account?</Text>
          <Pressable onPress={() => openForm("login")}>
            <Text style={{ fontSize: 14, fontFamily: "Inter_600SemiBold", color: GREEN }}>  Log in</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

// ── Clean input field ──────────────────────────────────────────────────────────
function CleanField({ label, value, onChangeText, keyboardType, autoCapitalize, autoCorrect, secureTextEntry, error, colors, right }: any) {
  const anim = useRef(new Animated.Value(0)).current;
  const onFocus = () => Animated.timing(anim, { toValue: 1, duration: 150, useNativeDriver: false }).start();
  const onBlur  = () => Animated.timing(anim, { toValue: 0, duration: 150, useNativeDriver: false }).start();
  const border  = anim.interpolate({ inputRange: [0, 1], outputRange: [error ? "#EF4444" : colors.border, error ? "#EF4444" : GREEN] });
  return (
    <View style={{ gap: 4 }}>
      <Animated.View style={[st.cleanField, { borderColor: border, backgroundColor: colors.background }]}>
        <TextInput
          style={[st.cleanInput, { color: colors.text }]}
          placeholder={label}
          placeholderTextColor={colors.mutedForeground}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize ?? "none"}
          autoCorrect={autoCorrect}
          secureTextEntry={secureTextEntry}
          onFocus={onFocus}
          onBlur={onBlur}
        />
        {right}
      </Animated.View>
      {!!error && <Text style={{ color: "#EF4444", fontSize: 12, fontFamily: "Inter_400Regular", marginLeft: 4 }}>{error}</Text>}
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const st = StyleSheet.create({
  flex: { flex: 1 },

  navBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },

  // Mosaic
  mosaic: { width: "100%", overflow: "hidden" },
  heroGlow: { position: "absolute", top: -120, left: -80, right: -80, height: 360 },
  heroCard: {
    position: "absolute",
    overflow: "hidden",
    borderRadius: 24,
    backgroundColor: "#EEF8F1",
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  heroLarge: { width: W * 0.58, height: H * 0.28, top: 36, left: 22, transform: [{ rotate: "-2deg" }] },
  heroSmallTop: { width: W * 0.38, height: H * 0.17, top: 62, right: 18, transform: [{ rotate: "3deg" }] },
  heroSmallBottom: { width: W * 0.42, height: H * 0.16, top: H * 0.21, right: 34, transform: [{ rotate: "-1deg" }] },
  heroImage: { width: "100%", height: "100%" },
  heroShade: { position: "absolute", left: 0, right: 0, bottom: 0, height: "58%" },
  heroTextWrap: { position: "absolute", left: 12, right: 12, bottom: 12, gap: 7 },
  heroItemLabel: { color: "#fff", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  priceTag: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, backgroundColor: GREEN },
  priceText: { color: DARK, fontSize: 12, fontFamily: "Inter_700Bold" },
  trustBadge: {
    position: "absolute",
    top: H * 0.31,
    left: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 9,
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 6,
  },
  trustBadgeText: { color: DARK, fontSize: 13, fontFamily: "Inter_700Bold" },
  mosaicFade: { position: "absolute", bottom: 0, left: 0, right: 0, height: 72, opacity: 0.88 },

  // Landing
  landingBottom: { flex: 1, paddingHorizontal: 28, paddingTop: 4, gap: 24, justifyContent: "center" },
  headBlack: { fontSize: 28, fontFamily: "Inter_700Bold", lineHeight: 36 },
  headGreen: { fontSize: 28, fontFamily: "Inter_700Bold", color: GREEN, lineHeight: 36 },
  outlineBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, borderRadius: 50, paddingVertical: 16, borderWidth: 1.5,
  },
  outlineBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  alreadyRow: { flexDirection: "row", justifyContent: "center", alignItems: "center" },

  // Form header
  formHeader: {
    flexDirection: "row", alignItems: "flex-start",
    paddingHorizontal: 16, paddingBottom: 16, gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  formHeaderText: { flex: 1 },
  modePill: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, marginTop: 4 },
  modePillText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  formScroll: { paddingHorizontal: 24, paddingTop: 24, gap: 14 },

  // Avatar
  avatarWrap: { alignItems: "center", gap: 8, paddingBottom: 4 },
  avatarRing: { width: 76, height: 76, borderRadius: 38, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  avatarImg: { width: 72, height: 72, borderRadius: 36 },
  avatarBadge: { position: "absolute", bottom: 0, right: 0, width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },

  // Clean field
  cleanField: {
    flexDirection: "row", alignItems: "center",
    borderWidth: 1.5, borderRadius: 10,
    paddingHorizontal: 16, paddingVertical: 16, gap: 8,
  },
  cleanFieldText: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  cleanInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },

  forgotRow: { alignItems: "flex-end" },
  secureNote: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 9, padding: 11 },

  // Submit bar
  solidBtn: { borderRadius: 50, backgroundColor: GREEN, paddingVertical: 17, alignItems: "center" },
  solidBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: DARK },
  submitBar: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    paddingHorizontal: 24, paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },

  // OTP
  centerScroll: { paddingHorizontal: 28, gap: 20, alignItems: "center" },
  otpIcon: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  bigTitle: { fontSize: 22, fontFamily: "Inter_700Bold", textAlign: "center" },
  subText: { fontSize: 15, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  otpRow: { flexDirection: "row", gap: 10 },
  otpBox: { width: 46, height: 56, borderWidth: 2, borderRadius: 12, fontSize: 22, fontFamily: "Inter_700Bold" },
  devBanner: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 10, padding: 12, width: "100%" },
  resendRow: { flexDirection: "row", gap: 6, alignItems: "center" },
  mutedText: { fontSize: 13, fontFamily: "Inter_400Regular" },

  // City modal
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 20, borderBottomWidth: StyleSheet.hairlineWidth },
  citySearch: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  cityInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  cityRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
});
