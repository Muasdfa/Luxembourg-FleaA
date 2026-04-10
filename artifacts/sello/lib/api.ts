import * as FileSystem from "expo-file-system";
import { Platform } from "react-native";

const BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
    ...options,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? "Request failed");
  return json as T;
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

export async function apiGetVerifications() {
  return request<{ users: any[] }>("/admin/verifications");
}

export async function apiUpdateVerification(userId: string, status: "approved" | "rejected") {
  return request<{ user: any }>(`/admin/verifications/${userId}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}
