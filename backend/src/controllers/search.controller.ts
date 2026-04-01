import { Prisma } from "@prisma/client";
import { Request, Response } from "express";
import { prisma } from "../lib/prisma";

const SEARCH_PAGE_SIZE = 5;
const MAX_SEARCH_PAGE_SIZE = 25;

type SearchType =
  | "substring"
  | "author"
  | "most-posts"
  | "least-posts"
  | "ranked-content";

type RankedOrder = "highest" | "lowest";

type SearchQuery = {
  type?: string;
  q?: string;
  offset?: string;
  limit?: string;
  rankedOrder?: string;
};

type ContentSearchRow = {
  kind: "POST" | "REPLY";
  itemId: string;
  postId: string;
  replyId: string | null;
  channelName: string;
  title: string | null;
  body: string;
  authorDisplayName: string;
  authorUsername: string;
  createdAt: Date;
  score: number;
  sortMetric: number;
};

const normalizeInput = (value?: string) => {
  const trimmedValue = value?.trim();
  return trimmedValue ? trimmedValue : null;
};

const normalizeOffset = (value?: string) => {
  const parsedValue = Number.parseInt(value ?? "0", 10);
  return Number.isFinite(parsedValue) && parsedValue >= 0 ? parsedValue : 0;
};

const normalizeLimit = (value?: string) => {
  const parsedValue = Number.parseInt(value ?? `${SEARCH_PAGE_SIZE}`, 10);

  if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
    return SEARCH_PAGE_SIZE;
  }

  return Math.min(parsedValue, MAX_SEARCH_PAGE_SIZE);
};

const isSearchType = (value?: string): value is SearchType =>
  value === "substring" ||
  value === "author" ||
  value === "most-posts" ||
  value === "least-posts" ||
  value === "ranked-content";

const normalizeRankedOrder = (value?: string): RankedOrder =>
  value === "lowest" ? "lowest" : "highest";

const buildSnippet = (content: string | null | undefined, query?: string | null) => {
  const normalizedContent = content?.replace(/\s+/g, " ").trim() ?? "";

  if (!normalizedContent) {
    return "Image attachment only.";
  }

  const previewLength = 180;

  if (!query) {
    return normalizedContent.length > previewLength
      ? `${normalizedContent.slice(0, previewLength)}...`
      : normalizedContent;
  }

  const normalizedQuery = query.toLowerCase();
  const matchIndex = normalizedContent.toLowerCase().indexOf(normalizedQuery);

  if (matchIndex === -1) {
    return normalizedContent.length > previewLength
      ? `${normalizedContent.slice(0, previewLength)}...`
      : normalizedContent;
  }

  const startIndex = Math.max(0, matchIndex - 60);
  const endIndex = Math.min(
    normalizedContent.length,
    matchIndex + normalizedQuery.length + 100,
  );

  return `${startIndex > 0 ? "..." : ""}${normalizedContent.slice(
    startIndex,
    endIndex,
  )}${endIndex < normalizedContent.length ? "..." : ""}`;
};

const toContentSearchResult = (
  row: ContentSearchRow,
  query: string | null,
) => ({
  resultType: "content" as const,
  contentType: row.kind === "POST" ? "post" : "reply",
  id: row.itemId,
  postId: row.postId,
  replyId: row.replyId,
  channelName: row.channelName,
  title:
    row.kind === "POST"
      ? row.title ?? "Untitled post"
      : `Reply in ${row.title ?? "Untitled post"}`,
  snippet: buildSnippet(row.body, query),
  author: {
    displayName: row.authorDisplayName,
    username: row.authorUsername,
  },
  createdAt: row.createdAt,
  score: row.score,
});

