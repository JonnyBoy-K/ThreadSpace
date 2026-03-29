import fs from "node:fs/promises";
import path from "node:path";
import argon2 from "argon2";
import { Prisma, UserRole } from "@prisma/client";
import { Request, Response } from "express";
import { prisma } from "../lib/prisma";
import {
  DISPLAY_NAME_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  USERNAME_MAX_LENGTH,
} from "../lib/validation";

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

const buildUserResponse = (user: {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}) => ({
  id: user.id,
  username: user.username,
  displayName: user.displayName,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

export const getUserById = async (
  req: Request<{ userId: string }>,
  res: Response,
) => {
  try {
    const user = await prisma.user.findUnique({
      where: {
        id: req.params.userId,
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json({
      user: buildUserResponse(user),
    });
  } catch (error) {
    console.error("Failed to fetch user", error);
    return res.status(500).json({
      message: "Failed to fetch user",
    });
  }
};

export const getUsers = async (_req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: {
        createdAt: "asc",
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return res.status(200).json({
      users: users.map(buildUserResponse),
    });
  } catch (error) {
    console.error("Failed to fetch users", error);
    return res.status(500).json({
      message: "Failed to fetch users",
    });
  }
};

export const postUser = async (
  req: Request<
    Record<string, never>,
    unknown,
    { username?: string; displayName?: string; password?: string }
  >,
  res: Response,
) => {
  try {
    const username = normalizeInput(req.body.username);
    const displayName = normalizeInput(req.body.displayName);
    const password = normalizeInput(req.body.password);

    if (!username || !displayName || !password) {
      return res.status(400).json({
        message: "username, displayName, and password are required and cannot be blank",
      });
    }

    if (username.length > USERNAME_MAX_LENGTH) {
      return res.status(400).json({
        message: `username must be ${USERNAME_MAX_LENGTH} characters or fewer`,
      });
    }

    if (displayName.length > DISPLAY_NAME_MAX_LENGTH) {
      return res.status(400).json({
        message: `displayName must be ${DISPLAY_NAME_MAX_LENGTH} characters or fewer`,
      });
    }

    if (password.length > PASSWORD_MAX_LENGTH) {
      return res.status(400).json({
        message: `password must be ${PASSWORD_MAX_LENGTH} characters or fewer`,
      });
    }

    const passwordHash = await argon2.hash(password);

    const user = await prisma.user.create({
      data: {
        username,
        displayName,
        passwordHash,
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return res.status(201).json({
      user: buildUserResponse(user),
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return res.status(409).json({
          message: "Username already exists",
        });
      }
    }

    console.error("Failed to create user", error);
    return res.status(500).json({
      message: "Failed to create user",
    });
  }
};

export const deleteUser = async (
  req: Request<{ userId: string }>,
  res: Response,
) => {
  try {
    const user = await prisma.user.findUnique({
      where: {
        id: req.params.userId,
      },
      select: {
        id: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const ownedChannels = await prisma.channel.findMany({
      where: {
        createdById: req.params.userId,
      },
      select: {
        id: true,
      },
    });

    const ownedChannelIds = ownedChannels.map((channel) => channel.id);

    const posts = await prisma.post.findMany({
      where: {
        OR: [
          {
            authorId: req.params.userId,
          },
          {
            channelId: {
              in: ownedChannelIds.length ? ownedChannelIds : ["__none__"],
            },
          },
        ],
      },
      select: {
        id: true,
      },
    });

    const postIdsToDelete = new Set(posts.map((post) => post.id));

    const allReplies = await prisma.reply.findMany({
      select: {
        id: true,
        postId: true,
        parentReplyId: true,
        authorId: true,
      },
    });

    const replyIdsToDelete = new Set(
      allReplies
        .filter(
          (reply) =>
            reply.authorId === req.params.userId || postIdsToDelete.has(reply.postId),
        )
        .map((reply) => reply.id),
    );

    let changed = true;

    while (changed) {
      changed = false;

      for (const reply of allReplies) {
        if (
          reply.parentReplyId &&
          replyIdsToDelete.has(reply.parentReplyId) &&
          !replyIdsToDelete.has(reply.id)
        ) {
          replyIdsToDelete.add(reply.id);
          changed = true;
        }
      }
    }

    const attachments = await prisma.attachment.findMany({
      where: {
        OR: [
          {
            targetType: "POST",
            targetId: {
              in: Array.from(postIdsToDelete).length
                ? Array.from(postIdsToDelete)
                : ["__none__"],
            },
          },
          {
            targetType: "REPLY",
            targetId: {
              in: Array.from(replyIdsToDelete).length
                ? Array.from(replyIdsToDelete)
                : ["__none__"],
            },
          },
        ],
      },
      select: {
        id: true,
        storagePath: true,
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

    await prisma.vote.deleteMany({
      where: {
        OR: [
          {
            userId: req.params.userId,
          },
          {
            targetType: "POST",
            targetId: {
              in: Array.from(postIdsToDelete).length
                ? Array.from(postIdsToDelete)
                : ["__none__"],
            },
          },
          {
            targetType: "REPLY",
            targetId: {
              in: Array.from(replyIdsToDelete).length
                ? Array.from(replyIdsToDelete)
                : ["__none__"],
            },
          },
        ],
      },
    });

    if (replyIdsToDelete.size) {
      await prisma.reply.deleteMany({
        where: {
          id: {
            in: Array.from(replyIdsToDelete),
          },
        },
      });
    }

    if (postIdsToDelete.size) {
      await prisma.post.deleteMany({
        where: {
          id: {
            in: Array.from(postIdsToDelete),
          },
        },
      });
    }

    if (ownedChannelIds.length) {
      await prisma.channel.deleteMany({
        where: {
          id: {
            in: ownedChannelIds,
          },
        },
      });
    }

    await prisma.user.delete({
      where: {
        id: req.params.userId,
      },
    });

    return res.status(200).json({
      message: "User deleted",
    });
  } catch (error) {
    console.error("Failed to delete user", error);
    return res.status(500).json({
      message: "Failed to delete user",
    });
  }
};
