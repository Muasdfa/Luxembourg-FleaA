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
const GREEN = "#5BC984";
const DARK  = "#0B2D1C";
const SELLO_LOGO = require("../assets/images/logo.png");

const HERO_IMAGES = [
  { src: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=700&q=80", style: "heroTopLeft" as const },
  { src: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=700&q=80", style: "heroTopCenter" as const },
  { src: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=700&q=80", style: "heroTopRight" as const },
  { src: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80", style: "heroBottomLeft" as const },
  { src: "https://images.unsplash.com/photo-1545127398-14699f92334b?auto=format&fit=crop&w=800&q=80", style: "heroBottomRight" as const },
];

export default function AuthScreen() {
  const colors = useColors();
  const { login, register } = useAuth();
  const router  = useRouter();
  const insets  = useSafeAreaInsets();
  const params  = useLocalSearchParams<{ mode?: string }>();

  const [step, setStep] = useState<"landing" | "form" | "phone" | "otp">("landing");
  const [mode, setMode] = useState<"login" | "register">("login");

  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [phone, setPhone]       = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity]         = useState("Luxembourg City");
  const [loading, setLoading]   = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [errors, setErrors]     = useState<Record<string, string>>({});
  const [avatar, setAvatar]     = useState<string | null>(null);
  const [acceptTerms, setAcceptTerms]   = useState(false);
  const [acceptMarketing, setAcceptMarketing] = useState(false);
  const [showCityModal, setShowCityModal] = useState(false);
  const [citySearch, setCitySearch]       = useState("");

  const [otpDigits, setOtpDigits]           = useState(["", "", "", "", "", ""]);
  const [otpError, setOtpError]             = useState("");
  const [devCode, setDevCode]               = useState<string | undefined>();
  const [resendCooldown, setResendCooldown] = useState(0);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const otpRefs     = useRef<(TextInput | null)[]>([]);

  useEffect(() => () => { if (cooldownRef.current) clearInterval(cooldownRef.current); }, []);
  useEffect(() => {
    if (params.mode === "login" || params.mode === "register") {
      setMode(params.mode);
      setStep("form");
    }
  }, [params.mode]);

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
        try {
          await register(name.trim(), email.trim(), password, "", city, avatar ?? undefined);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setStep("phone");
        } catch (err: any) {
          const msg = err?.message ?? "Something went wrong";
          if (msg.toLowerCase().includes("already") || msg.toLowerCase().includes("registered")) {
            setErrors({ email: "This email is already registered" });
          } else {
            setErrors({ email: msg });
          }
        }
      }
    } catch (err: any) {
      setErrors({ email: err?.message ?? "Something went wrong" });
    } finally { setLoading(false); }
  };

  const handleSendOtp = async () => {
    const cleaned = phone.trim();
    if (cleaned.replace(/\D/g, "").length < 8) { setOtpError("Please enter a valid phone number"); return; }
    setLoading(true);
    setOtpError("");
    try {
      const { devCode: dc } = await apiSendOtp(cleaned);
      setDevCode(dc);
      setOtpDigits(["", "", "", "", "", ""]);
      setOtpError("");
      setStep("otp");
      startCooldown();
      setTimeout(() => otpRefs.current[0]?.focus(), 300);
    } catch (err: any) { setOtpError(err?.message ?? "Could not send code"); }
    finally { setLoading(false); }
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
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(tabs)");
    } catch (err: any) {
      setOtpError(err?.message ?? "Incorrect code. Try again.");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally { setLoading(false); }
  };

  const filteredCities = LUXEMBOURG_CITIES_SORTED.filter((c) => c.toLowerCase().includes(citySearch.toLowerCase()));
  const topPad = Platform.OS === "web" ? 24 : insets.top;
  const botPad = Platform.OS === "ios" ? insets.bottom : 16;

  // ── PHONE COLLECTION PAGE ────────────────────────────────────────────────────
  if (step === "phone") {
    const phoneDigits = phone.replace(/\D/g, "").length;
    return (
      <KeyboardAvoidingView style={[st.flex, { backgroundColor: colors.background }]} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <StatusBar barStyle="default" />
        <View style={{ height: topPad }} />

        <ScrollView contentContainerStyle={[st.phoneScroll, { paddingBottom: botPad + 30 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* Phone illustration */}
          <View style={st.phoneIllustration}>
            <View style={[st.phoneDevice, { borderColor: GREEN, backgroundColor: GREEN + "18" }]}>
              <View style={[st.phoneScreen, { backgroundColor: GREEN + "30" }]} />
              <View style={[st.phoneHome, { backgroundColor: GREEN }]} />
              <View style={[st.phoneRingLeft, { borderColor: GREEN }]} />
              <View style={[st.phoneRingRight, { borderColor: GREEN }]} />
            </View>
          </View>

          <Text style={[st.phoneBigTitle, { color: colors.text }]}>
            Verify your phone number to protect your account
          </Text>
          <Text style={[st.phoneSubtitle, { color: colors.mutedForeground }]}>
            We'll send a code to this number.
          </Text>

          {/* Country + phone row */}
          <View style={st.phoneInputRow}>
            <View style={[st.countryBox, { borderColor: colors.border, backgroundColor: colors.background }]}>
              <Text style={[st.countryText, { color: colors.mutedForeground }]}>Country</Text>
              <Text style={[st.countryCode, { color: colors.text }]}>🇱🇺 +352</Text>
            </View>
            <View style={[st.phoneBox, { borderColor: otpError ? "#EF4444" : colors.border, backgroundColor: colors.background, flex: 1 }]}>
              <TextInput
                style={[st.phoneInput, { color: colors.text }]}
                placeholder="Phone number"
                placeholderTextColor={colors.mutedForeground}
                value={phone}
                onChangeText={(v) => { setPhone(v); setOtpError(""); }}
                keyboardType="phone-pad"
                autoFocus
                maxLength={15}
              />
            </View>
          </View>

          {/* Counter */}
          <Text style={[st.phoneCounter, { color: colors.mutedForeground }]}>{phoneDigits}/15</Text>

          {!!otpError && (
            <Text style={{ color: "#EF4444", fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 8, paddingHorizontal: 24 }}>{otpError}</Text>
          )}

          {/* Privacy note */}
          <View style={st.phonePrivacyRow}>
            <Ionicons name="lock-closed-outline" size={16} color={colors.mutedForeground} />
            <Text style={[st.phonePrivacyText, { color: colors.mutedForeground }]}>
              Your number is private and won't be shown in your profile. We only use it to verify your account.
            </Text>
          </View>
        </ScrollView>

        {/* Skip + Verify buttons */}
        <View style={[st.phoneFooter, { paddingBottom: botPad + 12, backgroundColor: colors.background }]}>
          <Pressable onPress={() => router.replace("/(tabs)")}>
            <Text style={[st.skipText, { color: GREEN }]}>Skip for now</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [st.solidBtn, { opacity: pressed || loading ? 0.82 : 1 }]}
            onPress={handleSendOtp}
            disabled={loading}
          >
            <Text style={st.solidBtnText}>{loading ? "Sending…" : "Verify"}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    );
  }

  // ── OTP PAGE ─────────────────────────────────────────────────────────────────
  if (step === "otp") {
    return (
      <KeyboardAvoidingView style={[st.flex, { backgroundColor: colors.background }]} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <StatusBar barStyle="default" />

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

          <Pressable style={({ pressed }) => [st.solidBtn, { opacity: pressed || loading ? 0.82 : 1, alignSelf: "stretch" }]} onPress={handleVerify} disabled={loading}>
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

        <Pressable style={[st.navBtn, { top: topPad + 10, left: 16, position: "absolute" }]} onPress={() => { setStep("phone"); setOtpError(""); }}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
      </KeyboardAvoidingView>
    );
  }

  // ── FORM PAGE ────────────────────────────────────────────────────────────────
  if (step === "form") {
    return (
      <KeyboardAvoidingView
        style={[st.flex, { backgroundColor: colors.background }]}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <StatusBar barStyle="dark-content" />

        {/* Header */}
        <View style={[st.formHeader, { paddingTop: topPad + 6 }]}>
          {mode === "register" ? (
            <Pressable style={st.headerIconBtn} onPress={() => setStep("landing")}>
              <Ionicons name="arrow-back" size={22} color={colors.text} />
            </Pressable>
          ) : (
            <View style={st.headerIconBtn} />
          )}
          <Pressable style={st.headerIconBtn} onPress={() => setStep("landing")}>
            <Ionicons name="close" size={22} color={colors.text} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={[st.formScroll, { paddingBottom: botPad + 110 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Title */}
          <Text style={[st.formTitle, { color: colors.text }]}>
            {mode === "login" ? "Welcome to SELLO!" : "Join SELLO!"}
          </Text>

          {/* Fields */}
          <View style={st.fields}>
            {mode === "register" && (
              <OutlineField
                label="Name and surname"
                value={name}
                onChangeText={(v: string) => { setName(v); setErrors((e) => ({ ...e, name: "" })); }}
                autoCapitalize="words"
                error={errors.name}
                colors={colors}
              />
            )}

            <OutlineField
              label="Email address"
              value={email}
              onChangeText={(v: string) => { setEmail(v); setErrors((e) => ({ ...e, email: "" })); }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              error={errors.email}
              colors={colors}
            />

            {mode === "register" && (
              <Pressable
                style={[st.outlineField, { borderColor: colors.border }]}
                onPress={() => setShowCityModal(true)}
              >
                <Text style={[st.outlineFieldText, { color: colors.text }]}>{city}</Text>
                <Ionicons name="chevron-down" size={16} color={colors.mutedForeground} />
              </Pressable>
            )}

            <View>
              <OutlineField
                label="Password"
                value={password}
                onChangeText={(v: string) => { setPassword(v); setErrors((e) => ({ ...e, password: "" })); }}
                secureTextEntry={!showPass}
                error={errors.password}
                colors={colors}
                right={
                  <Pressable onPress={() => setShowPass(!showPass)} hitSlop={10}>
                    <Ionicons name={showPass ? "eye-off-outline" : "eye-outline"} size={20} color={colors.mutedForeground} />
                  </Pressable>
                }
              />
              <Text style={[st.fieldHint, { color: colors.mutedForeground }]}>
                {mode === "register" ? "Password must have at least 6 characters." : ""}
              </Text>
            </View>
          </View>

          {/* Register checkboxes */}
          {mode === "register" && (
            <View style={st.checkboxGroup}>
              <Pressable style={st.checkboxRow} onPress={() => setAcceptMarketing(!acceptMarketing)}>
                <View style={[st.checkbox, { borderColor: acceptMarketing ? GREEN : colors.border, backgroundColor: acceptMarketing ? GREEN : "transparent" }]}>
                  {acceptMarketing && <Ionicons name="checkmark" size={12} color="#fff" />}
                </View>
                <Text style={[st.checkboxText, { color: colors.text }]}>
                  I want to receive communications about SELLO news and promotions.
                </Text>
              </Pressable>

              <View style={st.checkboxRow}>
                <Pressable onPress={() => setAcceptTerms(!acceptTerms)}>
                  <View style={[st.checkbox, { borderColor: acceptTerms ? GREEN : colors.border, backgroundColor: acceptTerms ? GREEN : "transparent" }]}>
                    {acceptTerms && <Ionicons name="checkmark" size={12} color="#fff" />}
                  </View>
                </Pressable>
                <Text style={[st.checkboxText, { color: colors.text }]}>
                  {"I have read and accept SELLO's "}
                  <Text
                    style={{ color: GREEN, fontFamily: "Inter_600SemiBold" }}
                    onPress={(e) => { e.stopPropagation?.(); router.push("/terms" as any); }}
                  >Terms of use</Text>
                  {" and "}
                  <Text
                    style={{ color: GREEN, fontFamily: "Inter_600SemiBold" }}
                    onPress={(e) => { e.stopPropagation?.(); router.push("/privacy" as any); }}
                  >Privacy policy</Text>
                  {"."}
                </Text>
              </View>
            </View>
          )}

          {/* Forgot password */}
          {mode === "login" && (
            <View style={st.forgotRow}>
              <Text style={[st.forgotText, { color: GREEN }]}>Forgotten your password?</Text>
            </View>
          )}
        </ScrollView>

        {/* Pinned bottom button */}
        <View style={[st.submitBar, { paddingBottom: botPad + 12, backgroundColor: colors.background }]}>
          <Pressable
            style={({ pressed }) => [st.solidBtn, { opacity: pressed || loading ? 0.82 : 1 }]}
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text style={st.solidBtnText}>
              {loading ? "Please wait…" : mode === "login" ? "Access SELLO" : "Create an account"}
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

  // ── LANDING PAGE ─────────────────────────────────────────────────────────────
  const MOSAIC_H = H * 0.44;

  return (
    <View style={[st.flex, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="default" />

      <View style={[st.mosaic, { height: MOSAIC_H }]}>
        {HERO_IMAGES.map((item) => (
          <View key={item.src} style={[st.heroCard, st[item.style]]}>
            <Image source={{ uri: item.src }} style={st.heroImage} resizeMode="cover" />
          </View>
        ))}
      </View>

      <View style={[st.landingBottom, { paddingBottom: botPad + 20 }]}>
        <View style={{ gap: 2 }}>
          <Text style={[st.headBlack, { color: colors.text }]}>Sign up or log in.</Text>
          <Text style={st.headGreen}>We're waiting for you!</Text>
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
      </View>
    </View>
  );
}

// ── Outlined input field ───────────────────────────────────────────────────────
function OutlineField({ label, value, onChangeText, keyboardType, autoCapitalize, autoCorrect, secureTextEntry, error, colors, right }: any) {
  const anim = useRef(new Animated.Value(0)).current;
  const onFocus = () => Animated.timing(anim, { toValue: 1, duration: 150, useNativeDriver: false }).start();
  const onBlur  = () => Animated.timing(anim, { toValue: 0, duration: 150, useNativeDriver: false }).start();
  const borderColor = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [error ? "#EF4444" : colors.border, error ? "#EF4444" : GREEN],
  });

  return (
    <View style={{ gap: 4 }}>
      <Animated.View style={[st.outlineField, { borderColor }]}>
        <TextInput
          style={[st.outlineInput, { color: colors.text }]}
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
      {!!error && (
        <Text style={{ color: "#EF4444", fontSize: 12, fontFamily: "Inter_400Regular", marginLeft: 4 }}>
          {error}
        </Text>
      )}
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const st = StyleSheet.create({
  flex: { flex: 1 },
  navBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },

  // ── Form header
  formHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 4,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },

  // ── Form scroll
  formScroll: {
    paddingHorizontal: 24,
    paddingTop: 20,
    gap: 28,
  },
  formTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    lineHeight: 36,
  },
  fields: { gap: 16 },

  // ── Outlined field
  outlineField: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 10,
  },
  outlineFieldText: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  outlineInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  fieldHint: { fontSize: 12, fontFamily: "Inter_400Regular", marginLeft: 4, marginTop: 4 },

  // ── Checkboxes
  checkboxGroup: { gap: 16 },
  checkboxRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
    flexShrink: 0,
  },
  checkboxText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },

  // ── Forgot password
  forgotRow: { alignItems: "center", paddingTop: 8 },
  forgotText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  // ── Submit bar
  solidBtn: { borderRadius: 50, backgroundColor: GREEN, paddingVertical: 17, alignItems: "center" },
  solidBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: DARK },
  submitBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 12,
  },

  // ── OTP
  centerScroll: { paddingHorizontal: 28, gap: 20, alignItems: "center" },
  otpIcon: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  bigTitle: { fontSize: 22, fontFamily: "Inter_700Bold", textAlign: "center" },
  subText: { fontSize: 15, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  otpRow: { flexDirection: "row", gap: 10 },
  otpBox: { width: 46, height: 56, borderWidth: 2, borderRadius: 12, fontSize: 22, fontFamily: "Inter_700Bold" },
  devBanner: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 10, padding: 12, width: "100%" },
  resendRow: { flexDirection: "row", gap: 6, alignItems: "center" },
  mutedText: { fontSize: 13, fontFamily: "Inter_400Regular" },

  // ── Mosaic / Landing
  mosaic: { width: "100%", overflow: "hidden" },
  heroCard: { position: "absolute", overflow: "hidden", borderRadius: 18, backgroundColor: "#FFFFFF", padding: 4 },
  heroTopLeft:    { width: W * 0.33, height: H * 0.19, top: 14, left: -10 },
  heroTopCenter:  { width: W * 0.29, height: H * 0.19, top: 7,  left: W * 0.355 },
  heroTopRight:   { width: W * 0.35, height: H * 0.19, top: 16, right: -10 },
  heroBottomLeft: { width: W * 0.49, height: H * 0.18, top: H * 0.255, left: -6 },
  heroBottomRight:{ width: W * 0.42, height: H * 0.18, top: H * 0.255, right: 10 },
  heroImage: { width: "100%", height: "100%", borderRadius: 14 },
  landingBottom: { flex: 1, paddingHorizontal: 28, paddingTop: 4, gap: 24, justifyContent: "center" },
  headBlack: { fontSize: 28, fontFamily: "Inter_700Bold", lineHeight: 36 },
  headGreen: { fontSize: 28, fontFamily: "Inter_700Bold", color: GREEN, lineHeight: 36 },
  outlineBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, borderRadius: 50, paddingVertical: 16, borderWidth: 1.5,
  },
  outlineBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },

  // ── City modal
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 20, borderBottomWidth: StyleSheet.hairlineWidth },
  citySearch: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  cityInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  cityRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },

  // ── Phone step
  phoneScroll: {
    paddingHorizontal: 24,
    paddingTop: 32,
    gap: 20,
  },
  phoneIllustration: {
    alignItems: "center",
    marginBottom: 8,
  },
  phoneDevice: {
    width: 72,
    height: 110,
    borderRadius: 14,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 10,
    position: "relative",
  },
  phoneScreen: {
    position: "absolute",
    top: 14,
    left: 8,
    right: 8,
    bottom: 28,
    borderRadius: 6,
  },
  phoneHome: {
    width: 18,
    height: 18,
    borderRadius: 9,
    opacity: 0.8,
  },
  phoneRingLeft: {
    position: "absolute",
    left: -20,
    top: "30%",
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2.5,
    opacity: 0.6,
  },
  phoneRingRight: {
    position: "absolute",
    right: -20,
    top: "30%",
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2.5,
    opacity: 0.6,
  },
  phoneBigTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    lineHeight: 30,
    textAlign: "left",
  },
  phoneSubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 21,
  },
  phoneInputRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  countryBox: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 14,
    alignItems: "flex-start",
    justifyContent: "center",
    gap: 2,
    minWidth: 110,
  },
  countryText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  countryCode: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  phoneBox: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    justifyContent: "center",
  },
  phoneInput: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  phoneCounter: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "right",
    marginTop: -12,
  },
  phonePrivacyRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 4,
  },
  phonePrivacyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 19,
    flex: 1,
  },
  phoneFooter: {
    paddingHorizontal: 24,
    paddingTop: 12,
    gap: 12,
  },
  skipText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
  },
});
