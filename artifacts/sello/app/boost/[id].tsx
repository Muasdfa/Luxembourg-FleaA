import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useListings } from "@/context/ListingsContext";
import { useAuth } from "@/context/AuthContext";
import { apiCreateBoostCheckout } from "@/lib/api";

const BOOST_PLANS = [
  {
    id: "basic",
    label: "7 Days",
    price: "€2.99",
    priceNum: 2.99,
    highlight: false,
    desc: "Push to top for 7 days",
    perks: ["Top of search results", "Featured badge", "2× more views"],
  },
  {
    id: "standard",
    label: "14 Days",
    price: "€4.99",
    priceNum: 4.99,
    highlight: true,
    desc: "Best value — 14 days at the top",
    perks: ["Top of search results", "Featured badge", "3× more views", "Homepage spotlight"],
  },
  {
    id: "premium",
    label: "30 Days",
    price: "€7.99",
    priceNum: 7.99,
    highlight: false,
    desc: "Maximum visibility for a full month",
    perks: ["Top of search results", "Featured badge", "5× more views", "Homepage spotlight", "Priority support"],
  },
] as const;

export default function BoostScreen() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getListing, updateListing } = useListings();
  const { user } = useAuth();
  const listing = getListing(id);
  const [selected, setSelected] = useState<"basic" | "standard" | "premium">("standard");
  const [paying, setPaying] = useState(false);

  const selectedPlan = BOOST_PLANS.find((p) => p.id === selected)!;

  const handlePay = async () => {
    if (!user) { router.push("/auth"); return; }
    if (!listing) { Alert.alert("Error", "Listing not found"); return; }
    if (listing.id.startsWith("seed_")) {
      Alert.alert("Demo listing", "You can only boost your own listings.");
      return;
    }
    setPaying(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const { url } = await apiCreateBoostCheckout(listing.id, selected, user.id);
      if (url) {
        if (Platform.OS === "web") {
          window.location.href = url;
        } else {
          await Linking.openURL(url);
        }
      }
    } catch (err: any) {
      Alert.alert("Payment Error", err.message ?? "Could not start checkout. Please try again.");
    } finally {
      setPaying(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: topInset + 8 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.title, { color: colors.foreground }]}>Boost Listing</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Hero */}
        <View style={[styles.hero, { backgroundColor: colors.boost + "12", borderRadius: colors.radius }]}>
          <View style={[styles.heroIcon, { backgroundColor: colors.boost }]}>
            <Ionicons name="rocket-outline" size={32} color={colors.boostForeground} />
          </View>
          <Text style={[styles.heroTitle, { color: colors.foreground }]}>Push Your Listing to the Top</Text>
          <Text style={[styles.heroDesc, { color: colors.mutedForeground }]}>
            Get significantly more views and sell faster. Boosted listings appear at the top of search results and on the homepage.
          </Text>
        </View>

        {listing && (
          <View style={[styles.listingPreview, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <Ionicons name="pricetag-outline" size={18} color={colors.mutedForeground} />
            <View style={styles.listingInfo}>
              <Text style={[styles.listingTitle, { color: colors.foreground }]} numberOfLines={1}>{listing.title}</Text>
              <Text style={[styles.listingPrice, { color: colors.primary }]}>€{listing.price.toFixed(2)}</Text>
            </View>
          </View>
        )}

        <Text style={[styles.plansLabel, { color: colors.mutedForeground }]}>CHOOSE A PLAN</Text>

        {BOOST_PLANS.map((plan) => {
          const isSelected = selected === plan.id;
          return (
            <Pressable
              key={plan.id}
              style={[
                styles.plan,
                {
                  backgroundColor: isSelected ? colors.boost + "10" : colors.card,
                  borderColor: isSelected ? colors.boost : colors.border,
                  borderRadius: colors.radius,
                },
              ]}
              onPress={() => { setSelected(plan.id); Haptics.selectionAsync(); }}
            >
              {plan.highlight && (
                <View style={[styles.popularBadge, { backgroundColor: colors.boost }]}>
                  <Text style={[styles.popularText, { color: colors.boostForeground }]}>MOST POPULAR</Text>
                </View>
              )}
              <View style={styles.planTop}>
                <View style={styles.planLeft}>
                  <Text style={[styles.planLabel, { color: colors.foreground }]}>{plan.label}</Text>
                  <Text style={[styles.planDesc, { color: colors.mutedForeground }]}>{plan.desc}</Text>
                </View>
                <View style={styles.planRight}>
                  <Text style={[styles.planPrice, { color: isSelected ? colors.boost : colors.foreground }]}>{plan.price}</Text>
                  <View style={[
                    styles.planRadio,
                    { borderColor: isSelected ? colors.boost : colors.border },
                  ]}>
                    {isSelected && <View style={[styles.planRadioInner, { backgroundColor: colors.boost }]} />}
                  </View>
                </View>
              </View>
              <View style={[styles.planPerks, { borderTopColor: colors.border }]}>
                {plan.perks.map((p, i) => (
                  <View key={i} style={styles.perk}>
                    <Ionicons name="checkmark-circle" size={14} color={colors.primary} />
                    <Text style={[styles.perkText, { color: colors.foreground }]}>{p}</Text>
                  </View>
                ))}
              </View>
            </Pressable>
          );
        })}

        {/* Stats */}
        <View style={[styles.statsRow, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
          {[
            { num: "3×", label: "More Views" },
            { num: "2×", label: "Faster Sale" },
            { num: "€0", label: "Listing Fee" },
          ].map((s, i) => (
            <React.Fragment key={i}>
              {i > 0 && <View style={[styles.statDiv, { backgroundColor: colors.border }]} />}
              <View style={styles.stat}>
                <Text style={[styles.statNum, { color: colors.primary }]}>{s.num}</Text>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
              </View>
            </React.Fragment>
          ))}
        </View>

        <View style={[styles.notice, { backgroundColor: colors.secondary, borderRadius: colors.radius }]}>
          <Ionicons name="information-circle-outline" size={16} color={colors.mutedForeground} />
          <Text style={[styles.noticeText, { color: colors.mutedForeground }]}>
            Payment is processed securely. Boost activates immediately. Refunds not available after activation.
          </Text>
        </View>
      </ScrollView>

      {/* Bottom CTA */}
      <View style={[styles.cta, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.ctaInfo}>
          <Text style={[styles.ctaLabel, { color: colors.mutedForeground }]}>Selected: {selectedPlan.label}</Text>
          <Text style={[styles.ctaPrice, { color: colors.foreground }]}>{selectedPlan.price}</Text>
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.payBtn,
            { backgroundColor: colors.boost, borderRadius: colors.radius, opacity: pressed || paying ? 0.85 : 1, flex: 1 },
          ]}
          onPress={handlePay}
          disabled={paying}
        >
          <Ionicons name="rocket-outline" size={18} color={colors.boostForeground} />
          <Text style={[styles.payBtnText, { color: colors.boostForeground }]}>
            {paying ? "Processing..." : `Boost for ${selectedPlan.price}`}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, gap: 12 },
  title: { flex: 1, fontSize: 17, fontFamily: "Inter_700Bold", textAlign: "center" },
  content: { padding: 16, gap: 12, paddingBottom: 120 },
  hero: { padding: 20, alignItems: "center", gap: 12 },
  heroIcon: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center" },
  heroTitle: { fontSize: 20, fontFamily: "Inter_700Bold", textAlign: "center" },
  heroDesc: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  listingPreview: { flexDirection: "row", alignItems: "center", padding: 14, borderWidth: 1, gap: 10 },
  listingInfo: { flex: 1 },
  listingTitle: { fontSize: 15, fontFamily: "Inter_500Medium" },
  listingPrice: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  plansLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginTop: 4 },
  plan: { borderWidth: 2, overflow: "hidden" },
  popularBadge: { paddingHorizontal: 10, paddingVertical: 4, alignSelf: "flex-start", marginBottom: -1 },
  popularText: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  planTop: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  planLeft: { flex: 1, gap: 3 },
  planLabel: { fontSize: 17, fontFamily: "Inter_700Bold" },
  planDesc: { fontSize: 12, fontFamily: "Inter_400Regular" },
  planRight: { alignItems: "center", gap: 6 },
  planPrice: { fontSize: 20, fontFamily: "Inter_700Bold" },
  planRadio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  planRadioInner: { width: 10, height: 10, borderRadius: 5 },
  planPerks: { borderTopWidth: 1, padding: 12, gap: 8 },
  perk: { flexDirection: "row", alignItems: "center", gap: 8 },
  perkText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  statsRow: { flexDirection: "row", padding: 16, borderWidth: 1 },
  stat: { flex: 1, alignItems: "center", gap: 3 },
  statNum: { fontSize: 22, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  statDiv: { width: 1 },
  notice: { flexDirection: "row", alignItems: "flex-start", gap: 8, padding: 12 },
  noticeText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  cta: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1, gap: 12 },
  ctaInfo: { gap: 2 },
  ctaLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  ctaPrice: { fontSize: 18, fontFamily: "Inter_700Bold" },
  payBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 16, gap: 8 },
  payBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
