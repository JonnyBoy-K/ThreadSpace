"use client";

import { Plus, X } from "lucide-react";
import Link from "next/link";
import { Plus_Jakarta_Sans } from "next/font/google";
import { useEffect, useState } from "react";
import { getApiUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import CreatePostModal from "./createPostModal";
import DeleteConfirmModal from "./deleteConfirmModal";
import VoteControls from "./voteControls";

type ChannelDetailPageContentProps = {
  channelName: string;
};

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

type Post = {
  id: string;
  channelId: string;
  title: string;
  body: string;
  createdAt: string;
  author: {
    id: string;
    username: string;
    displayName: string;
  };
  attachments: Array<{
    id: string;
    mimeType: string;
    originalFilename: string;
  }>;
  vote: {
    score: number;
    currentUserVote: number;
  };
};

type ChannelResponse = {
  channel: Channel;
};

type PostsResponse = {
  posts: Post[];
};

type CreatePostResponse = {
  post: Post;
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

export default function ChannelDetailPageContent({
  channelName,
}: ChannelDetailPageContentProps) {
  const { currentUser, isLoggedIn } = useAuth();
  const isAdmin = currentUser?.role === "ADMIN";
  const [channel, setChannel] = useState<Channel | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCreateModalMounted, setIsCreateModalMounted] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCreatingPost, setIsCreatingPost] = useState(false);
  const [createErrorMessage, setCreateErrorMessage] = useState<string | null>(
    null,
  );
  const [isDeleteModalMounted, setIsDeleteModalMounted] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadChannelPage = async () => {
      try {
        setIsLoading(true);
        setErrorMessage(null);

        const channelResponse = await fetch(
          getApiUrl(`/api/channels/by-name/${encodeURIComponent(channelName)}`),
          {
            cache: "no-store",
          },
        );

        const channelBody = (await channelResponse.json()) as
          | ChannelResponse
          | ApiErrorResponse;

        if (!channelResponse.ok) {
          throw new Error(
            "message" in channelBody && channelBody.message
              ? channelBody.message
              : "Unable to load this channel right now.",
          );
        }

        if (!("channel" in channelBody)) {
          throw new Error("Unable to load this channel right now.");
        }

        const postsResponse = await fetch(
          getApiUrl(
            `/api/channels/${channelBody.channel.id}/posts${
              currentUser?.id ? `?userId=${encodeURIComponent(currentUser.id)}` : ""
            }`,
          ),
          {
            cache: "no-store",
          },
        );

        const postsBody = (await postsResponse.json()) as
          | PostsResponse
          | ApiErrorResponse;

        if (!postsResponse.ok) {
          throw new Error(
            "message" in postsBody && postsBody.message
              ? postsBody.message
              : "Unable to load posts right now.",
          );
        }

        if (!("posts" in postsBody)) {
          throw new Error("Unable to load posts right now.");
        }

        if (isMounted) {
          setChannel(channelBody.channel);
          setPosts(postsBody.posts ?? []);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load this channel right now.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadChannelPage();

    return () => {
      isMounted = false;
    };
  }, [channelName, currentUser?.id]);

  const openCreateModal = () => {
    setCreateErrorMessage(null);
    setIsCreateModalMounted(true);

    window.requestAnimationFrame(() => {
      setIsCreateModalOpen(true);
    });
  };

  const closeCreateModal = () => {
    if (isCreatingPost) {
      return;
    }

    setCreateErrorMessage(null);
    setIsCreateModalOpen(false);

    window.setTimeout(() => {
      setIsCreateModalMounted(false);
    }, modalAnimationDurationMs);
  };

  const openDeleteModal = (postId: string) => {
    setSelectedPostId(postId);
    setIsDeleteModalMounted(true);

    window.requestAnimationFrame(() => {
      setIsDeleteModalOpen(true);
    });
  };

  const closeDeleteModal = () => {
    setIsDeleteModalOpen(false);

    window.setTimeout(() => {
      setIsDeleteModalMounted(false);
      setSelectedPostId(null);
    }, modalAnimationDurationMs);
  };

  const handleCreatePost = async (values: {
    title: string;
    body: string;
    image: File | null;
  }) => {
    if (!channel) {
      setCreateErrorMessage("Channel details are not loaded yet.");
      return;
    }

    try {
      setIsCreatingPost(true);
      setCreateErrorMessage(null);

      const postResponse = await fetch(
        getApiUrl(`/api/channels/${channel.id}/posts`),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            authorId: currentUser?.id,
            title: values.title,
            body: values.body,
          }),
        },
      );

      const postBody = (await postResponse.json()) as
        | CreatePostResponse
        | ApiErrorResponse;

      if (!postResponse.ok) {
        throw new Error(
          "message" in postBody && postBody.message
            ? postBody.message
            : "Unable to create post right now.",
        );
      }

      if (!("post" in postBody)) {
        throw new Error("Unable to create post right now.");
      }

      const newPost: Post = {
        ...postBody.post,
        attachments: [],
        vote: {
          score: 0,
          currentUserVote: 0,
        },
      };

      if (values.image) {
        const formData = new FormData();
        formData.append("file", values.image);

        const attachmentResponse = await fetch(
          getApiUrl(`/api/attachments/posts/${newPost.id}`),
          {
            method: "POST",
            body: formData,
          },
        );

        const attachmentBody = (await attachmentResponse.json()) as
          | {
              attachment: {
                id: string;
                mimeType: string;
                originalFilename: string;
              };
            }
          | ApiErrorResponse;

        if (!attachmentResponse.ok) {
          throw new Error(
            "message" in attachmentBody && attachmentBody.message
              ? attachmentBody.message
              : "Post created, but the image could not be uploaded.",
          );
        }

        if ("attachment" in attachmentBody) {
          newPost.attachments = [attachmentBody.attachment];
        }
      }

      setPosts((currentPosts) => [newPost, ...currentPosts]);
      closeCreateModal();
    } catch (error) {
      setCreateErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to create post right now.",
      );
    } finally {
      setIsCreatingPost(false);
    }
  };

  const handleDeletePost = async () => {
    if (!channel || !selectedPostId) {
      return;
    }

    try {
      const response = await fetch(
        getApiUrl(`/api/channels/${channel.id}/${selectedPostId}`),
        {
          method: "DELETE",
        },
      );

      const responseBody = (await response.json()) as ApiErrorResponse;

      if (!response.ok) {
        throw new Error(
          responseBody.message || "Unable to delete post right now.",
        );
      }

      setPosts((currentPosts) =>
        currentPosts.filter((post) => post.id !== selectedPostId),
      );
      closeDeleteModal();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to delete post right now.",
      );
      closeDeleteModal();
    }
  };

  const handleVotePost = async (postId: string, value: number) => {
    if (!currentUser?.id) {
      return;
    }

    try {
      const response = await fetch(getApiUrl(`/api/posts/${postId}/vote`), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: currentUser.id,
          value,
        }),
      });

      const responseBody = (await response.json()) as
        | { vote: { score: number; currentUserVote: number } }
        | ApiErrorResponse;

      if (!response.ok || !("vote" in responseBody)) {
        throw new Error(
          "message" in responseBody && responseBody.message
            ? responseBody.message
            : "Unable to update vote right now.",
        );
      }

      setPosts((currentPosts) =>
        currentPosts.map((post) =>
          post.id === postId
            ? {
                ...post,
                vote: responseBody.vote,
              }
            : post,
        ),
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to update vote right now.",
      );
    }
  };

  return (
    <>
      <main className="mx-auto min-h-screen w-full max-w-5xl bg-white px-6 py-8 shadow-sm sm:px-8">
        {isLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-6 text-sm text-slate-600">
            Loading channel...
          </div>
        ) : null}

        {!isLoading && errorMessage ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-6 text-sm text-red-700">
            {errorMessage}
          </div>
        ) : null}

        {!isLoading && !errorMessage && channel ? (
          <div className="space-y-8">
            <section className="border-b border-slate-200 pb-8">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-3">
                  <h1
                    className={`${headingFont.className} text-4xl font-semibold tracking-[-0.03em] text-[#6f00ff] subpixel-antialiased`}
                  >
                    {channel.name}
                  </h1>
                  <p className="max-w-3xl text-base leading-7 text-slate-700">
                    {channel.description ?? "No description provided."}
                  </p>
                  <div className="flex flex-col gap-1 text-sm text-slate-600">
                    <p>Author: {channel.createdBy.displayName}</p>
                    <p>Created: {formatDateTime(channel.createdAt)}</p>
                  </div>
                </div>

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
            </section>

            {!posts.length ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-6 text-sm text-slate-600">
                No posts have been created in this channel yet.
              </div>
            ) : (
              <div className="space-y-4 pb-8">
                {posts.map((post) => {
                  const imageAttachment = post.attachments.find((attachment) =>
                    attachment.mimeType.startsWith("image/"),
                  );

                  return (
                    <Link
                      key={post.id}
                      href={`/channels/${encodeURIComponent(channel.name)}/posts/${post.id}`}
                      className="relative block rounded-2xl border border-slate-200 bg-slate-50 px-5 py-5 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
                    >
                      {isAdmin ? (
                        <button
                          type="button"
                          aria-label={`Delete post ${post.title}`}
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            openDeleteModal(post.id);
                          }}
                          className="absolute right-4 top-4 rounded-full p-1 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      ) : null}
                      <h2 className="text-xl font-semibold text-slate-950">
                        {post.title}
                      </h2>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                        {post.body}
                      </p>
                      {imageAttachment ? (
                        <div className="mt-4 flex max-h-96 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={getApiUrl(`/api/attachments/${imageAttachment.id}`)}
                            alt={imageAttachment.originalFilename}
                            className="h-auto max-h-80 w-auto max-w-full object-contain"
                          />
                        </div>
                      ) : null}
                      <div className="mt-4 flex items-center justify-between gap-4 text-sm text-slate-600">
                        <div className="flex flex-col gap-1">
                          <p>Author: {post.author.displayName}</p>
                          <p>Created: {formatDateTime(post.createdAt)}</p>
                        </div>
                        <VoteControls
                          score={post.vote.score}
                          currentUserVote={post.vote.currentUserVote}
                          isLoggedIn={isLoggedIn}
                          onVote={(value) => handleVotePost(post.id, value)}
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}
      </main>

      {isCreateModalMounted ? (
        <CreatePostModal
          isOpen={isCreateModalOpen}
          isSubmitting={isCreatingPost}
          submitError={createErrorMessage}
          onClose={closeCreateModal}
          onSubmit={handleCreatePost}
        />
      ) : null}

      {isDeleteModalMounted ? (
        <DeleteConfirmModal
          isOpen={isDeleteModalOpen}
          itemType="post"
          onCancel={closeDeleteModal}
          onConfirm={handleDeletePost}
        />
      ) : null}
    </>
  );
}
