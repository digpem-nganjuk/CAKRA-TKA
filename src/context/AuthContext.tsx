import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, getStoredSession, saveStoredSession } from "../lib/api";
import { DEMO_LEMBAGA_USER, DEMO_PENGAWAS_USER, demoStore } from "../lib/demoStore";
import type { AuthUser, UserRole } from "../types";

interface AuthContextValue {
  user: AuthUser | null;
  isDemoMode: boolean;
  isBootstrapping: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (payload: {
    role: "lembaga" | "pengawas";
    username: string;
    fullName: string;
    kecamatan: string;
    password: string;
  }) => Promise<void>;
  loginDemo: (role: "lembaga" | "pengawas") => void;
  switchDemoRole: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      const session = getStoredSession();
      if (!session) {
        if (active) setIsBootstrapping(false);
        return;
      }
      try {
        const res = await apiFetch<{ user: AuthUser }>("/api/auth/me");
        if (active && res.user) {
          setUser(res.user);
          setIsDemoMode(false);
        }
      } catch {
        saveStoredSession(null);
      } finally {
        if (active) setIsBootstrapping(false);
      }
    }
    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const res = await apiFetch<{
      accessToken: string;
      refreshToken: string;
      expiresAt?: number;
      user: AuthUser;
    }>("/api/auth/login", {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify({ username, password }),
    });

    saveStoredSession({
      accessToken: res.accessToken,
      refreshToken: res.refreshToken,
      expiresAt: res.expiresAt,
    });
    setIsDemoMode(false);
    setUser(res.user);
  }, []);

  const register = useCallback(
    async (payload: {
      role: "lembaga" | "pengawas";
      username: string;
      fullName: string;
      kecamatan: string;
      password: string;
    }) => {
      await apiFetch("/api/auth/register", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify(payload),
      });
    },
    []
  );

  const loginDemo = useCallback((role: Extract<UserRole, "lembaga" | "pengawas">) => {
    saveStoredSession(null);
    demoStore.reset();
    setIsDemoMode(true);
    setUser(role === "lembaga" ? { ...DEMO_LEMBAGA_USER } : { ...DEMO_PENGAWAS_USER });
  }, []);

  const switchDemoRole = useCallback(() => {
    setUser((prev) => {
      if (!prev) return prev;
      return prev.role === "lembaga"
        ? { ...DEMO_PENGAWAS_USER }
        : { ...DEMO_LEMBAGA_USER };
    });
  }, []);

  const logout = useCallback(() => {
    saveStoredSession(null);
    setUser(null);
    setIsDemoMode(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isDemoMode,
        isBootstrapping,
        login,
        register,
        loginDemo,
        switchDemoRole,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
