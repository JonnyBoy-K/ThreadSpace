"use client";

import Link from "next/link";
import { Plus_Jakarta_Sans } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useAuth } from "../src/lib/auth";
import SignInModal from "./signInModal";
import SignUpModal from "./signUpModal";
import SignOutConfirmModal from "./signOutConfirmModal";

const appNameFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700"],
});

export default function NavBar() {
  const { currentUser, isLoggedIn, signIn, signOut, signUp } = useAuth();
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const menuAnimationDurationMs = 200;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMenuMounted, setIsMenuMounted] = useState(false);
  const [isSignInMounted, setIsSignInMounted] = useState(false);
  const [isSignInOpen, setIsSignInOpen] = useState(false);
  const [isSignUpMounted, setIsSignUpMounted] = useState(false);
  const [isSignUpOpen, setIsSignUpOpen] = useState(false);
  const [isSignOutMounted, setIsSignOutMounted] = useState(false);
  const [isSignOutOpen, setIsSignOutOpen] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);
  const [signUpError, setSignUpError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSigningUp, setIsSigningUp] = useState(false);

  const modalAnimationDurationMs = 200;

  const openMenu = () => {
    setIsMenuMounted(true);

    window.requestAnimationFrame(() => {
      setIsMenuOpen(true);
    });
  };

  const closeMenu = () => {
    setIsMenuOpen(false);

    window.setTimeout(() => {
      setIsMenuMounted(false);
    }, menuAnimationDurationMs);
  };

  const openSignInModal = () => {
    setSignInError(null);
    setIsSignInMounted(true);

    window.requestAnimationFrame(() => {
      setIsSignInOpen(true);
    });
  };

  const closeSignInModal = () => {
    setIsSignInOpen(false);

    window.setTimeout(() => {
      setIsSignInMounted(false);
    }, modalAnimationDurationMs);
  };

  const openSignUpModal = () => {
    setSignUpError(null);
    setIsSignUpMounted(true);

    window.requestAnimationFrame(() => {
      setIsSignUpOpen(true);
    });
  };

  const closeSignUpModal = () => {
    setIsSignUpOpen(false);

    window.setTimeout(() => {
      setIsSignUpMounted(false);
    }, modalAnimationDurationMs);
  };

  const openSignOutModal = () => {
    setIsMenuOpen(false);
    setIsSignOutMounted(true);

    window.requestAnimationFrame(() => {
      setIsSignOutOpen(true);
    });
  };

  const closeSignOutModal = () => {
    setIsSignOutOpen(false);

    window.setTimeout(() => {
      setIsSignOutMounted(false);
    }, modalAnimationDurationMs);
  };

  const handleSignIn = async (values: {
    username: string;
    password: string;
  }) => {
    try {
      setIsSigningIn(true);
      setSignInError(null);
      await signIn(values);
      closeSignInModal();
    } catch (error) {
      setSignInError(
        error instanceof Error ? error.message : "Unable to sign in right now.",
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignUp = async (values: {
    username: string;
    displayName: string;
    password: string;
  }) => {
    try {
      setIsSigningUp(true);
      setSignUpError(null);
      await signUp(values);
      closeSignUpModal();
    } catch (error) {
      setSignUpError(
        error instanceof Error ? error.message : "Unable to sign up right now.",
      );
    } finally {
      setIsSigningUp(false);
    }
  };

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target as Node)
      ) {
        closeMenu();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [isMenuOpen]);

  useEffect(() => {
    if (isLoggedIn) {
      return;
    }

    setIsMenuOpen(false);
    setIsMenuMounted(false);
  }, [isLoggedIn]);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-20 w-full max-w-[calc(100%-4rem)] items-center justify-between gap-6 px-8 md:max-w-[calc(100%-5rem)] md:px-10 lg:max-w-[calc(100%-6rem)] lg:px-12 xl:max-w-[calc(100%-8rem)]">
          <div className="flex min-w-0 items-center gap-4 md:gap-6">
            <Link
              href="/"
              className={`${appNameFont.className} rounded-md text-[2.55rem] font-semibold tracking-[-0.03em] text-[#6f00ff] subpixel-antialiased transition-colors hover:text-[#5a00d1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2`}
            >
              ThreadSpace
            </Link>

            <nav aria-label="Primary" className="flex items-center gap-2">
              <Link
                href="/"
                className="rounded-md px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
              >
                Home
              </Link>
              <Link
                href="/channels"
                className="rounded-md px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
              >
                Channels
              </Link>
              {currentUser?.role === "ADMIN" ? (
                <Link
                  href="/users"
                  className="rounded-md px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
                >
                  Users
                </Link>
              ) : null}
            </nav>
          </div>

          {isLoggedIn ? (
            <div className="flex items-center gap-3">
              <Link
                href="/search"
                aria-label="Search"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
              >
                <Search className="h-5 w-5" aria-hidden="true" />
              </Link>

              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={isMenuOpen}
                  onClick={() => {
                    if (isMenuOpen) {
                      closeMenu();
                      return;
                    }

                    openMenu();
                  }}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-6 w-6 fill-current"
                  >
                    <path d="M12 12a4.25 4.25 0 1 0-4.25-4.25A4.25 4.25 0 0 0 12 12Zm0 2c-3.49 0-6.75 1.78-6.75 4.25A.75.75 0 0 0 6 19h12a.75.75 0 0 0 .75-.75C18.75 15.78 15.49 14 12 14Z" />
                  </svg>
                  <span className="sr-only">Open account menu</span>
                </button>

                {isMenuMounted ? (
                  <div
                    className={`absolute right-0 top-14 w-48 rounded-xl border border-slate-200 bg-white p-3 shadow-lg transition-all duration-200 ${
                      isMenuOpen
                        ? "translate-y-0 opacity-100"
                        : "pointer-events-none -translate-y-2 opacity-0"
                    }`}
                  >
                    <p className="border-b border-slate-100 pb-3 text-sm font-semibold text-slate-900">
                      {currentUser?.displayName}
                    </p>
                    <button
                      type="button"
                      onClick={openSignOutModal}
                      className="mt-3 w-full rounded-md px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
                    >
                      Sign out
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                href="/search"
                aria-label="Search"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
              >
                <Search className="h-5 w-5" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={openSignInModal}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={openSignUpModal}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
              >
                Sign Up
              </button>
            </div>
          )}
        </div>
      </header>

      {isSignInMounted ? (
        <SignInModal
          isOpen={isSignInOpen}
          isSubmitting={isSigningIn}
          onClose={closeSignInModal}
          onSubmit={handleSignIn}
          submitError={signInError}
        />
      ) : null}

      {isSignUpMounted ? (
        <SignUpModal
          isOpen={isSignUpOpen}
          isSubmitting={isSigningUp}
          onClose={closeSignUpModal}
          onSubmit={handleSignUp}
          submitError={signUpError}
        />
      ) : null}

      {isSignOutMounted ? (
        <SignOutConfirmModal
          isOpen={isSignOutOpen}
          onCancel={closeSignOutModal}
          onConfirm={() => {
            signOut();
            closeSignOutModal();
          }}
        />
      ) : null}
    </>
  );
}