const getSubstringResults = async (
  query: string,
  offset: number,
  limit: number,
) => {
  const limitPlusOne = limit + 1;
  const likeQuery = `%${query}%`;

  const rows = await prisma.$queryRaw<ContentSearchRow[]>(Prisma.sql`
    SELECT
      results.kind,
      results."itemId",
      results."postId",
      results."replyId",
      results."channelName",
      results.title,
      results.body,
      results."authorDisplayName",
      results."authorUsername",
      results."createdAt",
      results.score,
      results."sortMetric"
    FROM (
      SELECT
        'POST'::text AS kind,
        p.id AS "itemId",
        p.id AS "postId",
        NULL::text AS "replyId",
        c.name AS "channelName",
        p.title AS title,
        p.body AS body,
        u."displayName" AS "authorDisplayName",
        u.username AS "authorUsername",
        p."createdAt" AS "createdAt",
        COALESCE(v.score, 0)::int AS score,
        (
          CASE WHEN p.title ILIKE ${likeQuery} THEN 3 ELSE 0 END +
          CASE WHEN p.body ILIKE ${likeQuery} THEN 1 ELSE 0 END
        )::int AS "sortMetric"
      FROM "Post" p
      INNER JOIN "User" u ON u.id = p."authorId"
      INNER JOIN "Channel" c ON c.id = p."channelId"
      LEFT JOIN (
        SELECT "targetId", SUM(value)::int AS score
        FROM "Vote"
        WHERE "targetType" = 'POST'
        GROUP BY "targetId"
      ) v ON v."targetId" = p.id
      WHERE p.title ILIKE ${likeQuery} OR p.body ILIKE ${likeQuery}

      UNION ALL

      SELECT
        'REPLY'::text AS kind,
        r.id AS "itemId",
        r."postId" AS "postId",
        r.id AS "replyId",
        c.name AS "channelName",
        p.title AS title,
        r.body AS body,
        u."displayName" AS "authorDisplayName",
        u.username AS "authorUsername",
        r."createdAt" AS "createdAt",
        COALESCE(v.score, 0)::int AS score,
        1::int AS "sortMetric"
      FROM "Reply" r
      INNER JOIN "User" u ON u.id = r."authorId"
      INNER JOIN "Post" p ON p.id = r."postId"
      INNER JOIN "Channel" c ON c.id = p."channelId"
      LEFT JOIN (
        SELECT "targetId", SUM(value)::int AS score
        FROM "Vote"
        WHERE "targetType" = 'REPLY'
        GROUP BY "targetId"
      ) v ON v."targetId" = r.id
      WHERE r.body ILIKE ${likeQuery}
    ) results
    ORDER BY results."sortMetric" DESC, results."createdAt" DESC
    OFFSET ${offset}
    LIMIT ${limitPlusOne}
  `);

  return rows;
};

const getAuthorResults = async (
  query: string,
  offset: number,
  limit: number,
) => {
  const limitPlusOne = limit + 1;
  const likeQuery = `%${query}%`;

  const rows = await prisma.$queryRaw<ContentSearchRow[]>(Prisma.sql`
    SELECT
      results.kind,
      results."itemId",
      results."postId",
      results."replyId",
      results."channelName",
      results.title,
      results.body,
      results."authorDisplayName",
      results."authorUsername",
      results."createdAt",
      results.score,
      results."sortMetric"
    FROM (
      SELECT
        'POST'::text AS kind,
        p.id AS "itemId",
        p.id AS "postId",
        NULL::text AS "replyId",
        c.name AS "channelName",
        p.title AS title,
        p.body AS body,
        u."displayName" AS "authorDisplayName",
        u.username AS "authorUsername",
        p."createdAt" AS "createdAt",
        COALESCE(v.score, 0)::int AS score,
        0::int AS "sortMetric"
      FROM "Post" p
      INNER JOIN "User" u ON u.id = p."authorId"
      INNER JOIN "Channel" c ON c.id = p."channelId"
      LEFT JOIN (
        SELECT "targetId", SUM(value)::int AS score
        FROM "Vote"
        WHERE "targetType" = 'POST'
        GROUP BY "targetId"
      ) v ON v."targetId" = p.id
      WHERE u.username ILIKE ${likeQuery} OR u."displayName" ILIKE ${likeQuery}

      UNION ALL

      SELECT
        'REPLY'::text AS kind,
        r.id AS "itemId",
        r."postId" AS "postId",
        r.id AS "replyId",
        c.name AS "channelName",
        p.title AS title,
        r.body AS body,
        u."displayName" AS "authorDisplayName",
        u.username AS "authorUsername",
        r."createdAt" AS "createdAt",
        COALESCE(v.score, 0)::int AS score,
        0::int AS "sortMetric"
      FROM "Reply" r
      INNER JOIN "User" u ON u.id = r."authorId"
      INNER JOIN "Post" p ON p.id = r."postId"
      INNER JOIN "Channel" c ON c.id = p."channelId"
      LEFT JOIN (
        SELECT "targetId", SUM(value)::int AS score
        FROM "Vote"
        WHERE "targetType" = 'REPLY'
        GROUP BY "targetId"
      ) v ON v."targetId" = r.id
      WHERE u.username ILIKE ${likeQuery} OR u."displayName" ILIKE ${likeQuery}
    ) results
    ORDER BY results."createdAt" DESC
    OFFSET ${offset}
    LIMIT ${limitPlusOne}
  `);

  return rows;
};

