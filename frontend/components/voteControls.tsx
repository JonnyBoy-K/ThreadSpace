"use client";

import { ThumbsDown, ThumbsUp } from "lucide-react";
import type { MouseEvent } from "react";

type VoteControlsProps = {
  score: number;
  currentUserVote: number;
  isLoggedIn: boolean;
  isSubmitting?: boolean;
  onVote: (value: number) => void;
};

export default function VoteControls({
  score,
  currentUserVote,
  isLoggedIn,
  isSubmitting = false,
  onVote,
}: VoteControlsProps) {
  const handleClick =
    (value: number) => (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
      onVote(value);
    };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label="Upvote"
        disabled={!isLoggedIn || isSubmitting}
        onClick={handleClick(currentUserVote === 1 ? 0 : 1)}
        className={`rounded-md px-2 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
          currentUserVote === 1
            ? "bg-emerald-100 text-emerald-700"
            : "text-slate-500 hover:bg-slate-200 hover:text-slate-800"
        }`}
      >
        <ThumbsUp className="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Reset vote"
        disabled={!isLoggedIn || isSubmitting}
        onClick={handleClick(0)}
        className={`rounded-md px-2 py-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
          currentUserVote === 0
            ? "bg-slate-200 text-slate-800"
            : "text-slate-600 hover:bg-slate-200 hover:text-slate-800"
        }`}
      >
        {score >= 0 ? `+${score}` : `${score}`}
      </button>
      <button
        type="button"
        aria-label="Downvote"
        disabled={!isLoggedIn || isSubmitting}
        onClick={handleClick(currentUserVote === -1 ? 0 : -1)}
        className={`rounded-md px-2 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
          currentUserVote === -1
            ? "bg-rose-100 text-rose-700"
            : "text-slate-500 hover:bg-slate-200 hover:text-slate-800"
        }`}
      >
        <ThumbsDown className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
