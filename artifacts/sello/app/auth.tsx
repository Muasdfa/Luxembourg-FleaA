import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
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
import { useLanguage } from "@/context/LanguageContext";

export default function AuthScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { login, register } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = async () => {
    if (!email || !password) return;
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      if (mode === "login") {
        const ok = await login(email, password);
        if (!ok) {
          Alert.alert("Error", "Invalid credentials. Try admin@sello.lu for demo.");
        } else {
          router.replace("/(tabs)");
        }
      } else {
        if (!name || !phone) {
          Alert.alert("Error", "Please fill all fields.");
          setLoading(false);
          return;
        }
        const ok = await register(name, email, password, phone);
        if (!ok) {
          Alert.alert("Error", "Email already registered.");
        } else {
          router.replace("/(tabs)");
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + 60, paddingBottom: insets.bottom + 40 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={[styles.logo, { backgroundColor: colors.primary }]}>
            <Text style={[styles.logoText, { color: colors.primaryForeground }]}>S</Text>
          </View>
          <Text style={[styles.appName, { color: colors.foreground }]}>SELLO</Text>
          <Text style={[styles.tagline, { color: colors.mutedForeground }]}>
            Luxembourg's Marketplace
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
          <View style={[styles.tabs, { backgroundColor: colors.muted, borderRadius: colors.radius - 4 }]}>
            <Pressable
              style={[
                styles.tab,
                { borderRadius: colors.radius - 6 },
                mode === "login" && { backgroundColor: colors.primary },
              ]}
              onPress={() => setMode("login")}
            >
              <Text style={[styles.tabText, { color: mode === "login" ? colors.primaryForeground : colors.mutedForeground }]}>
                {t.login}
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.tab,
                { borderRadius: colors.radius - 6 },
                mode === "register" && { backgroundColor: colors.primary },
              ]}
              onPress={() => setMode("register")}
            >
              <Text style={[styles.tabText, { color: mode === "register" ? colors.primaryForeground : colors.mutedForeground }]}>
                {t.register}
              </Text>
            </Pressable>
          </View>

          {mode === "register" && (
            <View style={[styles.field, { borderColor: colors.border, borderRadius: colors.radius - 4, backgroundColor: colors.secondary }]}>
              <Ionicons name="person-outline" size={18} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                placeholder={t.name}
                placeholderTextColor={colors.mutedForeground}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            </View>
          )}

          <View style={[styles.field, { borderColor: colors.border, borderRadius: colors.radius - 4, backgroundColor: colors.secondary }]}>
            <Ionicons name="mail-outline" size={18} color={colors.mutedForeground} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              placeholder={t.email}
              placeholderTextColor={colors.mutedForeground}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          {mode === "register" && (
            <View style={[styles.field, { borderColor: colors.border, borderRadius: colors.radius - 4, backgroundColor: colors.secondary }]}>
              <Ionicons name="call-outline" size={18} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                placeholder={t.phone}
                placeholderTextColor={colors.mutedForeground}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
            </View>
          )}

          <View style={[styles.field, { borderColor: colors.border, borderRadius: colors.radius - 4, backgroundColor: colors.secondary }]}>
            <Ionicons name="lock-closed-outline" size={18} color={colors.mutedForeground} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              placeholder={t.password}
              placeholderTextColor={colors.mutedForeground}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPass}
            />
            <Pressable onPress={() => setShowPass(!showPass)}>
              <Ionicons
                name={showPass ? "eye-off-outline" : "eye-outline"}
                size={18}
                color={colors.mutedForeground}
              />
            </Pressable>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.submitBtn,
              { backgroundColor: colors.primary, borderRadius: colors.radius - 4, opacity: pressed || loading ? 0.8 : 1 },
            ]}
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text style={[styles.submitText, { color: colors.primaryForeground }]}>
              {loading ? t.loading : mode === "login" ? t.login : t.createAccount}
            </Text>
          </Pressable>

          {mode === "login" && (
            <View style={styles.hint}>
              <Ionicons name="information-circle-outline" size={14} color={colors.mutedForeground} />
              <Text style={[styles.hintText, { color: colors.mutedForeground }]}>
                Demo: admin@sello.lu | any password
              </Text>
            </View>
          )}
        </View>

        <View style={[styles.flag, { backgroundColor: colors.secondary, borderColor: colors.border, borderRadius: colors.radius }]}>
          <Text style={{ fontSize: 20 }}>🇱🇺</Text>
          <Text style={[styles.flagText, { color: colors.mutedForeground }]}>{t.countryNote}</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 24 },
  header: { alignItems: "center", marginBottom: 32 },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  logoText: { fontSize: 40, fontFamily: "Inter_700Bold" },
  appName: { fontSize: 32, fontFamily: "Inter_700Bold", letterSpacing: 2 },
  tagline: { fontSize: 14, fontFamily: "Inter_400Regular", marginTop: 4 },
  card: { borderWidth: 1, padding: 20, gap: 12 },
  tabs: { flexDirection: "row", padding: 3, marginBottom: 4 },
  tab: { flex: 1, paddingVertical: 8, alignItems: "center" },
  tabText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  field: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  input: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  submitBtn: { paddingVertical: 15, alignItems: "center", marginTop: 4 },
  submitText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  hint: { flexDirection: "row", alignItems: "center", gap: 4, justifyContent: "center" },
  hintText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  flag: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, marginTop: 24, borderWidth: 1 },
  flagText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1 },
});
