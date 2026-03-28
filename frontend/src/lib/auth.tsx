"use client";

import {
  createContext,
  useContext,
  useSyncExternalStore,
} from "react";
import { getApiUrl } from "./api";

type AuthUser = {
  id: string;
  username: string;
  displayName: string;
  role: "ADMIN" | "MEMBER";
  createdAt: string;
  updatedAt: string;
};

type SignInValues = {
  username: string;
  password: string;
};

type SignUpValues = {
  username: string;
  displayName: string;
  password: string;
};

type ApiErrorResponse = {
  message?: string;
};

type AuthContextValue = {
  currentUser: AuthUser | null;
  isLoggedIn: boolean;
  signIn: (values: SignInValues) => Promise<void>;
  signUp: (values: SignUpValues) => Promise<void>;
  signOut: () => void;
};

const authStorageKey = "threadspace-current-user";
const authChangeEventName = "threadspace-auth-change";

const AuthContext = createContext<AuthContextValue | null>(null);
let cachedStoredUserRaw: string | null | undefined;
let cachedStoredUser: AuthUser | null = null;

const readStoredUser = (): AuthUser | null => {
  if (typeof window === "undefined") {
    return null;
  }

  const storedUser = window.localStorage.getItem(authStorageKey);

  if (storedUser === cachedStoredUserRaw) {
    return cachedStoredUser;
  }

  if (!storedUser) {
    cachedStoredUserRaw = null;
    cachedStoredUser = null;
    return null;
  }

  try {
    cachedStoredUserRaw = storedUser;
    cachedStoredUser = JSON.parse(storedUser) as AuthUser;
    return cachedStoredUser;
  } catch {
    window.localStorage.removeItem(authStorageKey);
    cachedStoredUserRaw = null;
    cachedStoredUser = null;
    return null;
  }
};

const subscribeToAuth = (onStoreChange: () => void) => {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === authStorageKey) {
      onStoreChange();
    }
  };

  const handleAuthChange = () => {
    onStoreChange();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(authChangeEventName, handleAuthChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(authChangeEventName, handleAuthChange);
  };
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const currentUser = useSyncExternalStore(
    subscribeToAuth,
    readStoredUser,
    () => null,
  );

  const persistUser = (user: AuthUser | null) => {
    if (user) {
      const serializedUser = JSON.stringify(user);
      cachedStoredUserRaw = serializedUser;
      cachedStoredUser = user;
      window.localStorage.setItem(authStorageKey, serializedUser);
    } else {
      cachedStoredUserRaw = null;
      cachedStoredUser = null;
      window.localStorage.removeItem(authStorageKey);
    }

    window.dispatchEvent(new Event(authChangeEventName));
  };

  const signIn = async (values: SignInValues) => {
    const response = await fetch(getApiUrl("/api/auth/sign-in"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(values),
    });

    const responseBody = (await response.json()) as
      | { user: AuthUser }
      | ApiErrorResponse;

    if (!response.ok) {
      throw new Error(
        "message" in responseBody && responseBody.message
          ? responseBody.message
          : "Unable to sign in right now.",
      );
    }

    if (!("user" in responseBody)) {
      throw new Error("Unable to sign in right now.");
    }

    persistUser(responseBody.user);
  };

  const signUp = async (values: SignUpValues) => {
    const response = await fetch(getApiUrl("/api/users"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(values),
    });

    const responseBody = (await response.json()) as
      | { user: AuthUser }
      | ApiErrorResponse;

    if (!response.ok) {
      throw new Error(
        "message" in responseBody && responseBody.message
          ? responseBody.message
          : "Unable to sign up right now.",
      );
    }

    if (!("user" in responseBody)) {
      throw new Error("Unable to sign up right now.");
    }

    persistUser(responseBody.user);
  };

  const signOut = () => {
    persistUser(null);
  };

  const value: AuthContextValue = {
    currentUser,
    isLoggedIn: currentUser !== null,
    signIn,
    signUp,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
