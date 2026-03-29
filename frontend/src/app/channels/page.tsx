"use client";

import { Plus, X } from "lucide-react";
import Link from "next/link";
import { Plus_Jakarta_Sans } from "next/font/google";
import { useEffect, useState } from "react";
import { getApiUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import CreateChannelModal from "../../../components/createChannelModal";
import DeleteConfirmModal from "../../../components/deleteConfirmModal";

type Channel = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  createdBy: {
    id: string;
    username: string;
    displayName: string;
  };
};

type ChannelsResponse = {
  channels: Channel[];
};

type CreateChannelResponse = {
  channel: Channel;
};

type ApiErrorResponse = {
  message?: string;
};

const headingFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700"],
});

const formatCreatedAt = (value: string) =>
  new Intl.DateTimeFormat("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));

const modalAnimationDurationMs = 200;

export default function ChannelsPage() {
  const { currentUser, isLoggedIn } = useAuth();
  const isAdmin = currentUser?.role === "ADMIN";
  const [channels, setChannels] = useState<Channel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCreateModalMounted, setIsCreateModalMounted] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createErrorMessage, setCreateErrorMessage] = useState<string | null>(
    null,
  );
  const [isDeleteModalMounted, setIsDeleteModalMounted] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadChannels = async () => {
      try {
        setIsLoading(true);
        setErrorMessage(null);

        const response = await fetch(getApiUrl("/api/channels"), {
          cache: "no-store",
        });

        if (!response.ok) {
          let message = "Unable to load channels right now.";

          try {
            const errorBody = (await response.json()) as ApiErrorResponse;
            if (errorBody.message) {
              message = errorBody.message;
            }
          } catch {
            // Fall back to the default message when the response is not JSON.
          }

          throw new Error(
            response.status >= 500
              ? `Server error: ${message}`
              : `Request error: ${message}`,
          );
        }

        const data = (await response.json()) as ChannelsResponse;

        if (isMounted) {
          setChannels(data.channels ?? []);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load channels right now.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadChannels();

    return () => {
      isMounted = false;
    };
  }, []);

  const openCreateModal = () => {
    setCreateErrorMessage(null);
    setIsCreateModalMounted(true);

    window.requestAnimationFrame(() => {
      setIsCreateModalOpen(true);
    });
  };

  const closeCreateModal = () => {
    if (isCreating) {
      return;
    }

    setCreateErrorMessage(null);
    setIsCreateModalOpen(false);

    window.setTimeout(() => {
      setIsCreateModalMounted(false);
    }, modalAnimationDurationMs);
  };

  const openDeleteModal = (channelId: string) => {
    setSelectedChannelId(channelId);
    setIsDeleteModalMounted(true);

    window.requestAnimationFrame(() => {
      setIsDeleteModalOpen(true);
    });
  };

  const closeDeleteModal = () => {
    setIsDeleteModalOpen(false);

    window.setTimeout(() => {
      setIsDeleteModalMounted(false);
      setSelectedChannelId(null);
    }, modalAnimationDurationMs);
  };

  const handleCreateChannel = async (values: {
    name: string;
    description: string | null;
  }) => {
    try {
      setIsCreating(true);
      setCreateErrorMessage(null);

      const response = await fetch(getApiUrl("/api/channels"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: values.name,
          description: values.description,
          createdById: currentUser?.id,
        }),
      });

      const responseBody = (await response.json()) as
        | CreateChannelResponse
        | ApiErrorResponse;

      if (!response.ok) {
        throw new Error(
          "message" in responseBody && responseBody.message
            ? responseBody.message
            : "Unable to create channel right now.",
        );
      }

      if (!("channel" in responseBody)) {
        throw new Error("Unable to create channel right now.");
      }

      const newChannel = responseBody.channel;

      setChannels((currentChannels) =>
        [...currentChannels, newChannel].sort((left, right) =>
          left.name.localeCompare(right.name),
        ),
      );
      closeCreateModal();
    } catch (error) {
      setCreateErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to create channel right now.",
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteChannel = async () => {
    if (!selectedChannelId) {
      return;
    }

    try {
      const response = await fetch(
        getApiUrl(`/api/channels/${selectedChannelId}`),
        {
          method: "DELETE",
        },
      );

      const responseBody = (await response.json()) as ApiErrorResponse;

      if (!response.ok) {
        throw new Error(responseBody.message || "Unable to delete channel right now.");
      }

      setChannels((currentChannels) =>
        currentChannels.filter((channel) => channel.id !== selectedChannelId),
      );
      closeDeleteModal();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to delete channel right now.",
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
            Channels
          </h1>
          {isLoggedIn ? (
            <button
              type="button"
              onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-lg font-medium text-white transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2"
            >
              <span>Create</span>
              <Plus className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="mt-4 rounded-3xl border border-slate-200 bg-white/85 p-6 shadow-lg shadow-slate-200/60 backdrop-blur sm:p-8">
          {isLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-6 text-sm text-slate-600">
              Loading channels...
            </div>
          ) : null}

          {!isLoading && errorMessage ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-6 text-sm text-red-700">
              {errorMessage}
            </div>
          ) : null}

          {!isLoading && !errorMessage && channels.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-6 text-sm text-slate-600">
              No channels have been created yet.
            </div>
          ) : null}

          {!isLoading && !errorMessage && channels.length > 0 ? (
            <div className="space-y-4">
              {channels.map((channel) => (
                <Link
                  key={channel.id}
                  href={`/channels/${encodeURIComponent(channel.name)}`}
                  className="relative block rounded-2xl border border-slate-200 bg-slate-50 px-5 py-5 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
                >
                  {isAdmin ? (
                    <button
                      type="button"
                      aria-label={`Delete channel ${channel.name}`}
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        openDeleteModal(channel.id);
                      }}
                      className="absolute right-4 top-4 rounded-full p-1 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : null}
                  <h2 className="text-xl font-semibold text-slate-950">
                    {channel.name}
                  </h2>
                  {channel.description ? (
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {channel.description}
                    </p>
                  ) : (
                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      No description provided.
                    </p>
                  )}
                  <div className="mt-4 flex flex-col gap-1 text-sm text-slate-600">
                    <p>Author: {channel.createdBy.displayName}</p>
                    <p>Created: {formatCreatedAt(channel.createdAt)}</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </main>

      {isCreateModalMounted ? (
        <CreateChannelModal
          isOpen={isCreateModalOpen}
          isSubmitting={isCreating}
          submitError={createErrorMessage}
          onClose={closeCreateModal}
          onSubmit={handleCreateChannel}
        />
      ) : null}

      {isDeleteModalMounted ? (
        <DeleteConfirmModal
          isOpen={isDeleteModalOpen}
          itemType="channel"
          onCancel={closeDeleteModal}
          onConfirm={handleDeleteChannel}
        />
      ) : null}
    </>
  );
}
