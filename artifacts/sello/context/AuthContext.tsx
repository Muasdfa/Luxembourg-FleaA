import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { apiRegister, apiLogin, apiUpdateProfile, apiSubmitVerification, apiGetProfile } from "@/lib/api";

export type VerificationStatus = "none" | "pending" | "approved" | "rejected";

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  avatar?: string;
  verificationStatus: VerificationStatus;
  verificationIdImage?: string;
  verificationSelfieImage?: string;
  isAdmin: boolean;
  createdAt: string;
  notifPush: boolean;
  notifEmail: boolean;
  notifMessages: boolean;
  notifOffers: boolean;
  notifNewListings: boolean;
  xp: number;
  totalSales: number;
};

type AuthContextType = {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string, phone: string, city?: string, avatar?: string) => Promise<boolean>;
  logout: () => void;
  deleteAccount: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
  updateVerificationStatus: (status: VerificationStatus, idImage?: string, selfieImage?: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function toUser(raw: any): User {
  return {
    notifPush: true,
    notifEmail: true,
    notifMessages: true,
    notifOffers: true,
    notifNewListings: false,
    city: "Luxembourg City",
    phone: "",
    xp: 0,
    totalSales: 0,
    ...raw,
    verificationStatus: raw.verificationStatus ?? "none",
    isAdmin: raw.isAdmin ?? false,
    createdAt: raw.createdAt ? new Date(raw.createdAt).toISOString() : new Date().toISOString(),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem("sello_user").then(async (stored) => {
      let cachedUser: User | null = null;
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          // Clear legacy mock-admin sessions (id was hardcoded "admin")
          if (parsed?.id === "admin") {
            AsyncStorage.removeItem("sello_user");
          } else {
            cachedUser = toUser(parsed);
            setUser(cachedUser);
          }
        } catch {
          setUser(null);
        }
      }
      setIsLoading(false);

      // Eagerly fetch latest profile (including avatar) from API right after
      // loading the cached session. This restores the avatar on every reload
      // without waiting for the 30-second polling interval.
      if (cachedUser) {
        try {
          const { user: raw } = await apiGetProfile(cachedUser.id);
          setUser((prev) => {
            if (!prev) return prev;
            return toUser({ ...prev, ...raw });
          });
        } catch {
          // silently keep cached data — network may be unavailable
        }
      }
    });
  }, []);

  const saveSession = async (u: User) => {
    setUser(u);
    // Strip avatar (can be large base64) before persisting to avoid quota errors.
    // Avatar is always fetched fresh from the API on startup.
    const { avatar: _av, ...forStorage } = u;
    try {
      await AsyncStorage.setItem("sello_user", JSON.stringify(forStorage));
    } catch {
      // If storage quota still exceeded, silently ignore — in-memory state is correct.
    }
  };

  // Poll the DB every 30 s to keep verificationStatus (and other fields) in sync.
  // This ensures the verified badge appears as soon as admin approves.
  useEffect(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (!user || user.isAdmin) return;

    const doRefresh = async () => {
      try {
        const { user: raw } = await apiGetProfile(user.id);
        setUser((prev) => {
          if (!prev) return prev;
          const next = toUser({ ...prev, ...raw });
          AsyncStorage.setItem("sello_user", JSON.stringify(next));
          return next;
        });
      } catch {
        // silently keep cached data
      }
    };

    pollRef.current = setInterval(doRefresh, 30_000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [user?.id]);

  const MOCK_ADMIN_EMAIL = "admin@sello.lu";
  const MOCK_ADMIN_PASSWORD = "Mumuaz1++";

  const login = async (email: string, password: string): Promise<boolean> => {
    // Mock admin bypass — no DB required
    if (email.toLowerCase() === MOCK_ADMIN_EMAIL && password === MOCK_ADMIN_PASSWORD) {
      await saveSession(toUser({
        id: "admin",
        name: "Admin",
        email: MOCK_ADMIN_EMAIL,
        phone: "",
        city: "Luxembourg City",
        avatar: undefined,
        verificationStatus: "approved",
        isAdmin: true,
        createdAt: new Date().toISOString(),
      }));
      return true;
    }
    try {
      const { user: raw } = await apiLogin(email, password);
      await saveSession(toUser(raw));
      return true;
    } catch {
      return false;
    }
  };

  const register = async (
    name: string, email: string, password: string,
    phone: string, city: string = "Luxembourg City", avatar?: string,
  ): Promise<boolean> => {
    // Prevent hijacking the admin account via registration
    if (email.toLowerCase() === "admin@sello.lu") return false;
    try {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const { user: raw } = await apiRegister({ id, name, email, password, phone, city, avatar });
      await saveSession(toUser(raw));
      return true;
    } catch (err: any) {
      if (err?.message?.includes("already")) return false;
      return false;
    }
  };

  const logout = async () => {
    if (pollRef.current) clearInterval(pollRef.current);
    setUser(null);
    await AsyncStorage.removeItem("sello_user");
  };

  const deleteAccount = async () => {
    if (!user || user.isAdmin) return;
    if (pollRef.current) clearInterval(pollRef.current);
    setUser(null);
    await AsyncStorage.removeItem("sello_user");
  };

  const updateProfile = async (data: Partial<User>) => {
    if (!user) return;
    const updated = { ...user, ...data };
    try {
      const { user: raw } = await apiUpdateProfile(user.id, data);
      await saveSession(toUser({ ...updated, ...raw }));
      return;
    } catch {
      // fall through to local-only update
    }
    await saveSession(updated);
  };

  const refreshProfile = async () => {
    if (!user || user.isAdmin) return;
    try {
      const { user: raw } = await apiGetProfile(user.id);
      await saveSession(toUser({ ...user, ...raw }));
    } catch {
      // silently fail — keep existing cached data
    }
  };

  const updateVerificationStatus = async (
    status: VerificationStatus,
    idImage?: string,
    selfieImage?: string,
  ) => {
    if (!user) return;
    try {
      if (status === "pending" && (idImage || selfieImage)) {
        const { user: raw } = await apiSubmitVerification(user.id, idImage ?? null, selfieImage ?? null);
        await saveSession(toUser({ ...user, ...raw }));
      } else {
        await updateProfile({
          verificationStatus: status,
          ...(idImage !== undefined && { verificationIdImage: idImage }),
          ...(selfieImage !== undefined && { verificationSelfieImage: selfieImage }),
        });
      }
    } catch {
      await updateProfile({
        verificationStatus: status,
        ...(idImage !== undefined && { verificationIdImage: idImage }),
        ...(selfieImage !== undefined && { verificationSelfieImage: selfieImage }),
      });
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, deleteAccount, updateProfile, updateVerificationStatus, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
