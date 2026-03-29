import { VoteTargetType } from "@prisma/client";
import { Request, Response } from "express";
import { prisma } from "../lib/prisma";

const normalizeInput = (value?: string) => {
  const trimmedValue = value?.trim();
  return trimmedValue ? trimmedValue : null;
};

const buildVoteResponse = async (
  targetType: VoteTargetType,
  targetId: string,
  userId: string,
) => {
  const [aggregate, vote] = await Promise.all([
    prisma.vote.aggregate({
      where: {
        targetType,
        targetId,
      },
      _sum: {
        value: true,
      },
    }),
    prisma.vote.findUnique({
      where: {
        userId_targetType_targetId: {
          userId,
          targetType,
          targetId,
        },
      },
      select: {
        value: true,
      },
    }),
  ]);

  return {
    score: aggregate._sum.value ?? 0,
    currentUserVote: vote?.value ?? 0,
  };
};

const validateVoteValue = (value: unknown) => value === -1 || value === 0 || value === 1;

export const putPostVote = async (
  req: Request<{ postId: string }, unknown, { userId?: string; value?: number }>,
  res: Response,
) => {
  try {
    const userId = normalizeInput(req.body.userId);
    const value = req.body.value;

    if (!userId || !validateVoteValue(value)) {
      return res.status(400).json({
        message: "userId is required and value must be -1, 0, or 1",
      });
    }

    const [post, user] = await Promise.all([
      prisma.post.findUnique({
        where: {
          id: req.params.postId,
        },
        select: {
          id: true,
        },
      }),
      prisma.user.findUnique({
        where: {
          id: userId,
        },
        select: {
          id: true,
        },
      }),
    ]);

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    if (!user) {
      return res.status(400).json({
        message: "userId does not reference a valid user",
      });
    }

    if (value === 0) {
      await prisma.vote.deleteMany({
        where: {
          userId,
          targetType: VoteTargetType.POST,
          targetId: req.params.postId,
        },
      });
    } else {
      await prisma.vote.upsert({
        where: {
          userId_targetType_targetId: {
            userId,
            targetType: VoteTargetType.POST,
            targetId: req.params.postId,
          },
        },
        update: {
          value,
        },
        create: {
          userId,
          targetType: VoteTargetType.POST,
          targetId: req.params.postId,
          value,
        },
      });
    }

    return res.status(200).json({
      vote: await buildVoteResponse(VoteTargetType.POST, req.params.postId, userId),
    });
  } catch (error) {
    console.error("Failed to update post vote", error);
    return res.status(500).json({
      message: "Failed to update post vote",
    });
  }
};

export const putReplyVote = async (
  req: Request<
    { postId: string; replyId: string },
    unknown,
    { userId?: string; value?: number }
  >,
  res: Response,
) => {
  try {
    const userId = normalizeInput(req.body.userId);
    const value = req.body.value;

    if (!userId || !validateVoteValue(value)) {
      return res.status(400).json({
        message: "userId is required and value must be -1, 0, or 1",
      });
    }

    const [reply, user] = await Promise.all([
      prisma.reply.findFirst({
        where: {
          id: req.params.replyId,
          postId: req.params.postId,
        },
        select: {
          id: true,
        },
      }),
      prisma.user.findUnique({
        where: {
          id: userId,
        },
        select: {
          id: true,
        },
      }),
    ]);

    if (!reply) {
      return res.status(404).json({
        message: "Reply not found",
      });
    }

    if (!user) {
      return res.status(400).json({
        message: "userId does not reference a valid user",
      });
    }

    if (value === 0) {
      await prisma.vote.deleteMany({
        where: {
          userId,
          targetType: VoteTargetType.REPLY,
          targetId: req.params.replyId,
        },
      });
    } else {
      await prisma.vote.upsert({
        where: {
          userId_targetType_targetId: {
            userId,
            targetType: VoteTargetType.REPLY,
            targetId: req.params.replyId,
          },
        },
        update: {
          value,
        },
        create: {
          userId,
          targetType: VoteTargetType.REPLY,
          targetId: req.params.replyId,
          value,
        },
      });
    }

    return res.status(200).json({
      vote: await buildVoteResponse(VoteTargetType.REPLY, req.params.replyId, userId),
    });
  } catch (error) {
    console.error("Failed to update reply vote", error);
    return res.status(500).json({
      message: "Failed to update reply vote",
    });
  }
};
