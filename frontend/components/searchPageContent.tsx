"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Plus_Jakarta_Sans } from "next/font/google";
import { useEffect, useMemo, useState } from "react";
import { getApiUrl } from "@/lib/api";
import type { ReactNode } from "react";

type SearchMode =
  | "substring"
  | "author"
  | "most-posts"
  | "least-posts"
  | "ranked-content";

type RankedOrder = "highest" | "lowest";

type ContentResult = {
  resultType: "content";
  contentType: "post" | "reply";
  id: string;
  postId: string;
  replyId: string | null;
  channelName: string;
  title: string;
  snippet: string;
  author: {
    displayName: string;
    username: string;
  };
  createdAt: string;
  score: number;
};

type UserPostCountResult = {
  resultType: "user-post-count";
  userId: string;
  username: string;
  displayName: string;
  postCount: number;
  latestPost: {
    postId: string;
    title: string;
    channelName: string;
  } | null;
};

type SearchResult = ContentResult | UserPostCountResult;

type SearchResponse = {
  queryType: SearchMode;
  searchedFields: string[];
  rankingFormula: string;
  results: SearchResult[];
  hasMore: boolean;
  nextOffset: number | null;
};

type ApiErrorResponse = {
  message?: string;
};

const searchModes: Array<{
  id: SearchMode;
  label: string;
  requiresQuery: boolean;
}> = [
  { id: "substring", label: "Substring", requiresQuery: true },
  { id: "author", label: "Author", requiresQuery: true },
  { id: "most-posts", label: "Most Posts", requiresQuery: false },
  { id: "least-posts", label: "Least Posts", requiresQuery: false },
  { id: "ranked-content", label: "Ranked Content", requiresQuery: false },
];

const SEARCH_PAGE_SIZE = 5;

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

const buildContentHref = (result: ContentResult) =>
  `/channels/${encodeURIComponent(result.channelName)}/posts/${result.postId}`;

