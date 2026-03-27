"use client";

import {
  createContext,
  useContext,
  useState,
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

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    if (typeof window === "undefined") {
      return null;
    }

    const storedUser = window.localStorage.getItem(authStorageKey);

    if (!storedUser) {
      return null;
    }

    try {
      return JSON.parse(storedUser) as AuthUser;
    } catch {
      window.localStorage.removeItem(authStorageKey);
      return null;
    }
  });

  const persistUser = (user: AuthUser | null) => {
    setCurrentUser(user);

    if (user) {
      window.localStorage.setItem(authStorageKey, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(authStorageKey);
    }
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