const getRankedContentResults = async (
  rankedOrder: RankedOrder,
  offset: number,
  limit: number,
) => {
  const limitPlusOne = limit + 1;
  const scoreOrder = rankedOrder === "lowest" ? Prisma.sql`ASC` : Prisma.sql`DESC`;

  const rows = await prisma.$queryRaw<ContentSearchRow[]>(Prisma.sql`
    SELECT
      results.kind,
      results."itemId",
      results."postId",
      results."replyId",
      results."channelName",
      results.title,
      results.body,
      results."authorDisplayName",
      results."authorUsername",
      results."createdAt",
      results.score,
      results."sortMetric"
    FROM (
      SELECT
        'POST'::text AS kind,
        p.id AS "itemId",
        p.id AS "postId",
        NULL::text AS "replyId",
        c.name AS "channelName",
        p.title AS title,
        p.body AS body,
        u."displayName" AS "authorDisplayName",
        u.username AS "authorUsername",
        p."createdAt" AS "createdAt",
        v.score AS score,
        v."voteCount"::int AS "sortMetric"
      FROM "Post" p
      INNER JOIN "User" u ON u.id = p."authorId"
      INNER JOIN "Channel" c ON c.id = p."channelId"
      INNER JOIN (
        SELECT "targetId", SUM(value)::int AS score, COUNT(*)::int AS "voteCount"
        FROM "Vote"
        WHERE "targetType" = 'POST'
        GROUP BY "targetId"
      ) v ON v."targetId" = p.id

      UNION ALL

      SELECT
        'REPLY'::text AS kind,
        r.id AS "itemId",
        r."postId" AS "postId",
        r.id AS "replyId",
        c.name AS "channelName",
        p.title AS title,
        r.body AS body,
        u."displayName" AS "authorDisplayName",
        u.username AS "authorUsername",
        r."createdAt" AS "createdAt",
        v.score AS score,
        v."voteCount"::int AS "sortMetric"
      FROM "Reply" r
      INNER JOIN "User" u ON u.id = r."authorId"
      INNER JOIN "Post" p ON p.id = r."postId"
      INNER JOIN "Channel" c ON c.id = p."channelId"
      INNER JOIN (
        SELECT "targetId", SUM(value)::int AS score, COUNT(*)::int AS "voteCount"
        FROM "Vote"
        WHERE "targetType" = 'REPLY'
        GROUP BY "targetId"
      ) v ON v."targetId" = r.id
    ) results
    ORDER BY results.score ${scoreOrder}, results."sortMetric" DESC, results."createdAt" DESC
    OFFSET ${offset}
    LIMIT ${limitPlusOne}
  `);

  return rows;
};

