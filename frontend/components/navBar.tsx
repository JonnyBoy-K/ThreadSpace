"use client";

import Link from "next/link";
import { Plus_Jakarta_Sans } from "next/font/google";
import { useState } from "react";

const appNameFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700"],
});

export default function NavBar() {
  // Replace this mock state with real auth/session data once login is wired in.
  const isLoggedIn = false;
  const username = "sample_user";
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-20 w-full max-w-[calc(100%-4rem)] items-center justify-between gap-6 px-8 md:max-w-[calc(100%-5rem)] md:px-10 lg:max-w-[calc(100%-6rem)] lg:px-12 xl:max-w-[calc(100%-8rem)]">
        <div className="flex min-w-0 items-center gap-4 md:gap-6">
          <Link
            href="/"
            className={`${appNameFont.className} text-[2.55rem] font-semibold tracking-[-0.03em] text-[#6d28d9] subpixel-antialiased transition-colors hover:text-[#5b21b6]`}
          >
            ThreadSpace
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-2">
            <Link
              href="/"
              className="rounded-md px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
            >
              Home
            </Link>
            <Link
              href="/channels"
              className="rounded-md px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
            >
              Channels
            </Link>
          </nav>
        </div>

        {isLoggedIn ? (
          <div className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen((open) => !open)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-600 transition-colors hover:bg-slate-100"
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

            {isMenuOpen ? (
              <div className="absolute right-0 top-14 w-48 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                <p className="border-b border-slate-100 pb-3 text-sm font-semibold text-slate-900">
                  {username}
                </p>
                <button
                  type="button"
                  className="mt-3 w-full rounded-md px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
                >
                  Sign out
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500"
            >
              Sign In
            </button>
            <button
              type="button"
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
            >
              Sign Up
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
