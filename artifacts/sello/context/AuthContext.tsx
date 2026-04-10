import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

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
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const MOCK_ADMIN: User = {
  id: "admin",
  name: "Admin",
  email: "admin@sello.lu",
  phone: "+352 000 000",
  city: "Luxembourg City",
  verificationStatus: "approved",
  isAdmin: true,
  createdAt: new Date().toISOString(),
  notifPush: true,
  notifEmail: true,
  notifMessages: true,
  notifOffers: true,
  notifNewListings: false,
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem("sello_user").then((stored) => {
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          // Migrate old users without notification prefs
          const migrated: User = {
            notifPush: true,
            notifEmail: true,
            notifMessages: true,
            notifOffers: true,
            notifNewListings: false,
            city: "Luxembourg City",
            ...parsed,
          };
          setUser(migrated);
        } catch {
          setUser(null);
        }
      }
      setIsLoading(false);
    });
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    if (email.toLowerCase() === "admin@sello.lu") {
      setUser(MOCK_ADMIN);
      await AsyncStorage.setItem("sello_user", JSON.stringify(MOCK_ADMIN));
      return true;
    }
    const stored = await AsyncStorage.getItem(`sello_account_${email.toLowerCase()}`);
    if (stored) {
      const account = JSON.parse(stored);
      if (account.password === password) {
        const u: User = {
          notifPush: true,
          notifEmail: true,
          notifMessages: true,
          notifOffers: true,
          notifNewListings: false,
          ...account.user,
        };
        setUser(u);
        await AsyncStorage.setItem("sello_user", JSON.stringify(u));
        return true;
      }
    }
    return false;
  };

  const register = async (name: string, email: string, password: string, phone: string, city: string = "Luxembourg City", avatar?: string): Promise<boolean> => {
    const key = `sello_account_${email.toLowerCase()}`;
    const existing = await AsyncStorage.getItem(key);
    if (existing) return false;

    const newUser: User = {
      id: Date.now().toString(),
      name,
      email: email.toLowerCase(),
      phone,
      city,
      avatar,
      verificationStatus: "none",
      isAdmin: false,
      createdAt: new Date().toISOString(),
      notifPush: true,
      notifEmail: true,
      notifMessages: true,
      notifOffers: true,
      notifNewListings: false,
    };
    await AsyncStorage.setItem(key, JSON.stringify({ user: newUser, password }));
    setUser(newUser);
    await AsyncStorage.setItem("sello_user", JSON.stringify(newUser));
    return true;
  };

  const logout = async () => {
    setUser(null);
    await AsyncStorage.removeItem("sello_user");
  };

  const deleteAccount = async () => {
    if (!user) return;
    await AsyncStorage.removeItem(`sello_account_${user.email}`);
    await AsyncStorage.removeItem("sello_user");
    setUser(null);
  };

  const updateProfile = async (data: Partial<User>) => {
    if (!user) return;
    const updated = { ...user, ...data };
    setUser(updated);
    await AsyncStorage.setItem("sello_user", JSON.stringify(updated));
    if (!user.isAdmin) {
      const stored = await AsyncStorage.getItem(`sello_account_${user.email}`);
      if (stored) {
        const account = JSON.parse(stored);
        await AsyncStorage.setItem(`sello_account_${user.email}`, JSON.stringify({ ...account, user: updated }));
      }
    }
  };

  const updateVerificationStatus = async (status: VerificationStatus, idImage?: string, selfieImage?: string) => {
    if (!user) return;
    await updateProfile({
      verificationStatus: status,
      ...(idImage !== undefined && { verificationIdImage: idImage }),
      ...(selfieImage !== undefined && { verificationSelfieImage: selfieImage }),
    });
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, deleteAccount, updateProfile, updateVerificationStatus }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
