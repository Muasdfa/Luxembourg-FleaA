import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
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

const GREEN_DARK  = "#0B2D1C";
const GREEN_MID   = "#0F3D24";
const GREEN_LIGHT = "#5BC984";

export default function AuthScreen() {
  const colors = useColors();
  const { login, register } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ mode?: string }>();

  const [mode, setMode] = useState<"login" | "register">(
    params.mode === "register" ? "register" : "login"
  );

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

  const [step, setStep] = useState<"form" | "otp">("form");
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [otpError, setOtpError] = useState("");
  const [devCode, setDevCode] = useState<string | undefined>(undefined);
  const [resendCooldown, setResendCooldown] = useState(0);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const otpRefs = useRef<(TextInput | null)[]>([]);

  // Tab slide animation
  const tabAnim = useRef(new Animated.Value(mode === "login" ? 0 : 1)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    return () => { if (cooldownRef.current) clearInterval(cooldownRef.current); };
  }, []);

  const switchMode = (m: "login" | "register") => {
    if (m === mode) return;
    Animated.parallel([
      Animated.spring(tabAnim, { toValue: m === "login" ? 0 : 1, useNativeDriver: false, speed: 20, bounciness: 4 }),
      Animated.sequence([
        Animated.timing(fadeAnim, { toValue: 0, duration: 120, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 160, useNativeDriver: true }),
      ]),
    ]).start();
    setTimeout(() => { setMode(m); setErrors({}); }, 120);
  };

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
    if (digit && idx < 5) otpRefs.current[idx + 1]?.focus();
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

  const topPad = Platform.OS === "web" ? 24 : insets.top;
  const botPad = Platform.OS === "ios" ? insets.bottom : 16;

  // ── OTP step ────────────────────────────────────────────────────────────────
  if (step === "otp") {
    return (
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: GREEN_DARK }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        {/* Header */}
        <LinearGradient colors={[GREEN_DARK, GREEN_MID]} style={[styles.header, { paddingTop: topPad + 8, height: 180 }]}>
          <Pressable
            style={styles.backBtn}
            onPress={() => { setStep("form"); setOtpError(""); }}
          >
            <Ionicons name="arrow-back" size={20} color="rgba(255,255,255,0.8)" />
          </Pressable>
          <View style={styles.headerCenter}>
            <View style={styles.otpIconCircle}>
              <Ionicons name="phone-portrait-outline" size={26} color={GREEN_LIGHT} />
            </View>
            <Text style={styles.headerTitle}>Verify your number</Text>
          </View>
        </LinearGradient>

        {/* Card */}
        <View style={[styles.card, { backgroundColor: colors.background, paddingBottom: botPad + 24 }]}>
          <ScrollView contentContainerStyle={{ padding: 28, gap: 20 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={[styles.otpSubtitle, { color: colors.mutedForeground }]}>
              We sent a 6-digit code to{"\n"}
              <Text style={{ color: colors.text, fontFamily: "Inter_600SemiBold" }}>{phone.trim()}</Text>
            </Text>

            {devCode && (
              <View style={[styles.devBanner, { backgroundColor: "#F59E0B14", borderColor: "#F59E0B50" }]}>
                <Ionicons name="construct-outline" size={14} color="#F59E0B" />
                <Text style={[styles.devText, { color: "#B45309" }]}>
                  Test mode — code:{" "}
                  <Text style={{ fontFamily: "Inter_700Bold", fontSize: 16, letterSpacing: 3 }}>{devCode}</Text>
                </Text>
              </View>
            )}

            <View style={styles.otpRow}>
              {otpDigits.map((d, i) => (
                <TextInput
                  key={i}
                  ref={(r) => { otpRefs.current[i] = r; }}
                  style={[
                    styles.otpBox,
                    {
                      borderColor: d ? GREEN_LIGHT : otpError ? colors.destructive : colors.border,
                      backgroundColor: colors.muted,
                      color: colors.text,
                      shadowColor: d ? GREEN_LIGHT : "transparent",
                      shadowOpacity: 0.3,
                      shadowRadius: 6,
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

            <Pressable
              style={({ pressed }) => [styles.submitBtn, { opacity: pressed || loading ? 0.85 : 1 }]}
              onPress={handleVerify}
              disabled={loading}
            >
              <LinearGradient colors={[GREEN_LIGHT, "#3DB86A"]} style={styles.submitGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Text style={styles.submitText}>{loading ? "Verifying…" : "Verify & Create Account"}</Text>
              </LinearGradient>
            </Pressable>

            <View style={styles.resendRow}>
              <Text style={[styles.resendLabel, { color: colors.mutedForeground }]}>Didn't receive the code?</Text>
              <Pressable onPress={handleResend} disabled={resendCooldown > 0}>
                <Text style={[styles.resendLink, { color: resendCooldown > 0 ? colors.mutedForeground : GREEN_LIGHT }]}>
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}
                </Text>
              </Pressable>
            </View>
            <Text style={[styles.expireNote, { color: colors.mutedForeground }]}>Code expires in 10 minutes</Text>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    );
  }

  // ── Tab pill width for animation ─────────────────────────────────────────────
  const TAB_W = 160;
  const pillLeft = tabAnim.interpolate({ inputRange: [0, 1], outputRange: [4, TAB_W + 4] });

  // ── Login / Register form ───────────────────────────────────────────────────
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: GREEN_DARK }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      {/* Branded gradient header */}
      <LinearGradient colors={[GREEN_DARK, GREEN_MID]} style={[styles.header, { paddingTop: topPad + 8 }]}>
        <Pressable
          style={styles.backBtn}
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/welcome"))}
        >
          <Ionicons name="close" size={20} color="rgba(255,255,255,0.7)" />
        </Pressable>
        <View style={styles.headerCenter}>
          <Image
            source={require("@/assets/images/logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.headerTagline}>Luxembourg's Marketplace 🇱🇺</Text>
        </View>
      </LinearGradient>

      {/* Floating form card */}
      <View style={[styles.card, { backgroundColor: colors.background }]}>
        {/* Animated tab switcher */}
        <View style={styles.tabTrack}>
          <Animated.View style={[styles.tabPill, { width: TAB_W, left: pillLeft, backgroundColor: GREEN_LIGHT + "22" }]} />
          {(["login", "register"] as const).map((m) => (
            <Pressable key={m} style={[styles.tabBtn, { width: TAB_W }]} onPress={() => switchMode(m)}>
              <Text style={[styles.tabLabel, { color: mode === m ? GREEN_LIGHT : colors.mutedForeground }]}>
                {m === "login" ? "Log In" : "Sign Up"}
              </Text>
            </Pressable>
          ))}
        </View>

        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: botPad + 32 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={[styles.form, { opacity: fadeAnim }]}>
            {/* Avatar (register only) */}
            {mode === "register" && (
              <View style={styles.avatarWrap}>
                <Pressable onPress={pickAvatar} style={[styles.avatarRing, { borderColor: avatar ? GREEN_LIGHT : colors.border }]}>
                  {avatar ? (
                    <Image source={{ uri: avatar }} style={styles.avatarImg} />
                  ) : (
                    <View style={[styles.avatarPlaceholder, { backgroundColor: colors.muted }]}>
                      <Ionicons name="camera-outline" size={26} color={colors.mutedForeground} />
                    </View>
                  )}
                  <View style={[styles.avatarBadge, { backgroundColor: GREEN_LIGHT }]}>
                    <Ionicons name="add" size={12} color="#fff" />
                  </View>
                </Pressable>
                <Text style={[styles.avatarHint, { color: colors.mutedForeground }]}>
                  {avatar ? "Change photo" : "Add profile photo"}
                </Text>
              </View>
            )}

            {/* Name */}
            {mode === "register" && (
              <InputField
                icon="person-outline"
                placeholder="Full name"
                value={name}
                onChangeText={(v) => { setName(v); setErrors((e) => ({ ...e, name: "" })); }}
                autoCapitalize="words"
                error={errors.name}
                colors={colors}
              />
            )}

            {/* Email */}
            <InputField
              icon="mail-outline"
              placeholder="Email address"
              value={email}
              onChangeText={(v) => { setEmail(v); setErrors((e) => ({ ...e, email: "" })); }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              error={errors.email}
              colors={colors}
            />

            {/* Phone (register only) */}
            {mode === "register" && (
              <InputField
                icon="call-outline"
                placeholder="+352 …"
                value={phone}
                onChangeText={(v) => { setPhone(v); setErrors((e) => ({ ...e, phone: "" })); }}
                keyboardType="phone-pad"
                error={errors.phone}
                colors={colors}
              />
            )}

            {/* City picker (register only) */}
            {mode === "register" && (
              <Pressable
                style={[styles.pickerRow, { backgroundColor: colors.muted, borderColor: colors.border }]}
                onPress={() => setShowCityModal(true)}
              >
                <Ionicons name="location-outline" size={18} color={colors.mutedForeground} />
                <Text style={[styles.pickerText, { color: colors.text }]}>{city}</Text>
                <Ionicons name="chevron-down" size={15} color={colors.mutedForeground} />
              </Pressable>
            )}

            {/* Password */}
            <InputField
              icon="lock-closed-outline"
              placeholder={mode === "register" ? "Password (min. 6 chars)" : "Password"}
              value={password}
              onChangeText={(v) => { setPassword(v); setErrors((e) => ({ ...e, password: "" })); }}
              secureTextEntry={!showPass}
              error={errors.password}
              colors={colors}
              rightIcon={
                <Pressable onPress={() => setShowPass(!showPass)} hitSlop={10}>
                  <Ionicons name={showPass ? "eye-off-outline" : "eye-outline"} size={18} color={colors.mutedForeground} />
                </Pressable>
              }
            />

            {mode === "login" && (
              <Pressable style={styles.forgotRow}>
                <Text style={[styles.forgotText, { color: GREEN_LIGHT }]}>Forgot password?</Text>
              </Pressable>
            )}

            {/* Submit */}
            <Pressable
              style={({ pressed }) => [styles.submitBtn, { opacity: pressed || loading ? 0.85 : 1, marginTop: 4 }]}
              onPress={handleSubmit}
              disabled={loading}
            >
              <LinearGradient colors={[GREEN_LIGHT, "#3DB86A"]} style={styles.submitGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Text style={styles.submitText}>
                  {loading ? "Please wait…" : mode === "login" ? "Log In" : "Continue →"}
                </Text>
              </LinearGradient>
            </Pressable>

            {mode === "register" && (
              <View style={[styles.secureNote, { backgroundColor: GREEN_LIGHT + "12", borderColor: GREEN_LIGHT + "30" }]}>
                <Ionicons name="shield-checkmark-outline" size={14} color={GREEN_LIGHT} />
                <Text style={[styles.secureText, { color: GREEN_LIGHT }]}>
                  We'll send a verification code to your phone number
                </Text>
              </View>
            )}

            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: colors.mutedForeground }]}>
                {mode === "login" ? "New to SELLO?" : "Already have an account?"}
              </Text>
              <Pressable onPress={() => switchMode(mode === "login" ? "register" : "login")}>
                <Text style={[styles.switchLink, { color: GREEN_LIGHT }]}>
                  {mode === "login" ? "Sign Up" : "Log In"}
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </ScrollView>
      </View>

      {/* City picker modal */}
      <Modal visible={showCityModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Where do you live?</Text>
            <Pressable onPress={() => { setShowCityModal(false); setCitySearch(""); }}>
              <Ionicons name="close" size={24} color={colors.text} />
            </Pressable>
          </View>
          <View style={[styles.citySearch, { backgroundColor: colors.muted, margin: 16, borderRadius: 10 }]}>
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
                  color={city === c ? GREEN_LIGHT : colors.mutedForeground}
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

// ── Reusable input field ───────────────────────────────────────────────────────
function InputField({
  icon, placeholder, value, onChangeText, keyboardType, autoCapitalize, autoCorrect,
  secureTextEntry, error, colors, rightIcon,
}: any) {
  const focusAnim = useRef(new Animated.Value(0)).current;
  const GREEN_LIGHT = "#5BC984";

  const onFocus = () => Animated.timing(focusAnim, { toValue: 1, duration: 180, useNativeDriver: false }).start();
  const onBlur  = () => Animated.timing(focusAnim, { toValue: 0, duration: 180, useNativeDriver: false }).start();

  const borderColor = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [error ? "#EF4444" : colors.border, error ? "#EF4444" : GREEN_LIGHT],
  });

  return (
    <View style={{ gap: 4 }}>
      <Animated.View style={[styles.inputWrap, { backgroundColor: colors.muted, borderColor }]}>
        <Ionicons name={icon} size={18} color={colors.mutedForeground} />
        <TextInput
          style={[styles.input, { color: colors.text }]}
          placeholder={placeholder}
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
        {rightIcon}
      </Animated.View>
      {!!error && <Text style={[styles.errText, { color: "#EF4444" }]}>{error}</Text>}
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 24,
    paddingBottom: 36,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  backBtn: {
    position: "absolute",
    left: 16,
    bottom: 38,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  headerCenter: { alignItems: "center", gap: 6 },
  logo: { width: 140, height: 52 },
  headerTagline: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.55)", letterSpacing: 0.3 },
  headerTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#fff", marginTop: 10 },
  otpIconCircle: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: "rgba(91,201,132,0.15)",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "rgba(91,201,132,0.3)",
  },

  card: {
    flex: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -20,
    overflow: "hidden",
  },

  // Tab switcher
  tabTrack: {
    flexDirection: "row",
    marginHorizontal: 24,
    marginTop: 24,
    marginBottom: 8,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.06)",
    position: "relative",
  },
  tabPill: {
    position: "absolute",
    top: 4,
    height: 36,
    borderRadius: 9,
  },
  tabBtn: { alignItems: "center", justifyContent: "center" },
  tabLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },

  scroll: { paddingHorizontal: 24, paddingTop: 8 },
  form: { gap: 12 },

  // Avatar
  avatarWrap: { alignItems: "center", gap: 8, paddingVertical: 4 },
  avatarRing: {
    width: 80, height: 80, borderRadius: 40,
    borderWidth: 2, alignItems: "center", justifyContent: "center",
  },
  avatarImg: { width: 76, height: 76, borderRadius: 38 },
  avatarPlaceholder: { width: 76, height: 76, borderRadius: 38, alignItems: "center", justifyContent: "center" },
  avatarBadge: {
    position: "absolute", bottom: 0, right: 0,
    width: 22, height: 22, borderRadius: 11,
    alignItems: "center", justifyContent: "center",
  },
  avatarHint: { fontSize: 12, fontFamily: "Inter_400Regular" },

  // Input
  inputWrap: {
    flexDirection: "row", alignItems: "center",
    borderWidth: 1.5, borderRadius: 13,
    paddingHorizontal: 14, paddingVertical: 14, gap: 10,
  },
  input: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  errText: { fontSize: 12, fontFamily: "Inter_400Regular", marginLeft: 4 },

  // City picker
  pickerRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    borderWidth: 1.5, borderRadius: 13,
    paddingHorizontal: 14, paddingVertical: 14,
  },
  pickerText: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },

  // Submit
  submitBtn: { borderRadius: 14, overflow: "hidden" },
  submitGradient: { paddingVertical: 17, alignItems: "center" },
  submitText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#0B2D1C" },

  forgotRow: { alignItems: "flex-end" },
  forgotText: { fontSize: 13, fontFamily: "Inter_400Regular" },

  secureNote: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderWidth: 1, borderRadius: 10, padding: 11,
  },
  secureText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1 },

  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingTop: 4 },
  switchLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  switchLink: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  // OTP
  otpSubtitle: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 24, textAlign: "center" },
  otpRow: { flexDirection: "row", justifyContent: "center", gap: 10 },
  otpBox: {
    width: 46, height: 56, borderWidth: 2, borderRadius: 12,
    fontSize: 22, fontFamily: "Inter_700Bold",
    shadowOffset: { width: 0, height: 0 }, elevation: 0,
  },
  devBanner: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderWidth: 1, borderRadius: 10, padding: 12,
  },
  devText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  resendRow: { flexDirection: "row", justifyContent: "center", gap: 6, alignItems: "center" },
  resendLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  resendLink: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  expireNote: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center" },

  // City modal
  modal: { flex: 1 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 20, borderBottomWidth: StyleSheet.hairlineWidth },
  modalTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  citySearch: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  citySearchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  cityItem: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  cityName: { fontSize: 15, fontFamily: "Inter_400Regular" },
});
