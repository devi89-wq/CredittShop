export const AUTH_STORAGE = {
  token: "creditshop:auth-token",
  userKey: "creditshop:user-key",
  userJson: "creditshop:user-json",
  isAuthenticated: "creditshop:is-authenticated",
} as const;

export const AUTH_EVENT = "creditshop-auth-change";

export type StoredAuthUser = {
  id: number;
  name: string;
  email: string;
};

export function getStoredAuthToken(): string | null {
  return localStorage.getItem(AUTH_STORAGE.token);
}

export function getStoredUserJson(): StoredAuthUser | null {
  const raw = localStorage.getItem(AUTH_STORAGE.userJson);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredAuthUser;
  } catch {
    return null;
  }
}

export function persistAccountSession(
  token: string,
  userKey: string,
  user: StoredAuthUser,
): void {
  localStorage.setItem(AUTH_STORAGE.token, token);
  localStorage.setItem(AUTH_STORAGE.userKey, userKey);
  localStorage.setItem(AUTH_STORAGE.userJson, JSON.stringify(user));
  localStorage.setItem(AUTH_STORAGE.isAuthenticated, "true");
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function clearAccountSession(): void {
  localStorage.removeItem(AUTH_STORAGE.token);
  localStorage.removeItem(AUTH_STORAGE.userJson);
}
