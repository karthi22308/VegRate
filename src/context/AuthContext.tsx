"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { ApiError, apiRequest } from "@/src/lib/apiClient";
import type { AuthUser } from "@/src/types/auth";
export type { AuthUser } from "@/src/types/auth";

interface RegistrationData {
  full_name: string;
  email: string;
  phone_number: string;
  password: string;
  terms_accepted: true;
}

interface AuthContextValue {
  currentUser: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  authError: string | null;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (data: RegistrationData) => Promise<AuthUser>;
  loginWithGoogle: (credential: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function messageFromError(error: unknown): string {
  return error instanceof Error ? error.message : "Authentication failed. Please try again.";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const authenticate = useCallback(
    async (path: string, body: object) => {
      setIsLoading(true);
      setAuthError(null);
      try {
        const user = await apiRequest<AuthUser>(path, {
          method: "POST",
          body: JSON.stringify(body),
        });
        setCurrentUser(user);
        return user;
      } catch (error) {
        setAuthError(messageFromError(error));
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const login = useCallback(
    (email: string, password: string) =>
      authenticate("/auth/login", { email, password }),
    [authenticate]
  );

  const register = useCallback(
    (data: RegistrationData) => authenticate("/auth/register", data),
    [authenticate]
  );

  const loginWithGoogle = useCallback(
    (credential: string) =>
      authenticate("/auth/google", { id_token: credential }),
    [authenticate]
  );

  const refreshUser = useCallback(async () => {
    setIsLoading(true);
    try {
      const user = await apiRequest<AuthUser>("/auth/me");
      setCurrentUser(user);
      setAuthError(null);
      return user;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setCurrentUser(null);
        setAuthError(null);
        return null;
      }
      setAuthError(messageFromError(error));
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsLoading(true);
    setAuthError(null);
    try {
      await apiRequest<{ logged_out: boolean }>("/auth/logout", {
        method: "POST",
      });
      setCurrentUser(null);
    } catch (error) {
      setAuthError(messageFromError(error));
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refreshUser().catch(() => undefined);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshUser]);

  const value = useMemo<AuthContextValue>(
    () => ({
      currentUser,
      isAuthenticated: currentUser !== null,
      isLoading,
      authError,
      login,
      register,
      loginWithGoogle,
      logout,
      refreshUser,
    }),
    [
      currentUser,
      isLoading,
      authError,
      login,
      register,
      loginWithGoogle,
      logout,
      refreshUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}