export default function SearchPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [queryMode, setQueryMode] = useState<SearchMode>(
    (searchParams.get("type") as SearchMode) || "substring",
  );
  const [queryText, setQueryText] = useState(searchParams.get("q") ?? "");
  const [rankedOrder, setRankedOrder] = useState<RankedOrder>(
    searchParams.get("rankedOrder") === "lowest" ? "lowest" : "highest",
  );
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searchedFields, setSearchedFields] = useState<string[]>([]);
  const [rankingFormula, setRankingFormula] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextOffset, setNextOffset] = useState<number | null>(null);

  useEffect(() => {
    setQueryMode((searchParams.get("type") as SearchMode) || "substring");
    setQueryText(searchParams.get("q") ?? "");
    setRankedOrder(
      searchParams.get("rankedOrder") === "lowest" ? "lowest" : "highest",
    );
  }, [searchParams]);

  const activeMode = useMemo(
    () => searchModes.find((mode) => mode.id === queryMode) ?? searchModes[0],
    [queryMode],
  );

  const fetchResults = async (offset: number, append: boolean) => {
    const params = new URLSearchParams();
    params.set("type", queryMode);
    params.set("limit", `${SEARCH_PAGE_SIZE}`);
    params.set("offset", `${offset}`);

    if (queryMode === "substring" || queryMode === "author") {
      params.set("q", queryText.trim());
    }

    if (queryMode === "ranked-content") {
      params.set("rankedOrder", rankedOrder);
    }

    const response = await fetch(getApiUrl(`/api/search?${params.toString()}`), {
      cache: "no-store",
    });

    const responseBody = (await response.json()) as SearchResponse | ApiErrorResponse;

    if (!response.ok) {
      throw new Error(
        "message" in responseBody && responseBody.message
          ? responseBody.message
          : "Unable to load search results right now.",
      );
    }

    if (!("results" in responseBody)) {
      throw new Error("Unable to load search results right now.");
    }

    setResults((currentResults) =>
      append ? [...currentResults, ...responseBody.results] : responseBody.results,
    );
    setSearchedFields(responseBody.searchedFields);
    setRankingFormula(responseBody.rankingFormula);
    setHasMore(responseBody.hasMore);
    setNextOffset(responseBody.nextOffset);
    setHasSearched(true);
  };

  useEffect(() => {
    const type = searchParams.get("type");

    if (!type) {
      setResults([]);
      setSearchedFields([]);
      setRankingFormula("");
      setHasSearched(false);
      setErrorMessage(null);
      setHasMore(false);
      setNextOffset(null);
      return;
    }

    let isMounted = true;

    const loadInitialResults = async () => {
      try {
        setIsLoading(true);
        setErrorMessage(null);
        await fetchResults(0, false);
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load search results right now.",
          );
          setResults([]);
          setHasSearched(true);
          setHasMore(false);
          setNextOffset(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadInitialResults();

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleSearch = () => {
    if (activeMode.requiresQuery && !queryText.trim()) {
      setErrorMessage("This search type needs a search term.");
      return;
    }

    const params = new URLSearchParams();
    params.set("type", queryMode);

    if (queryMode === "substring" || queryMode === "author") {
      params.set("q", queryText.trim());
    }

    if (queryMode === "ranked-content") {
      params.set("rankedOrder", rankedOrder);
    }

    setErrorMessage(null);
    router.replace(`${pathname}?${params.toString()}`);
  };

  const handleLoadMore = async () => {
    if (nextOffset === null) {
      return;
    }

    try {
      setIsLoadingMore(true);
      setErrorMessage(null);
      await fetchResults(nextOffset, true);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load more search results right now.",
      );
    } finally {
      setIsLoadingMore(false);
    }
  };

  const helperText = (() => {
    switch (queryMode) {
      case "substring":
        return "Search for matching text across post titles, post bodies, and replies.";
      case "author":
        return "Find posts and replies created by a matching username or display name.";
      case "most-posts":
        return "See the users with the most authored posts.";
      case "least-posts":
        return "See the users with the fewest authored posts, limited to users who have posted at least once.";
      case "ranked-content":
        return "Browse the highest- or lowest-ranked content based on net vote score.";
    }
  })();

  const renderResultCard = (result: SearchResult): ReactNode => {
    if (result.resultType === "user-post-count") {
      const href = result.latestPost
        ? `/channels/${encodeURIComponent(result.latestPost.channelName)}/posts/${result.latestPost.postId}`
        : null;

      const cardContent = (
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                User Post Count
              </p>
              <h2 className="text-xl font-semibold text-slate-950">
                {result.displayName}
              </h2>
            </div>
            <span className="rounded-full bg-slate-200 px-3 py-1 text-sm font-medium text-slate-700">
              {result.postCount} posts
            </span>
          </div>
          <div className="space-y-1 text-sm text-slate-600">
            <p>Username: {result.username}</p>
            {result.latestPost ? (
              <p>Latest post: {result.latestPost.title}</p>
            ) : (
              <p>No post link available.</p>
            )}
          </div>
        </div>
      );

      if (!href) {
        return (
          <article
            key={`${result.resultType}-${result.userId}`}
            className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-5"
          >
            {cardContent}
          </article>
        );
      }

      return (
        <Link
          key={`${result.resultType}-${result.userId}`}
          href={href}
          className="block rounded-2xl border border-slate-200 bg-slate-50 px-5 py-5 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
        >
          {cardContent}
        </Link>
      );
    }

    return (
      <Link
        key={`${result.resultType}-${result.id}`}
        href={buildContentHref(result)}
        className="block rounded-2xl border border-slate-200 bg-slate-50 px-5 py-5 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                {result.contentType === "post" ? "Post" : "Reply"}
              </p>
              <h2 className="text-xl font-semibold text-slate-950">
                {result.title}
              </h2>
            </div>
            <span className="rounded-full bg-slate-200 px-3 py-1 text-sm font-medium text-slate-700">
              {result.score >= 0 ? `+${result.score}` : result.score}
            </span>
          </div>
          <p className="text-sm leading-6 text-slate-700">{result.snippet}</p>
          <div className="flex flex-col gap-1 text-sm text-slate-600">
            <p>Channel: {result.channelName}</p>
            <p>Author: {result.author.displayName}</p>
            <p>Created: {formatDateTime(result.createdAt)}</p>
          </div>
        </div>
      </Link>
    );
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-10">
      <div className="px-5 sm:px-6">
        <h1
          className={`${headingFont.className} text-4xl font-semibold tracking-[-0.03em] text-[#6f00ff] subpixel-antialiased`}
        >
          Search
        </h1>
      </div>

      <div className="mt-4 rounded-3xl border border-slate-200 bg-white/85 p-6 shadow-lg shadow-slate-200/60 backdrop-blur sm:p-8">
        <div className="space-y-6">
          <section className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {searchModes.map((mode) => {
                const isActive = queryMode === mode.id;

                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setQueryMode(mode.id)}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 ${
                      isActive
                        ? "bg-violet-100 text-violet-800"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>

            <p className="text-sm text-slate-600">{helperText}</p>

            <div className="flex flex-col gap-3 md:flex-row">
              {(queryMode === "substring" || queryMode === "author") && (
                <input
                  type="text"
                  value={queryText}
                  onChange={(event) => setQueryText(event.target.value)}
                  placeholder={
                    queryMode === "substring"
                      ? "Search posts and replies"
                      : "Search by username or display name"
                  }
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-violet-400 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
                />
              )}

              {queryMode === "ranked-content" && (
                <select
                  value={rankedOrder}
                  onChange={(event) =>
                    setRankedOrder(event.target.value === "lowest" ? "lowest" : "highest")
                  }
                  className="rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none transition-colors focus:border-violet-400 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
                >
                  <option value="highest">Highest ranked first</option>
                  <option value="lowest">Lowest ranked first</option>
                </select>
              )}

              <button
                type="button"
                onClick={handleSearch}
                className="rounded-md bg-blue-600 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2"
              >
                Search
              </button>
            </div>
          </section>

          {errorMessage ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-6 text-sm text-red-700">
              {errorMessage}
            </div>
          ) : null}

          {isLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-6 text-sm text-slate-600">
              Loading search results...
            </div>
          ) : null}

          {!isLoading && !errorMessage && hasSearched ? (
            <section className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-600">
                <p>
                  <span className="font-medium text-slate-900">Searched fields:</span>{" "}
                  {searchedFields.join(", ")}
                </p>
                <p className="mt-2">
                  <span className="font-medium text-slate-900">Ranking:</span>{" "}
                  {rankingFormula}
                </p>
              </div>

              {results.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-6 text-sm text-slate-600">
                  No results matched this search.
                </div>
              ) : (
                <div className="space-y-4">
                  {results.map((result) => renderResultCard(result))}
                </div>
              )}

              {hasMore ? (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={isLoadingMore}
                    className="rounded-md border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isLoadingMore ? "Loading..." : "Load More"}
                  </button>
                </div>
              ) : null}
            </section>
          ) : null}
        </div>
      </div>
    </main>
  );
}
