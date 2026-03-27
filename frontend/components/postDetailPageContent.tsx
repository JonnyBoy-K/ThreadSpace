"use client";

import { ArrowLeft, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus_Jakarta_Sans } from "next/font/google";
import { useEffect, useState } from "react";
import { getApiUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import CreateReplyModal from "./createReplyModal";
import DeleteConfirmModal from "./deleteConfirmModal";

type PostDetailPageContentProps = {
  channelName: string;
  postId: string;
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
};

type Reply = {
  id: string;
  postId: string;
  parentReplyId: string | null;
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
};

type PostResponse = {
  post: Post;
};

type RepliesResponse = {
  replies: Reply[];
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

export default function PostDetailPageContent({
  channelName,
  postId,
}: PostDetailPageContentProps) {
  const { currentUser, isLoggedIn } = useAuth();
  const isAdmin = currentUser?.role === "ADMIN";
  const router = useRouter();
  const [post, setPost] = useState<Post | null>(null);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCreateModalMounted, setIsCreateModalMounted] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCreatingReply, setIsCreatingReply] = useState(false);
  const [createErrorMessage, setCreateErrorMessage] = useState<string | null>(
    null,
  );
  const [isDeleteModalMounted, setIsDeleteModalMounted] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "post" | "reply";
    id: string;
  } | null>(null);
  const [selectedParentReplyId, setSelectedParentReplyId] = useState<
    string | null
  >(null);

  useEffect(() => {
    let isMounted = true;

    const loadPostPage = async () => {
      try {
        setIsLoading(true);
        setErrorMessage(null);

        const postResponse = await fetch(getApiUrl(`/api/posts/${postId}`), {
          cache: "no-store",
        });

        const postBody = (await postResponse.json()) as
          | PostResponse
          | ApiErrorResponse;

        if (!postResponse.ok) {
          throw new Error(
            "message" in postBody && postBody.message
              ? postBody.message
              : "Unable to load this post right now.",
          );
        }

        if (!("post" in postBody)) {
          throw new Error("Unable to load this post right now.");
        }

        const repliesResponse = await fetch(
          getApiUrl(`/api/posts/${postId}/replies`),
          {
            cache: "no-store",
          },
        );

        const repliesBody = (await repliesResponse.json()) as
          | RepliesResponse
          | ApiErrorResponse;

        if (!repliesResponse.ok) {
          throw new Error(
            "message" in repliesBody && repliesBody.message
              ? repliesBody.message
              : "Unable to load replies right now.",
          );
        }

        if (!("replies" in repliesBody)) {
          throw new Error("Unable to load replies right now.");
        }

        if (isMounted) {
          setPost(postBody.post);
          setReplies(repliesBody.replies ?? []);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load this post right now.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadPostPage();

    return () => {
      isMounted = false;
    };
  }, [postId]);

  const openCreateModal = (parentReplyId: string | null) => {
    setSelectedParentReplyId(parentReplyId);
    setCreateErrorMessage(null);
    setIsCreateModalMounted(true);

    window.requestAnimationFrame(() => {
      setIsCreateModalOpen(true);
    });
  };

  const closeCreateModal = () => {
    if (isCreatingReply) {
      return;
    }

    setCreateErrorMessage(null);
    setIsCreateModalOpen(false);

    window.setTimeout(() => {
      setIsCreateModalMounted(false);
      setSelectedParentReplyId(null);
    }, modalAnimationDurationMs);
  };

  const openDeleteModal = (type: "post" | "reply", id: string) => {
    setDeleteTarget({ type, id });
    setIsDeleteModalMounted(true);

    window.requestAnimationFrame(() => {
      setIsDeleteModalOpen(true);
    });
  };

  const closeDeleteModal = () => {
    setIsDeleteModalOpen(false);

    window.setTimeout(() => {
      setIsDeleteModalMounted(false);
      setDeleteTarget(null);
    }, modalAnimationDurationMs);
  };

  const handleCreateReply = async (values: {
    body: string;
    image: File | null;
  }) => {
    try {
      setIsCreatingReply(true);
      setCreateErrorMessage(null);

      const replyResponse = await fetch(getApiUrl(`/api/posts/${postId}/replies`), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          authorId: currentUser?.id,
          body: values.body,
          parentReplyId: selectedParentReplyId,
        }),
      });

      const replyBody = (await replyResponse.json()) as
        | { reply: Reply }
        | ApiErrorResponse;

      if (!replyResponse.ok) {
        throw new Error(
          "message" in replyBody && replyBody.message
            ? replyBody.message
            : "Unable to create reply right now.",
        );
      }

      if (!("reply" in replyBody)) {
        throw new Error("Unable to create reply right now.");
      }

      const newReply: Reply = {
        ...replyBody.reply,
        attachments: [],
      };

      if (values.image) {
        const formData = new FormData();
        formData.append("file", values.image);

        const attachmentResponse = await fetch(
          getApiUrl(`/api/attachments/replies/${newReply.id}`),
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
              : "Reply created, but the image could not be uploaded.",
          );
        }

        if ("attachment" in attachmentBody) {
          newReply.attachments = [attachmentBody.attachment];
        }
      }

      setReplies((currentReplies) => [...currentReplies, newReply]);
      closeCreateModal();
    } catch (error) {
      setCreateErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to create reply right now.",
      );
    } finally {
      setIsCreatingReply(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    try {
      const endpoint =
        deleteTarget.type === "post"
          ? getApiUrl(`/api/channels/${post?.channelId}/${deleteTarget.id}`)
          : getApiUrl(`/api/posts/${postId}/${deleteTarget.id}`);

      const response = await fetch(endpoint, {
        method: "DELETE",
      });

      const responseBody = (await response.json()) as ApiErrorResponse;

      if (!response.ok) {
        throw new Error(
          responseBody.message ||
            `Unable to delete ${deleteTarget.type} right now.`,
        );
      }

      if (deleteTarget.type === "post") {
        router.push(`/channels/${encodeURIComponent(channelName)}`);
        return;
      }

      setReplies((currentReplies) => {
        const toDelete = new Set<string>([deleteTarget.id]);
        let changed = true;

        while (changed) {
          changed = false;

          for (const reply of currentReplies) {
            if (
              reply.parentReplyId &&
              toDelete.has(reply.parentReplyId) &&
              !toDelete.has(reply.id)
            ) {
              toDelete.add(reply.id);
              changed = true;
            }
          }
        }

        return currentReplies.filter((reply) => !toDelete.has(reply.id));
      });

      closeDeleteModal();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : `Unable to delete ${deleteTarget.type} right now.`,
      );
      closeDeleteModal();
    }
  };

  const getReplyDepth = (reply: Reply, allReplies: Reply[]) => {
    let depth = 0;
    let currentParentId = reply.parentReplyId;
    let safetyCounter = 0;

    while (currentParentId && depth < 3 && safetyCounter < allReplies.length) {
      const parentReply = allReplies.find(
        (candidate) => candidate.id === currentParentId,
      );

      if (!parentReply) {
        break;
      }

      depth += 1;
      currentParentId = parentReply.parentReplyId;
      safetyCounter += 1;
    }

    return depth;
  };

  return (
    <>
      <div className="mx-auto flex min-h-screen w-full max-w-6xl gap-4 px-4 py-6 sm:px-6 sm:py-8">
        <div className="pt-2">
          <Link
            href={`/channels/${encodeURIComponent(channelName)}`}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition-colors hover:bg-slate-100"
            aria-label="Back to channel"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
        </div>

        <main className="min-h-screen w-full max-w-5xl bg-white px-6 py-8 shadow-sm sm:px-8">
          {isLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-6 text-sm text-slate-600">
              Loading post...
            </div>
          ) : null}

          {!isLoading && errorMessage ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-6 text-sm text-red-700">
              {errorMessage}
            </div>
          ) : null}

          {!isLoading && !errorMessage && post ? (
            <div className="space-y-8">
              <section className="border-b border-slate-200 pb-8">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-3">
                    <h1
                      className={`${headingFont.className} text-4xl font-semibold tracking-[-0.03em] text-[#6f00ff] subpixel-antialiased`}
                    >
                      {post.title}
                    </h1>
                    <p className="max-w-3xl whitespace-pre-wrap text-base leading-7 text-slate-700">
                      {post.body}
                    </p>
                    {post.attachments
                      .filter((attachment) => attachment.mimeType.startsWith("image/"))
                      .map((attachment) => (
                        <div
                          key={attachment.id}
                          className="mt-4 flex max-h-96 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-3"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={getApiUrl(`/api/attachments/${attachment.id}`)}
                            alt={attachment.originalFilename}
                            className="h-auto max-h-80 w-auto max-w-full object-contain"
                          />
                        </div>
                      ))}
                    <div className="flex flex-col gap-1 text-sm text-slate-600">
                      <p>Author: {post.author.displayName}</p>
                      <p>Created: {formatDateTime(post.createdAt)}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    {isLoggedIn ? (
                      <button
                        type="button"
                        onClick={() => openCreateModal(null)}
                        className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-lg font-medium text-white transition-colors hover:bg-emerald-700"
                      >
                        <span>Create</span>
                        <Plus className="h-5 w-5" aria-hidden="true" />
                      </button>
                    ) : null}
                    {isAdmin ? (
                      <button
                        type="button"
                        aria-label={`Delete post ${post.title}`}
                        onClick={() => openDeleteModal("post", post.id)}
                        className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </div>
              </section>

              {!replies.length ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-6 text-sm text-slate-600">
                  No replies have been posted yet.
                </div>
              ) : (
                <div className="space-y-4 pb-8">
                  {replies.map((reply) => {
                    const imageAttachment = reply.attachments.find((attachment) =>
                      attachment.mimeType.startsWith("image/"),
                    );
                    const depth = getReplyDepth(reply, replies);
                    const indentationClass =
                      depth === 0
                        ? "ml-0"
                        : depth === 1
                          ? "ml-12 sm:ml-16"
                          : depth === 2
                            ? "ml-24 sm:ml-32"
                            : "ml-36 sm:ml-48";

                    return (
                      <article
                        key={reply.id}
                        className={`relative rounded-2xl border border-slate-200 bg-slate-50 px-5 py-5 ${indentationClass}`}
                      >
                        {isAdmin ? (
                          <button
                            type="button"
                            aria-label={`Delete reply ${reply.id}`}
                            onClick={() => openDeleteModal("reply", reply.id)}
                            className="absolute right-4 top-4 rounded-full p-1 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800"
                          >
                            <X className="h-4 w-4" aria-hidden="true" />
                          </button>
                        ) : null}
                        <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
                          {reply.body}
                        </p>
                        {imageAttachment ? (
                          <div className="mt-4 flex max-h-80 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={getApiUrl(`/api/attachments/${imageAttachment.id}`)}
                              alt={imageAttachment.originalFilename}
                              className="h-auto max-h-72 w-auto max-w-full object-contain"
                            />
                          </div>
                        ) : null}
                        <div className="mt-4 flex items-center justify-between gap-4 text-sm text-slate-600">
                          <div className="flex flex-col gap-1">
                            <p>Author: {reply.author.displayName}</p>
                            <p>Created: {formatDateTime(reply.createdAt)}</p>
                          </div>
                          {isLoggedIn ? (
                            <button
                              type="button"
                              onClick={() => openCreateModal(reply.id)}
                              className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-200"
                            >
                              Reply
                            </button>
                          ) : null}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}
        </main>
      </div>

      {isCreateModalMounted ? (
        <CreateReplyModal
          isOpen={isCreateModalOpen}
          isSubmitting={isCreatingReply}
          submitError={createErrorMessage}
          onClose={closeCreateModal}
          onSubmit={handleCreateReply}
        />
      ) : null}

      {isDeleteModalMounted && deleteTarget ? (
        <DeleteConfirmModal
          isOpen={isDeleteModalOpen}
          itemType={deleteTarget.type}
          onCancel={closeDeleteModal}
          onConfirm={handleDelete}
        />
      ) : null}
    </>
  );
}
