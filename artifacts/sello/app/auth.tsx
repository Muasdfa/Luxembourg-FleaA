import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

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
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (mode === "register" && !name.trim()) e.name = "Name is required";
    if (!email.trim() || !email.includes("@")) e.email = "Valid email required";
    if (mode === "register" && !phone.trim()) e.phone = "Phone number is required";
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
        const ok = await register(name.trim(), email.trim(), password, phone.trim());
        if (!ok) {
          setErrors({ email: "This email is already registered" });
        } else {
          router.replace("/(tabs)");
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = (err?: string) => [
    styles.field,
    {
      borderColor: err ? colors.destructive : colors.border,
      backgroundColor: colors.inputBackground,
      borderRadius: 10,
    },
  ];

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Pressable
        style={[styles.closeBtn, { top: (Platform.OS === "web" ? 24 : insets.top) + 8 }]}
        onPress={() => router.canGoBack() ? router.back() : router.replace("/(tabs)")}
      >
        <Ionicons name="close" size={22} color={colors.foreground} />
      </Pressable>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: (Platform.OS === "web" ? 24 : insets.top) + 60, paddingBottom: insets.bottom + 40 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.logo, { backgroundColor: colors.primary }]}>
            <Text style={[styles.logoText, { color: colors.primaryForeground }]}>S</Text>
          </View>
          <Text style={[styles.appName, { color: colors.foreground }]}>SELLO</Text>
          <Text style={[styles.tagline, { color: colors.mutedForeground }]}>Luxembourg's Marketplace 🇱🇺</Text>
        </View>

        {/* Tab switcher */}
        <View style={[styles.tabRow, { backgroundColor: colors.secondary, borderRadius: 12 }]}>
          {(["login", "register"] as const).map((m) => (
            <Pressable
              key={m}
              style={[
                styles.tab,
                { borderRadius: 10 },
                mode === m && { backgroundColor: colors.card, shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
              ]}
              onPress={() => { setMode(m); setErrors({}); }}
            >
              <Text style={[styles.tabText, { color: mode === m ? colors.foreground : colors.mutedForeground }]}>
                {m === "login" ? "Log In" : "Sign Up"}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Form */}
        <View style={styles.form}>
          {mode === "register" && (
            <View>
              <View style={inputStyle(errors.name)}>
                <Ionicons name="person-outline" size={18} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.input, { color: colors.foreground }]}
                  placeholder="Full name"
                  placeholderTextColor={colors.mutedForeground}
                  value={name}
                  onChangeText={(t) => { setName(t); setErrors((e) => ({ ...e, name: "" })); }}
                  autoCapitalize="words"
                />
              </View>
              {!!errors.name && <Text style={[styles.errText, { color: colors.destructive }]}>{errors.name}</Text>}
            </View>
          )}

          <View>
            <View style={inputStyle(errors.email)}>
              <Ionicons name="mail-outline" size={18} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                placeholder="Email address"
                placeholderTextColor={colors.mutedForeground}
                value={email}
                onChangeText={(t) => { setEmail(t); setErrors((e) => ({ ...e, email: "" })); }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            {!!errors.email && <Text style={[styles.errText, { color: colors.destructive }]}>{errors.email}</Text>}
          </View>

          {mode === "register" && (
            <View>
              <View style={inputStyle(errors.phone)}>
                <Ionicons name="call-outline" size={18} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.input, { color: colors.foreground }]}
                  placeholder="+352 ..."
                  placeholderTextColor={colors.mutedForeground}
                  value={phone}
                  onChangeText={(t) => { setPhone(t); setErrors((e) => ({ ...e, phone: "" })); }}
                  keyboardType="phone-pad"
                />
              </View>
              {!!errors.phone && <Text style={[styles.errText, { color: colors.destructive }]}>{errors.phone}</Text>}
            </View>
          )}

          <View>
            <View style={inputStyle(errors.password)}>
              <Ionicons name="lock-closed-outline" size={18} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                placeholder={mode === "register" ? "Password (min. 6 chars)" : "Password"}
                placeholderTextColor={colors.mutedForeground}
                value={password}
                onChangeText={(t) => { setPassword(t); setErrors((e) => ({ ...e, password: "" })); }}
                secureTextEntry={!showPass}
              />
              <Pressable onPress={() => setShowPass(!showPass)} hitSlop={8}>
                <Ionicons
                  name={showPass ? "eye-off-outline" : "eye-outline"}
                  size={18}
                  color={colors.mutedForeground}
                />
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
              {loading ? "Please wait..." : mode === "login" ? "Log In" : "Create Account"}
            </Text>
          </Pressable>

          {mode === "login" && (
            <Pressable style={styles.forgotRow}>
              <Text style={[styles.forgotText, { color: colors.primary }]}>Forgot password?</Text>
            </Pressable>
          )}

          {mode === "login" && (
            <View style={[styles.demo, { backgroundColor: colors.secondary, borderRadius: 10 }]}>
              <Ionicons name="information-circle-outline" size={14} color={colors.mutedForeground} />
              <Text style={[styles.demoText, { color: colors.mutedForeground }]}>
                Demo admin: admin@sello.lu — any password
              </Text>
            </View>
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  closeBtn: { position: "absolute", left: 16, zIndex: 10, width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  scroll: { paddingHorizontal: 24, gap: 20 },
  header: { alignItems: "center", gap: 6 },
  logo: { width: 68, height: 68, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  logoText: { fontSize: 36, fontFamily: "Inter_700Bold" },
  appName: { fontSize: 28, fontFamily: "Inter_700Bold", letterSpacing: 3 },
  tagline: { fontSize: 13, fontFamily: "Inter_400Regular" },
  tabRow: { flexDirection: "row", padding: 4, gap: 0 },
  tab: { flex: 1, paddingVertical: 10, alignItems: "center" },
  tabText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  form: { gap: 10 },
  field: { flexDirection: "row", alignItems: "center", borderWidth: 1.5, paddingHorizontal: 14, paddingVertical: 13, gap: 10 },
  input: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  errText: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 4, marginLeft: 4 },
  submitBtn: { paddingVertical: 16, alignItems: "center", marginTop: 4 },
  submitText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  forgotRow: { alignItems: "flex-end" },
  forgotText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  demo: { flexDirection: "row", alignItems: "center", gap: 6, padding: 10 },
  demoText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingTop: 4 },
  switchText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  switchLink: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
