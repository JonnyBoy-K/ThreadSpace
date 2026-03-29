"use client";

import type { ChangeEvent, FormEvent } from "react";
import { useEffect, useState } from "react";
import {
  POST_TITLE_MAX_LENGTH,
  TEXT_BODY_MAX_LENGTH,
} from "../src/lib/validation";

type CreatePostModalProps = {
  isOpen: boolean;
  isSubmitting: boolean;
  submitError: string | null;
  onClose: () => void;
  onSubmit: (values: {
    title: string;
    body: string;
    image: File | null;
  }) => Promise<void>;
};

const allowedImageTypes = [
  "image/png",
  "image/jpeg",
  "image/webp",
];

const maxImageSizeBytes = 5 * 1024 * 1024;

export default function CreatePostModal({
  isOpen,
  isSubmitting,
  submitError,
  onClose,
  onSubmit,
}: CreatePostModalProps) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [image, setImage] = useState<File | null>(null);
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
    if (!validationError) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setValidationError(null);
    }, 3000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [validationError]);

  const activeError = validationError ?? submitError;

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] ?? null;

    if (!selectedFile) {
      setImage(null);
      return;
    }

    if (!allowedImageTypes.includes(selectedFile.type)) {
      event.target.value = "";
      setImage(null);
      setValidationError(
        "Image must be a PNG, JPG, JPEG, or WebP file",
      );
      return;
    }

    if (selectedFile.size > maxImageSizeBytes) {
      event.target.value = "";
      setImage(null);
      setValidationError("Image must be 5 MB or smaller");
      return;
    }

    setValidationError(null);
    setImage(selectedFile);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedTitle = title.trim();
    const trimmedBody = body.trim();

    if (!trimmedTitle) {
      setValidationError("Post title required");
      return;
    }

    if (trimmedTitle.length > POST_TITLE_MAX_LENGTH) {
      setValidationError(
        `Post title must be ${POST_TITLE_MAX_LENGTH} characters or fewer`,
      );
      return;
    }

    if (trimmedBody.length > TEXT_BODY_MAX_LENGTH) {
      setValidationError(
        `Body must be ${TEXT_BODY_MAX_LENGTH} characters or fewer`,
      );
      return;
    }

    if (!trimmedBody && !image) {
      setValidationError("Post needs a body or an image");
      return;
    }

    setValidationError(null);

    await onSubmit({
      title: trimmedTitle,
      body: trimmedBody,
      image,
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
        aria-label="Close create post modal"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
        disabled={isSubmitting}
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
              Create a Post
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
                htmlFor="post-title"
                className="block text-sm font-medium text-slate-800"
              >
                Title
              </label>
              <input
                id="post-title"
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={`Enter a post title (limit ${POST_TITLE_MAX_LENGTH} characters)`}
                maxLength={POST_TITLE_MAX_LENGTH}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-violet-400 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="post-body"
                className="block text-sm font-medium text-slate-800"
              >
                Body
              </label>
              <textarea
                id="post-body"
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder={`Write your post here (limit ${TEXT_BODY_MAX_LENGTH} characters)`}
                rows={6}
                maxLength={TEXT_BODY_MAX_LENGTH}
                className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-violet-400 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="post-image"
                className="block text-sm font-medium text-slate-800"
              >
                Image
              </label>
              <input
                id="post-image"
                type="file"
                accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                onChange={handleImageChange}
                className="block w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 file:mr-4 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
                disabled={isSubmitting}
              />
              <p className="text-xs text-slate-500">
                Optional. Allowed types: PNG, JPG, JPEG, WebP. Max size: 5 MB.
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Creating..." : "Create"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
