import fs from "node:fs/promises";
import path from "node:path";
import { AttachmentTargetType, Prisma, VoteTargetType } from "@prisma/client";
import { Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { TEXT_BODY_MAX_LENGTH } from "../lib/validation";

const normalizeInput = (value?: string) => {
  const trimmedValue = value?.trim();
  return trimmedValue ? trimmedValue : null;
};

const removeAttachmentFiles = async (
  attachments: Array<{ storagePath: string }>,
) => {
  await Promise.all(
    attachments.map(async (attachment) => {
      try {
        await fs.unlink(path.resolve(process.cwd(), attachment.storagePath));
      } catch {
        // Best effort cleanup for deleted attachments.
      }
    }),
  );
};

//gets a post by id
export const getPost = async (
  req: Request<{ postId: string }, unknown, unknown, { userId?: string }>,
  res: Response,
) => {
  try {
    const userId = normalizeInput(req.query.userId);
    const post = await prisma.post.findUnique({
      where: {
        id: req.params.postId,
      },
      select: {
        id: true,
        channelId: true,
        title: true,
        body: true,
        createdAt: true,
        updatedAt: true,
        author: {
          select: {
            id: true,
            username: true,
            displayName: true,
          },
        },
        _count: {
          select: {
            replies: true,
          },
        },
      },
    });

    const attachments = await prisma.attachment.findMany({
      where: {
        targetType: AttachmentTargetType.POST,
        targetId: req.params.postId,
      },
      select: {
        id: true,
        mimeType: true,
        originalFilename: true,
      },
    });

    const votes = await prisma.vote.findMany({
      where: {
        targetType: VoteTargetType.POST,
        targetId: req.params.postId,
      },
      select: {
        userId: true,
        value: true,
      },
    });

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    return res.status(200).json({
      post: {
        id: post.id,
        channelId: post.channelId,
        title: post.title,
        body: post.body,
        createdAt: post.createdAt,
        updatedAt: post.updatedAt,
        author: post.author,
        replyCount: post._count.replies,
        attachments,
        vote: {
          score: votes.reduce((total, vote) => total + vote.value, 0),
          currentUserVote:
            userId ? (votes.find((vote) => vote.userId === userId)?.value ?? 0) : 0,
        },
      },
    });
  } catch (error) {
    console.error("Failed to fetch post", error);
    return res.status(500).json({
      message: "Failed to fetch post",
    });
  }
};

//get all replies to a post or reply
export const getReplies = async (
  req: Request<{ postId: string }, unknown, unknown, { userId?: string }>,
  res: Response,
) => {
  try {
    const userId = normalizeInput(req.query.userId);
    const post = await prisma.post.findUnique({
      where: {
        id: req.params.postId,
      },
      select: {
        id: true,
      },
    });

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    const replies = await prisma.reply.findMany({
      where: {
        postId: req.params.postId,
      },
      orderBy: {
        createdAt: "asc",
      },
      select: {
        id: true,
        postId: true,
        parentReplyId: true,
        body: true,
        createdAt: true,
        updatedAt: true,
        author: {
          select: {
            id: true,
            username: true,
            displayName: true,
          },
        },
        _count: {
          select: {
            childReplies: true,
          },
        },
      },
    });

    const replyIds = replies.map((reply) => reply.id);

    const attachments =
      replyIds.length > 0
        ? await prisma.attachment.findMany({
            where: {
              targetType: AttachmentTargetType.REPLY,
              targetId: {
                in: replyIds,
              },
            },
            select: {
              id: true,
              targetId: true,
              mimeType: true,
              originalFilename: true,
            },
          })
        : [];

    const attachmentsByReplyId = new Map<
      string,
      Array<{
        id: string;
        mimeType: string;
        originalFilename: string;
      }>
    >();

    for (const attachment of attachments) {
      const groupedAttachments = attachmentsByReplyId.get(attachment.targetId) ?? [];
      groupedAttachments.push({
        id: attachment.id,
        mimeType: attachment.mimeType,
        originalFilename: attachment.originalFilename,
      });
      attachmentsByReplyId.set(attachment.targetId, groupedAttachments);
    }

    const votes =
      replyIds.length > 0
        ? await prisma.vote.findMany({
            where: {
              targetType: VoteTargetType.REPLY,
              targetId: {
                in: replyIds,
              },
            },
            select: {
              targetId: true,
              userId: true,
              value: true,
            },
          })
        : [];

    const scoreByReplyId = new Map<string, number>();
    const currentUserVoteByReplyId = new Map<string, number>();

    for (const vote of votes) {
      scoreByReplyId.set(
        vote.targetId,
        (scoreByReplyId.get(vote.targetId) ?? 0) + vote.value,
      );

      if (userId && vote.userId === userId) {
        currentUserVoteByReplyId.set(vote.targetId, vote.value);
      }
    }

    return res.status(200).json({
      replies: replies.map((reply) => ({
        id: reply.id,
        postId: reply.postId,
        parentReplyId: reply.parentReplyId,
        body: reply.body,
        createdAt: reply.createdAt,
        updatedAt: reply.updatedAt,
        author: reply.author,
        childReplyCount: reply._count.childReplies,
        attachments: attachmentsByReplyId.get(reply.id) ?? [],
        vote: {
          score: scoreByReplyId.get(reply.id) ?? 0,
          currentUserVote: currentUserVoteByReplyId.get(reply.id) ?? 0,
        },
      })),
    });
  } catch (error) {
    console.error("Failed to fetch replies", error);
    return res.status(500).json({
      message: "Failed to fetch replies",
    });
  }
};

//post a reply to a post or reply
export const postReplies = async (
  req: Request<
    { postId: string },
    unknown,
    { authorId?: string; body?: string; parentReplyId?: string }
  >,
  res: Response,
) => {
  try {
    const authorId = normalizeInput(req.body.authorId);
    const body = normalizeInput(req.body.body);
    const parentReplyId = normalizeInput(req.body.parentReplyId);

    if (!authorId) {
      return res.status(400).json({
        message: "authorId is required and cannot be blank",
      });
    }

    if (body && body.length > TEXT_BODY_MAX_LENGTH) {
      return res.status(400).json({
        message: `body must be ${TEXT_BODY_MAX_LENGTH} characters or fewer`,
      });
    }

    const post = await prisma.post.findUnique({
      where: {
        id: req.params.postId,
      },
      select: {
        id: true,
      },
    });

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    if (parentReplyId) {
      const parentReply = await prisma.reply.findUnique({
        where: {
          id: parentReplyId,
        },
        select: {
          id: true,
          postId: true,
        },
      });

      if (!parentReply || parentReply.postId !== req.params.postId) {
        return res.status(400).json({
          message: "parentReplyId must reference a reply on this post",
        });
      }
    }

    const reply = await prisma.reply.create({
      data: {
        postId: req.params.postId,
        parentReplyId,
        authorId,
        body: body ?? "",
      },
      select: {
        id: true,
        postId: true,
        parentReplyId: true,
        body: true,
        createdAt: true,
        updatedAt: true,
        author: {
          select: {
            id: true,
            username: true,
            displayName: true,
          },
        },
        _count: {
          select: {
            childReplies: true,
          },
        },
      },
    });

    return res.status(201).json({
      reply: {
        id: reply.id,
        postId: reply.postId,
        parentReplyId: reply.parentReplyId,
        body: reply.body,
        createdAt: reply.createdAt,
        updatedAt: reply.updatedAt,
        author: reply.author,
        childReplyCount: reply._count.childReplies,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2003") {
        return res.status(400).json({
          message: "authorId does not reference a valid user",
        });
      }
    }

    console.error("Failed to post reply", error);
    return res.status(500).json({
      message: "Failed to post reply",
    });
  }
};

// delete a reply
export const deleteReply = async (
  req: Request<{ postId: string; replyId: string }>,
  res: Response,
) => {
  try {
    const reply = await prisma.reply.findFirst({
      where: {
        id: req.params.replyId,
        postId: req.params.postId,
      },
      select: {
        id: true,
      },
    });

    if (!reply) {
      return res.status(404).json({
        message: "Reply not found",
      });
    }

    const repliesOnPost = await prisma.reply.findMany({
      where: {
        postId: req.params.postId,
      },
      select: {
        id: true,
        parentReplyId: true,
      },
    });

    const replyIdsToDelete = new Set<string>();
    const stack = [req.params.replyId];

    while (stack.length > 0) {
      const currentReplyId = stack.pop();

      if (!currentReplyId || replyIdsToDelete.has(currentReplyId)) {
        continue;
      }

      replyIdsToDelete.add(currentReplyId);

      for (const candidate of repliesOnPost) {
        if (candidate.parentReplyId === currentReplyId) {
          stack.push(candidate.id);
        }
      }
    }

    const attachments = await prisma.attachment.findMany({
      where: {
        targetType: AttachmentTargetType.REPLY,
        targetId: {
          in: Array.from(replyIdsToDelete),
        },
      },
      select: {
        id: true,
        storagePath: true,
      },
    });

    await prisma.vote.deleteMany({
      where: {
        targetType: VoteTargetType.REPLY,
        targetId: {
          in: Array.from(replyIdsToDelete),
        },
      },
    });

    await removeAttachmentFiles(attachments);

    if (attachments.length) {
      await prisma.attachment.deleteMany({
        where: {
          id: {
            in: attachments.map((attachment) => attachment.id),
          },
        },
      });
    }

    await prisma.reply.delete({
      where: {
        id: req.params.replyId,
      },
    });

    return res.status(200).json({
      message: "Reply deleted",
    });
  } catch (error) {
    console.error("Failed to delete reply", error);
    return res.status(500).json({
      message: "Failed to delete reply",
    });
  }
};
