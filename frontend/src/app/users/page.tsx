"use client";

import { X } from "lucide-react";
import { Plus_Jakarta_Sans } from "next/font/google";
import { useEffect, useState } from "react";
import DeleteConfirmModal from "../../../components/deleteConfirmModal";
import { getApiUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useRouter } from "next/navigation";

type User = {
  id: string;
  username: string;
  displayName: string;
  role: "ADMIN" | "MEMBER";
  createdAt: string;
};

type UsersResponse = {
  users: User[];
};

type ApiErrorResponse = {
  message?: string;
};

const headingFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700"],
});

const formatDateTime = (value: string) =>
  new Intl.DateTimeFormat("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));

const modalAnimationDurationMs = 200;

export default function UsersPage() {
  const { currentUser, signOut } = useAuth();
  const isAdmin = currentUser?.role === "ADMIN";
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDeleteModalMounted, setIsDeleteModalMounted] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;

    const loadUsers = async () => {
      try {
        setIsLoading(true);
        setErrorMessage(null);

        const response = await fetch(getApiUrl("/api/users"), {
          cache: "no-store",
        });

        const responseBody = (await response.json()) as
          | UsersResponse
          | ApiErrorResponse;

        if (!response.ok) {
          throw new Error(
            "message" in responseBody && responseBody.message
              ? responseBody.message
              : "Unable to load users right now.",
          );
        }

        if (!("users" in responseBody)) {
          throw new Error("Unable to load users right now.");
        }

        if (isMounted) {
          setUsers(responseBody.users ?? []);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load users right now.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadUsers();

    return () => {
      isMounted = false;
    };
  }, [isAdmin]);

  const openDeleteModal = (userId: string) => {
    setSelectedUserId(userId);
    setIsDeleteModalMounted(true);

    window.requestAnimationFrame(() => {
      setIsDeleteModalOpen(true);
    });
  };

  const closeDeleteModal = () => {
    setIsDeleteModalOpen(false);

    window.setTimeout(() => {
      setIsDeleteModalMounted(false);
      setSelectedUserId(null);
    }, modalAnimationDurationMs);
  };

  const handleDeleteUser = async () => {
    if (!selectedUserId) {
      return;
    }

    try {
      const response = await fetch(getApiUrl(`/api/users/${selectedUserId}`), {
        method: "DELETE",
      });

      const responseBody = (await response.json()) as ApiErrorResponse;

      if (!response.ok) {
        throw new Error(responseBody.message || "Unable to delete user right now.");
      }

      setUsers((currentUsers) =>
        currentUsers.filter((user) => user.id !== selectedUserId),
      );

      if (currentUser?.id === selectedUserId) {
        signOut();
        router.push("/");
        return;
      }

      closeDeleteModal();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to delete user right now.",
      );
      closeDeleteModal();
    }
  };

  return (
    <>
      <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-10">
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6">
          <h1
            className={`${headingFont.className} text-4xl font-semibold tracking-[-0.03em] text-[#6f00ff] subpixel-antialiased`}
          >
            Users
          </h1>
        </div>

        <div className="mt-4 rounded-3xl border border-slate-200 bg-white/85 p-6 shadow-lg shadow-slate-200/60 backdrop-blur sm:p-8">
          {!isAdmin ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-6 text-sm text-red-700">
              You do not have permission to view this page.
            </div>
          ) : null}

          {isAdmin && isLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-6 text-sm text-slate-600">
              Loading users...
            </div>
          ) : null}

          {isAdmin && !isLoading && errorMessage ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-6 text-sm text-red-700">
              {errorMessage}
            </div>
          ) : null}

          {isAdmin && !isLoading && !errorMessage && users.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-6 text-sm text-slate-600">
              No users found.
            </div>
          ) : null}

          {isAdmin && !isLoading && !errorMessage && users.length > 0 ? (
            <div className="space-y-4">
              {users.map((user) => (
                <article
                  key={user.id}
                  className="relative rounded-2xl border border-slate-200 bg-slate-50 px-5 py-5"
                >
                  <button
                    type="button"
                    aria-label={`Delete user ${user.username}`}
                    onClick={() => openDeleteModal(user.id)}
                    className="absolute right-4 top-4 rounded-full p-1 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <h2 className="text-xl font-semibold text-slate-950">
                    {user.displayName}
                  </h2>
                  <div className="mt-3 flex flex-col gap-1 text-sm text-slate-600">
                    <p>Username: {user.username}</p>
                    <p>Role: {user.role}</p>
                    <p>Created: {formatDateTime(user.createdAt)}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : null}
        </div>
      </main>

      {isDeleteModalMounted ? (
        <DeleteConfirmModal
          isOpen={isDeleteModalOpen}
          itemType="user"
          onCancel={closeDeleteModal}
          onConfirm={handleDeleteUser}
        />
      ) : null}
    </>
  );
}
