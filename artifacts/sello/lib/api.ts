import * as FileSystem from "expo-file-system";
import { Platform } from "react-native";

const BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

export async function apiAskSupport(question: string, history: { role: string; content: string }[] = []) {
  return request<{ answer: string }>("/support/ask", {
    method: "POST",
    body: JSON.stringify({ question, history }),
  });
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
    ...options,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? "Request failed");
  return json as T;
}

// ── Auth ────────────────────────────────────────────────────────────────────

export async function apiSendOtp(phone: string) {
  return request<{ sent: boolean; devCode?: string }>("/auth/send-otp", {
    method: "POST",
    body: JSON.stringify({ phone }),
  });
}

export async function apiVerifyOtp(phone: string, code: string) {
  return request<{ verified: boolean }>("/auth/verify-otp", {
    method: "POST",
    body: JSON.stringify({ phone, code }),
  });
}

export async function apiRegister(payload: {
  id: string; name: string; email: string; password: string;
  phone: string; city?: string; avatar?: string;
}) {
  return request<{ user: any }>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function apiLogin(email: string, password: string) {
  return request<{ user: any }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function apiUpdateProfile(userId: string, data: Record<string, any>) {
  return request<{ user: any }>("/auth/profile", {
    method: "PATCH",
    body: JSON.stringify({ userId, ...data }),
  });
}

export async function apiSubmitVerification(
  userId: string,
  idImageUri: string | null,
  selfieImageUri: string | null,
) {
  const toBase64 = async (uri: string | null): Promise<string | null> => {
    if (!uri) return null;
    if (uri.startsWith("data:")) return uri;
    if (Platform.OS === "web") return uri;
    try {
      const b64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
      return `data:image/jpeg;base64,${b64}`;
    } catch {
      return uri;
    }
  };
  const [idImage, selfieImage] = await Promise.all([toBase64(idImageUri), toBase64(selfieImageUri)]);
  return request<{ user: any }>("/auth/verification", {
    method: "POST",
    body: JSON.stringify({ userId, verificationIdImage: idImage, verificationSelfieImage: selfieImage }),
  });
}

export async function apiGetProfile(userId: string) {
  return request<{ user: any }>(`/auth/profile/${userId}`);
}

export async function apiGetVerifications() {
  return request<{ users: any[] }>("/admin/verifications");
}

export async function apiUpdateVerification(userId: string, status: "approved" | "rejected") {
  return request<{ user: any }>(`/admin/verifications/${userId}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function apiDeleteVerification(userId: string) {
  return request<{ ok: boolean }>(`/admin/verifications/${userId}`, {
    method: "DELETE",
  });
}

// ── Listings ────────────────────────────────────────────────────────────────

async function uriToBase64(uri: string): Promise<string> {
  if (uri.startsWith("data:")) return uri;
  if (uri.startsWith("http") && !uri.startsWith("blob:")) return uri;

  if (Platform.OS === "web") {
    // blob: URIs from the image picker are session-specific — convert to base64
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch {
      return uri;
    }
  }

  try {
    const b64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
    return `data:image/jpeg;base64,${b64}`;
  } catch {
    return uri;
  }
}

export async function apiGetListings() {
  return request<{ listings: any[] }>("/listings");
}

export async function apiCreateListing(listing: any) {
  const images: string[] = await Promise.all(
    (listing.images ?? []).map((uri: string) => uriToBase64(uri))
  );
  return request<{ listing: any }>("/listings", {
    method: "POST",
    body: JSON.stringify({ ...listing, images }),
  });
}

export async function apiUpdateListing(id: string, data: Partial<any>) {
  const images = data.images
    ? await Promise.all(data.images.map((uri: string) => uriToBase64(uri)))
    : undefined;
  return request<{ listing: any }>(`/listings/${id}`, {
    method: "PATCH",
    body: JSON.stringify(images !== undefined ? { ...data, images } : data),
  });
}

export async function apiDeleteListing(id: string) {
  return request<{ success: boolean }>(`/listings/${id}`, { method: "DELETE" });
}

export async function apiBoostListing(id: string, days: number) {
  return request<{ listing: any }>(`/listings/${id}/boost`, {
    method: "PATCH",
    body: JSON.stringify({ days }),
  });
}

export async function apiUpdateListingStatus(id: string, status: "active" | "reserved" | "sold") {
  return request<{ listing: any }>(`/listings/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function apiCloneListing(id: string, sellerId: string) {
  return request<{ listing: any }>(`/listings/${id}/clone`, {
    method: "POST",
    body: JSON.stringify({ sellerId }),
  });
}

export async function apiRepostListing(id: string) {
  return request<{ listing: any }>(`/listings/${id}/repost`, {
    method: "PATCH",
    body: JSON.stringify({}),
  });
}

export async function apiIncrementChats(id: string) {
  return request<{ ok: boolean }>(`/listings/${id}/increment-chats`, {
    method: "PATCH",
    body: JSON.stringify({}),
  }).catch(() => ({ ok: true }));
}

export async function apiUpdateListingsBulk(ids: string[], action: "delete" | "sold" | "active" | "repost", extra?: any) {
  return Promise.all(ids.map(async (id) => {
    if (action === "delete") return apiDeleteListing(id);
    if (action === "sold") return apiUpdateListingStatus(id, "sold");
    if (action === "active") return apiUpdateListingStatus(id, "active");
    if (action === "repost") return apiRepostListing(id);
  }));
}

// ── Chat ─────────────────────────────────────────────────────────────────────

export async function apiGetConversations(userId: string) {
  return request<{ conversations: any[] }>(`/chat/conversations?userId=${encodeURIComponent(userId)}`);
}

export async function apiCreateConversation(payload: {
  id: string; listingId: string; listingTitle: string; listingPrice: number;
  buyerId: string; buyerName: string; sellerId: string; sellerName: string;
}) {
  return request<{ conversation: any }>("/chat/conversations", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function apiGetMessages(conversationId: string) {
  return request<{ messages: any[] }>(`/chat/conversations/${conversationId}/messages`);
}

export async function apiSendMessage(conversationId: string, payload: {
  senderId: string; senderName: string; text: string; type?: string; offerAmount?: number; imageUrl?: string;
}) {
  return request<{ message: any }>(`/chat/conversations/${conversationId}/messages`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function apiUpdateOfferStatus(messageId: string, offerStatus: "accepted" | "declined") {
  return request<{ ok: boolean }>(`/chat/messages/${messageId}`, {
    method: "PATCH",
    body: JSON.stringify({ offerStatus }),
  });
}

export async function apiDeleteConversation(conversationId: string) {
  return request<{ ok: boolean }>(`/chat/conversations/${conversationId}`, { method: "DELETE" });
}

// ── Reviews ──────────────────────────────────────────────────────────────────

export async function apiGetReviews(sellerId: string) {
  return request<{ reviews: any[] }>(`/reviews/${sellerId}`);
}

export async function apiCreateReview(payload: {
  id: string;
  sellerId: string;
  reviewerId: string;
  reviewerName: string;
  rating: number;
  comment: string;
}) {
  return request<{ review: any }>("/reviews", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// ── Stripe ───────────────────────────────────────────────────────────────────

export async function apiCreateBoostCheckout(listingId: string, priceKey: "basic" | "standard" | "premium", userId: string) {
  return request<{ url: string }>("/stripe/boost-checkout", {
    method: "POST",
    body: JSON.stringify({ listingId, priceKey, userId }),
  });
}

// ── Admin scam flags ─────────────────────────────────────────────────────────

export async function apiGetScamFlags() {
  return request<{ flags: any[] }>("/admin/scam-flags");
}

export async function apiDismissScamFlag(listingId: string) {
  return request<{ ok: boolean }>(`/admin/scam-flags/${listingId}/dismiss`, { method: "PATCH" });
}

export async function apiBanUser(userId: string) {
  return request<{ ok: boolean }>(`/admin/ban-user/${userId}`, { method: "POST" });
}

export async function apiUnbanUser(userId: string) {
  return request<{ ok: boolean }>(`/admin/unban-user/${userId}`, { method: "POST" });
}

// ── AI Pricing ───────────────────────────────────────────────────────────────

export async function apiSuggestPrice(title: string, condition: string, category: string) {
  return request<{ sellFast: number; balanced: number; maxProfit: number }>("/pricing/suggest", {
    method: "POST",
    body: JSON.stringify({ title, condition, category }),
  });
}