export const getSearchResults = async (
  req: Request<Record<string, never>, unknown, unknown, SearchQuery>,
  res: Response,
) => {
  try {
    const type = req.query.type;
    const query = normalizeInput(req.query.q);
    const offset = normalizeOffset(req.query.offset);
    const limit = normalizeLimit(req.query.limit);
    const rankedOrder = normalizeRankedOrder(req.query.rankedOrder);

    if (!isSearchType(type)) {
      return res.status(400).json({
        message:
          "type must be one of substring, author, most-posts, least-posts, or ranked-content",
      });
    }

    if ((type === "substring" || type === "author") && !query) {
      return res.status(400).json({
        message: "q is required for substring and author searches",
      });
    }

    if (type === "substring") {
      const rows = await getSubstringResults(query!, offset, limit);
      const hasMore = rows.length > limit;
      const pagedRows = hasMore ? rows.slice(0, limit) : rows;

      return res.status(200).json({
        queryType: type,
        searchedFields: ["Post.title", "Post.body", "Reply.body"],
        rankingFormula:
          "Results are ranked by text match score: title match = 3 points, body/reply match = 1 point, then newest first.",
        results: pagedRows.map((row) => toContentSearchResult(row, query)),
        hasMore,
        nextOffset: hasMore ? offset + limit : null,
      });
    }

    if (type === "author") {
      const rows = await getAuthorResults(query!, offset, limit);
      const hasMore = rows.length > limit;
      const pagedRows = hasMore ? rows.slice(0, limit) : rows;

      return res.status(200).json({
        queryType: type,
        searchedFields: ["User.username", "User.displayName"],
        rankingFormula:
          "Results include posts and replies authored by matching users, ordered by newest content first.",
        results: pagedRows.map((row) => toContentSearchResult(row, null)),
        hasMore,
        nextOffset: hasMore ? offset + limit : null,
      });
    }

    if (type === "most-posts" || type === "least-posts") {
      const orderDirection = type === "most-posts" ? "desc" : "asc";
      const users = await prisma.user.findMany({
        where: {
          posts: {
            some: {},
          },
        },
        skip: offset,
        take: limit + 1,
        orderBy: [
          {
            posts: {
              _count: orderDirection,
            },
          },
          {
            displayName: "asc",
          },
        ],
        select: {
          id: true,
          username: true,
          displayName: true,
          _count: {
            select: {
              posts: true,
            },
          },
          posts: {
            take: 1,
            orderBy: {
              createdAt: "desc",
            },
            select: {
              id: true,
              title: true,
              channel: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      });

      const hasMore = users.length > limit;
      const pagedUsers = hasMore ? users.slice(0, limit) : users;

      return res.status(200).json({
        queryType: type,
        searchedFields: ["Post.authorId grouped by User"],
        rankingFormula:
          type === "most-posts"
            ? "Users are ranked by total authored posts in descending order."
            : "Users are ranked by total authored posts in ascending order, limited to users with at least one post.",
        results: pagedUsers.map((user) => ({
          resultType: "user-post-count" as const,
          userId: user.id,
          username: user.username,
          displayName: user.displayName,
          postCount: user._count.posts,
          latestPost: user.posts[0]
            ? {
                postId: user.posts[0].id,
                title: user.posts[0].title,
                channelName: user.posts[0].channel.name,
              }
            : null,
        })),
        hasMore,
        nextOffset: hasMore ? offset + limit : null,
      });
    }

    const rows = await getRankedContentResults(rankedOrder, offset, limit);
    const hasMore = rows.length > limit;
    const pagedRows = hasMore ? rows.slice(0, limit) : rows;

    return res.status(200).json({
      queryType: type,
      searchedFields: ["Vote.value aggregated by Post/Reply"],
      rankingFormula:
        rankedOrder === "lowest"
          ? "Only content with at least one vote is included. Results are ordered by lowest net score, then higher vote count, then newest first."
          : "Only content with at least one vote is included. Results are ordered by highest net score, then higher vote count, then newest first.",
      results: pagedRows.map((row) => toContentSearchResult(row, null)),
      hasMore,
      nextOffset: hasMore ? offset + limit : null,
    });
  } catch (error) {
    console.error("Failed to fetch search results", error);
    return res.status(500).json({
      message: "Failed to fetch search results",
    });
  }
};
