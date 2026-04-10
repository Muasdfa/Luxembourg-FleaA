import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

export type VerificationStatus = "none" | "pending" | "approved" | "rejected";

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  verificationStatus: VerificationStatus;
  isAdmin: boolean;
  createdAt: string;
};

type AuthContextType = {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string, phone: string) => Promise<boolean>;
  logout: () => void;
  updateProfile: (data: Partial<User>) => void;
  updateVerificationStatus: (status: VerificationStatus) => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const MOCK_ADMIN: User = {
  id: "admin",
  name: "Admin",
  email: "admin@sello.lu",
  phone: "+352 000 000",
  verificationStatus: "approved",
  isAdmin: true,
  createdAt: new Date().toISOString(),
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem("sello_user").then((stored) => {
      if (stored) {
        try {
          setUser(JSON.parse(stored));
        } catch {
          setUser(null);
        }
      }
      setIsLoading(false);
    });
  }, []);

  const saveUser = async (u: User | null) => {
    setUser(u);
    if (u) {
      await AsyncStorage.setItem("sello_user", JSON.stringify(u));
    } else {
      await AsyncStorage.removeItem("sello_user");
    }
  };

  const login = async (email: string, _password: string): Promise<boolean> => {
    if (email === "admin@sello.lu") {
      await saveUser(MOCK_ADMIN);
      return true;
    }
    const stored = await AsyncStorage.getItem(`sello_account_${email}`);
    if (stored) {
      const account = JSON.parse(stored);
      await saveUser(account);
      return true;
    }
    return false;
  };

  const register = async (name: string, email: string, _password: string, phone: string): Promise<boolean> => {
    const existing = await AsyncStorage.getItem(`sello_account_${email}`);
    if (existing) return false;
    const newUser: User = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      name,
      email,
      phone,
      verificationStatus: "none",
      isAdmin: false,
      createdAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(`sello_account_${email}`, JSON.stringify(newUser));
    await saveUser(newUser);
    return true;
  };

  const logout = async () => {
    await saveUser(null);
  };

  const updateProfile = async (data: Partial<User>) => {
    if (!user) return;
    const updated = { ...user, ...data };
    await AsyncStorage.setItem(`sello_account_${updated.email}`, JSON.stringify(updated));
    await saveUser(updated);
  };

  const updateVerificationStatus = async (status: VerificationStatus) => {
    if (!user) return;
    const updated = { ...user, verificationStatus: status };
    await AsyncStorage.setItem(`sello_account_${updated.email}`, JSON.stringify(updated));
    await saveUser(updated);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, updateProfile, updateVerificationStatus }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
