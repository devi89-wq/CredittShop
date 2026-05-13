import type { Identity } from "@icp-sdk/core/agent";
import {
  AUTH_EVENT,
  AUTH_STORAGE,
  clearAccountSession,
  getStoredAuthToken,
  getStoredUserJson,
  persistAccountSession,
  type StoredAuthUser,
} from "@/lib/creditshop-auth";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "/api";

export interface UseAuthReturn {
  isAuthenticated: boolean;
  isInitializing: boolean;
  isLoggingIn: boolean;
  identity: Identity | null;
  principal: string | null;
  user: StoredAuthUser | null;
  login: () => void;
  loginAsGuest: () => void;
  logout: () => Promise<void>;
}

function ensureGuestUserKey(): string {
  const existing = localStorage.getItem(AUTH_STORAGE.userKey);
  if (existing) return existing;

  const generated =
    globalThis.crypto?.randomUUID?.() ??
    `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  localStorage.setItem(AUTH_STORAGE.userKey, generated);
  return generated;
}

function emitAuthChange(): void {
  window.dispatchEvent(new Event(AUTH_EVENT));
}

function subscribe(callback: () => void): () => void {
  window.addEventListener(AUTH_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(AUTH_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getAuthSnapshot(): boolean {
  return localStorage.getItem(AUTH_STORAGE.isAuthenticated) === "true";
}

export function useAuth(): UseAuthReturn {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isAuthenticated = useSyncExternalStore(subscribe, getAuthSnapshot, () => false);
  const [isInitializing, setIsInitializing] = useState(() => Boolean(getStoredAuthToken()));
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [user, setUser] = useState<StoredAuthUser | null>(() => getStoredUserJson());

  useEffect(() => {
    const token = getStoredAuthToken();
    if (!token) {
      setIsInitializing(false);
      setUser(getStoredUserJson());
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("unauthorized");
        const data = (await res.json()) as {
          user: StoredAuthUser;
          userKey: string;
        };
        if (cancelled) return;
        localStorage.setItem(AUTH_STORAGE.userKey, data.userKey);
        localStorage.setItem(AUTH_STORAGE.userJson, JSON.stringify(data.user));
        localStorage.setItem(AUTH_STORAGE.isAuthenticated, "true");
        setUser(data.user);
        emitAuthChange();
      } catch {
        if (cancelled) return;
        clearAccountSession();
        localStorage.setItem(AUTH_STORAGE.isAuthenticated, "false");
        setUser(null);
        emitAuthChange();
      } finally {
        if (!cancelled) setIsInitializing(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setUser(getStoredUserJson());
  }, [isAuthenticated]);

  const login = useCallback(() => {
    navigate({ to: "/login" });
  }, [navigate]);

  const loginAsGuest = useCallback(() => {
    clearAccountSession();
    ensureGuestUserKey();
    localStorage.setItem(AUTH_STORAGE.isAuthenticated, "true");
    setUser(null);
    emitAuthChange();
  }, []);

  const logout = useCallback(async () => {
    setIsLoggingIn(true);
    const token = getStoredAuthToken();
    try {
      if (token) {
        await fetch(`${API_BASE}/auth/logout`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
      }
    } finally {
      clearAccountSession();
      localStorage.removeItem(AUTH_STORAGE.userKey);
      localStorage.setItem(AUTH_STORAGE.isAuthenticated, "false");
      queryClient.clear();
      setUser(null);
      emitAuthChange();
      setIsLoggingIn(false);
    }
  }, [queryClient]);

  return {
    isAuthenticated,
    isInitializing,
    isLoggingIn,
    identity: null,
    principal: isAuthenticated ? localStorage.getItem(AUTH_STORAGE.userKey) : null,
    user,
    login,
    loginAsGuest,
    logout,
  };
}

export async function signInWithPassword(
  email: string,
  password: string,
): Promise<void> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Login failed");
  }
  const data = (await res.json()) as {
    token: string;
    userKey: string;
    user: StoredAuthUser;
  };
  persistAccountSession(data.token, data.userKey, data.user);
  emitAuthChange();
}

export async function registerAccount(input: {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}): Promise<void> {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Registration failed");
  }
  const data = (await res.json()) as {
    token: string;
    userKey: string;
    user: StoredAuthUser;
  };
  persistAccountSession(data.token, data.userKey, data.user);
  emitAuthChange();
}
