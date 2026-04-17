import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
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
const GREEN  = "#5BC984";
const DARK   = "#0B2D1C";
const DARKER = "#082216";

// ── Mosaic product tiles ───────────────────────────────────────────────────────
const TILES = [
  { src: "https://img.icons8.com/fluency/400/iphone.png",           bg: "#F0F8FF", price: "€299", w: 130, h: 148, top: 0,   left: 0,   rot: "-3deg" },
  { src: "https://img.icons8.com/fluency/400/bicycle.png",          bg: "#FFF7ED", price: "€85",  w: 155, h: 175, top: -16,  left: 112, rot: "2deg"  },
  { src: "https://img.icons8.com/fluency/400/sofa.png",             bg: "#F0FFF4", price: "€450", w: 140, h: 158, top: 4,   left: 244, rot: "-1.5deg"},
  { src: "https://img.icons8.com/fluency/400/digital-camera.png",   bg: "#FFF0F0", price: "€120", w: 162, h: 140, top: 154, left: -12, rot: "1.5deg" },
  { src: "https://img.icons8.com/fluency/400/vinyl.png",            bg: "#F5F0FF", price: "€15",  w: 148, h: 140, top: 162, left: 138, rot: "-2deg"  },
];

// ── Auth screen ────────────────────────────────────────────────────────────────
export default function AuthScreen() {
  const colors = useColors();
  const { login, register } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ mode?: string }>();

  // "landing" | "form" | "otp"
  const [step, setStep] = useState<"landing" | "form" | "otp">("landing");
  const [mode, setMode] = useState<"login" | "register">(
    params.mode === "register" ? "register" : "login"
  );

  // form open animation
  const sheetAnim = useRef(new Animated.Value(0)).current;
  const formVisible = useRef(false);

  const openForm = (m: "login" | "register") => {
    setMode(m);
    setStep("form");
    formVisible.current = true;
  };

  // ── Form fields ──────────────────────────────────────────────────────────────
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

  // ── OTP ──────────────────────────────────────────────────────────────────────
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
      setResendCooldown((n) => { if (n <= 1) { clearInterval(cooldownRef.current!); return 0; } return n - 1; });
    }, 1000);
  };

  const pickAvatar = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true, aspect: [1, 1], quality: 0.6, base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const a = result.assets[0];
      setAvatar(a.base64 ? `data:image/jpeg;base64,${a.base64}` : a.uri);
    }
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (mode === "register" && !name.trim()) e.name = "Name is required";
    if (!email.trim() || !email.includes("@")) e.email = "Valid email required";
    if (mode === "register" && phone.trim().replace(/\D/g, "").length < 8) e.phone = "Valid phone required";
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
    } catch (err: any) { setOtpError(err?.message ?? "Could not resend"); }
  };

  const handleOtpChange = (i: number, val: string) => {
    const digit = val.replace(/\D/g, "").slice(-1);
    const next = [...otpDigits]; next[i] = digit; setOtpDigits(next); setOtpError("");
    if (digit && i < 5) otpRefs.current[i + 1]?.focus();
  };

  const handleOtpKeyPress = (i: number, key: string) => {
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

  const filteredCities = LUXEMBOURG_CITIES_SORTED.filter((c) =>
    c.toLowerCase().includes(citySearch.toLowerCase())
  );

  const topPad = Platform.OS === "web" ? 24 : insets.top;
  const botPad = Platform.OS === "ios" ? insets.bottom : 16;

  // ── OTP screen ───────────────────────────────────────────────────────────────
  if (step === "otp") {
    return (
      <KeyboardAvoidingView style={[s.flex, { backgroundColor: colors.background }]} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <Pressable style={[s.closeTop, { top: topPad + 12 }]} onPress={() => { setStep("form"); setOtpError(""); }}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <ScrollView contentContainerStyle={[s.otpScroll, { paddingTop: topPad + 72, paddingBottom: botPad + 40 }]} keyboardShouldPersistTaps="handled">
          <View style={s.otpIconWrap}>
            <Ionicons name="phone-portrait-outline" size={28} color={GREEN} />
          </View>
          <Text style={[s.otpTitle, { color: colors.text }]}>Verify your number</Text>
          <Text style={[s.otpSub, { color: colors.mutedForeground }]}>
            We sent a 6-digit code to{"\n"}
            <Text style={{ color: colors.text, fontFamily: "Inter_600SemiBold" }}>{phone.trim()}</Text>
          </Text>

          {devCode && (
            <View style={[s.devBanner, { backgroundColor: "#F59E0B14", borderColor: "#F59E0B50" }]}>
              <Ionicons name="construct-outline" size={14} color="#F59E0B" />
              <Text style={[s.devText, { color: "#B45309" }]}>
                Test code: <Text style={{ fontFamily: "Inter_700Bold", fontSize: 16, letterSpacing: 3 }}>{devCode}</Text>
              </Text>
            </View>
          )}

          <View style={s.otpRow}>
            {otpDigits.map((d, i) => (
              <TextInput
                key={i}
                ref={(r) => { otpRefs.current[i] = r; }}
                style={[s.otpBox, { borderColor: d ? GREEN : otpError ? "#EF4444" : colors.border, backgroundColor: colors.muted, color: colors.text }]}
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

          {!!otpError && <Text style={[s.err, { color: "#EF4444", textAlign: "center" }]}>{otpError}</Text>}

          <Pressable
            style={({ pressed }) => [s.pill, s.pillSolid, { opacity: pressed || loading ? 0.82 : 1, marginTop: 8 }]}
            onPress={handleVerify}
            disabled={loading}
          >
            <Text style={s.pillSolidText}>{loading ? "Verifying…" : "Verify & Create Account"}</Text>
          </Pressable>

          <View style={s.resendRow}>
            <Text style={[s.resendLabel, { color: colors.mutedForeground }]}>Didn't receive it?</Text>
            <Pressable onPress={handleResend} disabled={resendCooldown > 0}>
              <Text style={[s.resendLink, { color: resendCooldown > 0 ? colors.mutedForeground : GREEN }]}>
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}
              </Text>
            </Pressable>
          </View>
          <Text style={[s.expireNote, { color: colors.mutedForeground }]}>Code expires in 10 minutes</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // ── Landing screen ───────────────────────────────────────────────────────────
  return (
    <View style={[s.flex, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={colors.background === "#ffffff" ? "dark-content" : "light-content"} />

      {/* Close button */}
      <Pressable
        style={[s.closeTop, { top: topPad + 12, zIndex: 20, backgroundColor: colors.muted }]}
        onPress={() => (router.canGoBack() ? router.back() : router.replace("/welcome"))}
      >
        <Ionicons name="close" size={20} color={colors.text} />
      </Pressable>

      {/* ── Mosaic collage ── */}
      <View style={s.mosaic}>
        {TILES.map((t, i) => (
          <View
            key={i}
            style={[
              s.tile,
              {
                width: t.w, height: t.h,
                top: t.top, left: t.left,
                transform: [{ rotate: t.rot }],
                backgroundColor: t.bg,
              },
            ]}
          >
            <Image
              source={{ uri: t.src }}
              style={{ width: t.w - 16, height: t.h - 36 }}
              resizeMode="contain"
            />
            <View style={[s.priceTag, { backgroundColor: DARK }]}>
              <Text style={s.priceTagText}>{t.price}</Text>
            </View>
          </View>
        ))}
        {/* Gradient fade at bottom of mosaic */}
        <View style={[s.mosaicFade, { backgroundColor: colors.background }]} pointerEvents="none" />
      </View>

      {/* ── Bottom content ── */}
      <View style={[s.bottom, { paddingBottom: botPad + 20 }]}>
        <View style={s.headline}>
          <Text style={[s.headlineBlack, { color: colors.text }]}>Sign up or log in.</Text>
          <Text style={s.headlineGreen}>We're waiting for you!</Text>
        </View>

        <View style={s.actions}>
          {/* Sign up with email */}
          <Pressable
            style={({ pressed }) => [s.pill, s.pillOutline, { opacity: pressed ? 0.75 : 1, borderColor: colors.text }]}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openForm("register"); }}
          >
            <Ionicons name="mail-outline" size={18} color={colors.text} />
            <Text style={[s.pillOutlineText, { color: colors.text }]}>Sign up with email</Text>
          </Pressable>

          {/* Log in with email */}
          <Pressable
            style={({ pressed }) => [s.pill, s.pillOutline, { opacity: pressed ? 0.75 : 1, borderColor: colors.text }]}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openForm("login"); }}
          >
            <Ionicons name="lock-closed-outline" size={18} color={colors.text} />
            <Text style={[s.pillOutlineText, { color: colors.text }]}>Log in with email</Text>
          </Pressable>
        </View>

        <View style={s.loginRow}>
          <Text style={[s.loginLabel, { color: colors.mutedForeground }]}>Already have an account?</Text>
          <Pressable onPress={() => openForm("login")}>
            <Text style={[s.loginLink, { color: GREEN }]}>  Log in</Text>
          </Pressable>
        </View>
      </View>

      {/* ── Email form modal (slide up) ── */}
      <Modal
        visible={step === "form"}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setStep("landing")}
      >
        <KeyboardAvoidingView style={[s.flex, { backgroundColor: colors.background }]} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          {/* Sheet header */}
          <View style={[s.sheetHeader, { borderBottomColor: colors.border }]}>
            <View>
              <Text style={[s.sheetTitle, { color: colors.text }]}>
                {mode === "login" ? "Welcome back!" : "Welcome to SELLO!"}
              </Text>
              <Text style={[s.sheetSub, { color: colors.mutedForeground }]}>
                {mode === "login" ? "Sign in to your account" : "Create your free account"}
              </Text>
            </View>
            <Pressable style={[s.sheetClose, { backgroundColor: colors.muted }]} onPress={() => setStep("landing")}>
              <Ionicons name="close" size={18} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={[s.sheetScroll, { paddingBottom: botPad + 100 }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Avatar (register) */}
            {mode === "register" && (
              <View style={s.avatarWrap}>
                <Pressable
                  onPress={pickAvatar}
                  style={[s.avatarRing, { borderColor: avatar ? GREEN : colors.border, backgroundColor: colors.muted }]}
                >
                  {avatar
                    ? <Image source={{ uri: avatar }} style={s.avatarImg} />
                    : <Ionicons name="camera-outline" size={24} color={colors.mutedForeground} />
                  }
                  <View style={[s.avatarBadge, { backgroundColor: GREEN }]}>
                    <Ionicons name="add" size={11} color="#fff" />
                  </View>
                </Pressable>
                <Text style={[s.avatarHint, { color: colors.mutedForeground }]}>
                  {avatar ? "Change photo" : "Add profile photo (optional)"}
                </Text>
              </View>
            )}

            {/* Name */}
            {mode === "register" && (
              <CleanInput
                label="Full name"
                value={name}
                onChangeText={(v) => { setName(v); setErrors((e) => ({ ...e, name: "" })); }}
                autoCapitalize="words"
                error={errors.name}
                colors={colors}
              />
            )}

            {/* Email */}
            <CleanInput
              label="Email address"
              value={email}
              onChangeText={(v) => { setEmail(v); setErrors((e) => ({ ...e, email: "" })); }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              error={errors.email}
              colors={colors}
            />

            {/* Phone (register) */}
            {mode === "register" && (
              <CleanInput
                label="Phone (+352 …)"
                value={phone}
                onChangeText={(v) => { setPhone(v); setErrors((e) => ({ ...e, phone: "" })); }}
                keyboardType="phone-pad"
                error={errors.phone}
                colors={colors}
              />
            )}

            {/* City (register) */}
            {mode === "register" && (
              <Pressable
                style={[s.cleanField, { borderColor: colors.border, backgroundColor: colors.muted }]}
                onPress={() => setShowCityModal(true)}
              >
                <Text style={[s.cleanFieldText, { color: colors.text }]}>{city}</Text>
                <Ionicons name="chevron-down" size={16} color={colors.mutedForeground} />
              </Pressable>
            )}

            {/* Password */}
            <CleanInput
              label={mode === "register" ? "Password (min. 6 chars)" : "Password"}
              value={password}
              onChangeText={(v) => { setPassword(v); setErrors((e) => ({ ...e, password: "" })); }}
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
              <Pressable style={s.forgotRow}>
                <Text style={[s.forgotText, { color: GREEN }]}>Forgotten your password?</Text>
              </Pressable>
            )}

            {mode === "register" && (
              <View style={[s.secureNote, { backgroundColor: GREEN + "12", borderColor: GREEN + "30" }]}>
                <Ionicons name="shield-checkmark-outline" size={13} color={GREEN} />
                <Text style={[s.secureText, { color: GREEN }]}>
                  We'll send a verification code to your phone
                </Text>
              </View>
            )}

            <View style={s.switchRow}>
              <Text style={[s.switchLabel, { color: colors.mutedForeground }]}>
                {mode === "login" ? "New to SELLO?" : "Already have an account?"}
              </Text>
              <Pressable onPress={() => { setMode(mode === "login" ? "register" : "login"); setErrors({}); }}>
                <Text style={[s.switchLink, { color: GREEN }]}>
                  {mode === "login" ? "  Sign Up" : "  Log In"}
                </Text>
              </Pressable>
            </View>
          </ScrollView>

          {/* Pinned submit button */}
          <View style={[s.submitBar, { paddingBottom: botPad + 12, borderTopColor: colors.border, backgroundColor: colors.background }]}>
            <Pressable
              style={({ pressed }) => [s.pill, s.pillSolid, { opacity: pressed || loading ? 0.82 : 1 }]}
              onPress={handleSubmit}
              disabled={loading}
            >
              <Text style={s.pillSolidText}>
                {loading ? "Please wait…" : mode === "login" ? "Access SELLO" : "Continue →"}
              </Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>

        {/* City modal */}
        <Modal visible={showCityModal} animationType="slide" presentationStyle="pageSheet">
          <View style={[s.flex, { backgroundColor: colors.background }]}>
            <View style={[s.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[s.modalTitle, { color: colors.text }]}>Where do you live?</Text>
              <Pressable onPress={() => { setShowCityModal(false); setCitySearch(""); }}>
                <Ionicons name="close" size={24} color={colors.text} />
              </Pressable>
            </View>
            <View style={[s.citySearch, { backgroundColor: colors.muted, margin: 16, borderRadius: 10 }]}>
              <Ionicons name="search-outline" size={16} color={colors.mutedForeground} />
              <TextInput
                style={[s.citySearchInput, { color: colors.text }]}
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
                  style={[s.cityItem, { borderBottomColor: colors.border }]}
                  onPress={() => { setCity(c); setShowCityModal(false); setCitySearch(""); }}
                >
                  <Ionicons name={city === c ? "radio-button-on" : "radio-button-off"} size={20} color={city === c ? GREEN : colors.mutedForeground} />
                  <Text style={[s.cityName, { color: colors.text }]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </Modal>
      </Modal>
    </View>
  );
}

// ── Clean input component ──────────────────────────────────────────────────────
function CleanInput({ label, value, onChangeText, keyboardType, autoCapitalize, autoCorrect, secureTextEntry, error, colors, right }: any) {
  const focusAnim = useRef(new Animated.Value(0)).current;
  const onFocus = () => Animated.timing(focusAnim, { toValue: 1, duration: 160, useNativeDriver: false }).start();
  const onBlur  = () => Animated.timing(focusAnim, { toValue: 0, duration: 160, useNativeDriver: false }).start();
  const borderColor = focusAnim.interpolate({ inputRange: [0, 1], outputRange: [error ? "#EF4444" : colors.border, error ? "#EF4444" : GREEN] });
  return (
    <View style={{ gap: 4 }}>
      <Animated.View style={[s.cleanField, { borderColor, backgroundColor: colors.background }]}>
        <TextInput
          style={[s.cleanInput, { color: colors.text }]}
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
      {!!error && <Text style={[s.err, { color: "#EF4444" }]}>{error}</Text>}
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const MOSAIC_H = H * 0.42;

const s = StyleSheet.create({
  flex: { flex: 1 },

  // Close button
  closeTop: {
    position: "absolute", left: 16, zIndex: 20,
    width: 36, height: 36, borderRadius: 18,
    alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.06)",
  },

  // Mosaic
  mosaic: {
    width: W,
    height: MOSAIC_H,
    overflow: "hidden",
    position: "relative",
  },
  tile: {
    position: "absolute",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: 10,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  priceTag: {
    position: "absolute",
    bottom: 8,
    left: 8,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  priceTagText: { color: "#fff", fontSize: 11, fontFamily: "Inter_600SemiBold" },
  mosaicFade: {
    position: "absolute",
    bottom: 0, left: 0, right: 0,
    height: 80,
    opacity: 0.85,
  },

  // Landing bottom
  bottom: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 8,
    gap: 24,
    justifyContent: "center",
  },
  headline: { gap: 2 },
  headlineBlack: { fontSize: 28, fontFamily: "Inter_700Bold", color: "#111", lineHeight: 36 },
  headlineGreen: { fontSize: 28, fontFamily: "Inter_700Bold", color: GREEN, lineHeight: 36 },

  actions: { gap: 12 },

  pill: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, borderRadius: 50, paddingVertical: 16,
  },
  pillOutline: { borderWidth: 1.5 },
  pillOutlineText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  pillSolid: { backgroundColor: GREEN },
  pillSolidText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: DARK },

  loginRow: { flexDirection: "row", justifyContent: "center", alignItems: "center" },
  loginLabel: { fontSize: 14, fontFamily: "Inter_400Regular", color: "#888" },
  loginLink: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  // Sheet form
  sheetHeader: {
    flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between",
    paddingHorizontal: 24, paddingTop: 28, paddingBottom: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetTitle: { fontSize: 22, fontFamily: "Inter_700Bold", marginBottom: 2 },
  sheetSub: { fontSize: 13, fontFamily: "Inter_400Regular" },
  sheetClose: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: "center", justifyContent: "center",
    marginTop: 2,
  },
  sheetScroll: { paddingHorizontal: 24, paddingTop: 24, gap: 14 },

  // Avatar
  avatarWrap: { alignItems: "center", gap: 8, paddingBottom: 4 },
  avatarRing: {
    width: 76, height: 76, borderRadius: 38,
    borderWidth: 2, alignItems: "center", justifyContent: "center",
  },
  avatarImg: { width: 72, height: 72, borderRadius: 36 },
  avatarBadge: {
    position: "absolute", bottom: 0, right: 0,
    width: 22, height: 22, borderRadius: 11,
    alignItems: "center", justifyContent: "center",
  },
  avatarHint: { fontSize: 12, fontFamily: "Inter_400Regular" },

  // Clean inputs (Wallapop style)
  cleanField: {
    flexDirection: "row", alignItems: "center",
    borderWidth: 1.5, borderRadius: 10,
    paddingHorizontal: 16, paddingVertical: 16, gap: 8,
  },
  cleanFieldText: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  cleanInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  err: { fontSize: 12, fontFamily: "Inter_400Regular", marginLeft: 4 },

  forgotRow: { alignItems: "flex-end", marginTop: -4 },
  forgotText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  secureNote: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderWidth: 1, borderRadius: 9, padding: 11,
  },
  secureText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1 },
  switchRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", paddingTop: 4 },
  switchLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  switchLink: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  submitBar: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    paddingHorizontal: 24, paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },

  // OTP
  otpScroll: { paddingHorizontal: 28, gap: 20, alignItems: "center" },
  otpIconWrap: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: GREEN + "18",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: GREEN + "40",
  },
  otpTitle: { fontSize: 22, fontFamily: "Inter_700Bold", textAlign: "center" },
  otpSub: { fontSize: 15, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  otpRow: { flexDirection: "row", gap: 10 },
  otpBox: {
    width: 46, height: 56, borderWidth: 2, borderRadius: 12,
    fontSize: 22, fontFamily: "Inter_700Bold",
  },
  devBanner: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderWidth: 1, borderRadius: 10, padding: 12, width: "100%",
  },
  devText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  resendRow: { flexDirection: "row", gap: 6, alignItems: "center" },
  resendLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  resendLink: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  expireNote: { fontSize: 12, fontFamily: "Inter_400Regular" },

  // City modal
  modalHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    padding: 20, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  citySearch: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  citySearchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  cityItem: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  cityName: { fontSize: 15, fontFamily: "Inter_400Regular" },
});
