"use client";

import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import {
  DISPLAY_NAME_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  USERNAME_MAX_LENGTH,
} from "../src/lib/validation";

type SignUpModalProps = {
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (values: {
    username: string;
    displayName: string;
    password: string;
  }) => Promise<void> | void;
  submitError?: string | null;
};

export default function SignUpModal({
  isOpen,
  isSubmitting,
  onClose,
  onSubmit,
  submitError = null,
}: SignUpModalProps) {
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isSubmitting, onClose]);

  useEffect(() => {
    const activeError = validationError ?? submitError;

    if (!activeError) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setValidationError(null);
    }, 3000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [validationError, submitError]);

  const activeError = validationError ?? submitError;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedUsername = username.trim();
    const trimmedDisplayName = displayName.trim();
    const trimmedPassword = password.trim();
    const trimmedConfirmPassword = confirmPassword.trim();

    if (!trimmedUsername) {
      setValidationError("Username required");
      return;
    }

    if (trimmedUsername.length > USERNAME_MAX_LENGTH) {
      setValidationError(
        `Username must be ${USERNAME_MAX_LENGTH} characters or fewer`,
      );
      return;
    }

    if (!trimmedDisplayName) {
      setValidationError("Display name required");
      return;
    }

    if (trimmedDisplayName.length > DISPLAY_NAME_MAX_LENGTH) {
      setValidationError(
        `Display name must be ${DISPLAY_NAME_MAX_LENGTH} characters or fewer`,
      );
      return;
    }

    if (!trimmedPassword) {
      setValidationError("Password required");
      return;
    }

    if (trimmedPassword.length > PASSWORD_MAX_LENGTH) {
      setValidationError(
        `Password must be ${PASSWORD_MAX_LENGTH} characters or fewer`,
      );
      return;
    }

    if (!trimmedConfirmPassword) {
      setValidationError("Password confirmation required");
      return;
    }

    if (trimmedPassword !== trimmedConfirmPassword) {
      setValidationError("Passwords must match");
      return;
    }

    setValidationError(null);
    await onSubmit({
      username: trimmedUsername,
      displayName: trimmedDisplayName,
      password: trimmedPassword,
    });
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center px-4 transition-all duration-200 ease-out ${
        isOpen
          ? "bg-slate-950/35 opacity-100"
          : "bg-slate-950/0 opacity-0"
      }`}
    >
      <button
        type="button"
        aria-label="Close sign up modal"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />

      <div
        className={`relative z-10 w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-900/20 transition-all duration-200 ease-out sm:p-8 ${
          isOpen
            ? "translate-y-0 scale-100 opacity-100"
            : "-translate-y-2 scale-95 opacity-0"
        }`}
      >
        <div className="space-y-6">
          <div className="space-y-3">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-950">
              Sign Up
            </h2>
            {activeError ? (
              <p className="text-center text-base font-medium text-red-600">
                {activeError}
              </p>
            ) : null}
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <label
                htmlFor="signup-username"
                className="block text-sm font-medium text-slate-800"
              >
                Username
              </label>
              <input
                id="signup-username"
                type="text"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder={`Choose a username (limit ${USERNAME_MAX_LENGTH} characters)`}
                maxLength={USERNAME_MAX_LENGTH}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-violet-400 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="signup-displayname"
                className="block text-sm font-medium text-slate-800"
              >
                Display Name
              </label>
              <input
                id="signup-displayname"
                type="text"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder={`Choose a display name (limit ${DISPLAY_NAME_MAX_LENGTH} characters)`}
                maxLength={DISPLAY_NAME_MAX_LENGTH}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-violet-400 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="signup-password"
                className="block text-sm font-medium text-slate-800"
              >
                Password
              </label>
              <input
                id="signup-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={`Create a password (limit ${PASSWORD_MAX_LENGTH} characters)`}
                maxLength={PASSWORD_MAX_LENGTH}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-violet-400 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="signup-password-confirm"
                className="block text-sm font-medium text-slate-800"
              >
                Confirm Password
              </label>
              <input
                id="signup-password-confirm"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder={`Enter your password again (limit ${PASSWORD_MAX_LENGTH} characters)`}
                maxLength={PASSWORD_MAX_LENGTH}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-violet-400 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
                disabled={isSubmitting}
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2"
              >
                {isSubmitting ? "Submitting..." : "Submit"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
