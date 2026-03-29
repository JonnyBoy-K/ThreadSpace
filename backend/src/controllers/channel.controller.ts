import fs from "node:fs/promises";
import path from "node:path";
import { AttachmentTargetType, Prisma, VoteTargetType } from "@prisma/client";
import { Request, Response } from "express";
import { prisma } from "../lib/prisma";
import {
  CHANNEL_NAME_MAX_LENGTH,
  POST_TITLE_MAX_LENGTH,
  TEXT_BODY_MAX_LENGTH,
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

// gets all channels
export const getChannels = async (_req: Request, res: Response) => {
  try {
    const channels = await prisma.channel.findMany({
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
        description: true,
        createdAt: true,
        updatedAt: true,
        createdBy: {
          select: {
            id: true,
            username: true,
            displayName: true,
          },
        },
        _count: {
          select: {
            posts: true,
          },
        },
      },
    });

    res.status(200).json({
      channels: channels.map((channel) => ({
        id: channel.id,
        name: channel.name,
        description: channel.description,
        createdAt: channel.createdAt,
        updatedAt: channel.updatedAt,
        createdBy: channel.createdBy,
        postCount: channel._count.posts,
      })),
    });
  } catch (error) {
    console.error("Failed to fetch channels", error);
    res.status(500).json({
      message: "Failed to fetch channels",
    });
  }
};

//posts a channel
export const postChannel = async (
  req: Request<
    Record<string, never>,
    unknown,
    { name?: string; description?: string; createdById?: string }
  >,
  res: Response,
) => {
  try {
    const name = normalizeInput(req.body.name);
    const description = normalizeInput(req.body.description);
    const createdById = normalizeInput(req.body.createdById);

    if (!name || !createdById) {
      return res.status(400).json({
        message: "name and createdById are required and cannot be blank",
      });
    }

    if (name.length > CHANNEL_NAME_MAX_LENGTH) {
      return res.status(400).json({
        message: `name must be ${CHANNEL_NAME_MAX_LENGTH} characters or fewer`,
      });
    }

    if (description && description.length > TEXT_BODY_MAX_LENGTH) {
      return res.status(400).json({
        message: `description must be ${TEXT_BODY_MAX_LENGTH} characters or fewer`,
      });
    }

    const channel = await prisma.channel.create({
      data: {
        name,
        description,
        createdById,
      },
      select: {
        id: true,
        name: true,
        description: true,
        createdAt: true,
        updatedAt: true,
        createdBy: {
          select: {
            id: true,
            username: true,
            displayName: true,
          },
        },
        _count: {
          select: {
            posts: true,
          },
        },
      },
    });

    return res.status(201).json({
      channel: {
        id: channel.id,
        name: channel.name,
        description: channel.description,
        createdAt: channel.createdAt,
        updatedAt: channel.updatedAt,
        createdBy: channel.createdBy,
        postCount: channel._count.posts,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return res.status(409).json({
          message: "Channel name already exists",
        });
      }

      if (error.code === "P2003") {
        return res.status(400).json({
          message: "createdById does not reference a valid user",
        });
      }
    }

    console.error("Failed to post channel", error);
    return res.status(500).json({
      message: "Failed to post channel",
    });
  }
};

// gets a single channel by id
export const getChannelById = async (
  req: Request<{ channelId: string }>,
  res: Response,
) => {
  try {
    const channel = await prisma.channel.findUnique({
      where: {
        id: req.params.channelId,
      },
      select: {
        id: true,
        name: true,
        description: true,
        createdAt: true,
        updatedAt: true,
        createdBy: {
          select: {
            id: true,
            username: true,
            displayName: true,
          },
        },
        _count: {
          select: {
            posts: true,
          },
        },
      },
    });

    if (!channel) {
      return res.status(404).json({
        message: "Channel not found",
      });
    }

    return res.status(200).json({
      channel: {
        id: channel.id,
        name: channel.name,
        description: channel.description,
        createdAt: channel.createdAt,
        updatedAt: channel.updatedAt,
        createdBy: channel.createdBy,
        postCount: channel._count.posts,
      },
    });
  } catch (error) {
    console.error("Failed to fetch channel", error);
    return res.status(500).json({
      message: "Failed to fetch channel",
    });
  }
};

// gets a single channel by unique name
export const getChannelByName = async (
  req: Request<{ channelName: string }>,
  res: Response,
) => {
  try {
    const channel = await prisma.channel.findUnique({
      where: {
        name: req.params.channelName,
      },
      select: {
        id: true,
        name: true,
        description: true,
        createdAt: true,
        updatedAt: true,
        createdBy: {
          select: {
            id: true,
            username: true,
            displayName: true,
          },
        },
        _count: {
          select: {
            posts: true,
          },
        },
      },
    });

    if (!channel) {
      return res.status(404).json({
        message: "Channel not found",
      });
    }

    return res.status(200).json({
      channel: {
        id: channel.id,
        name: channel.name,
        description: channel.description,
        createdAt: channel.createdAt,
        updatedAt: channel.updatedAt,
        createdBy: channel.createdBy,
        postCount: channel._count.posts,
      },
    });
  } catch (error) {
    console.error("Failed to fetch channel by name", error);
    return res.status(500).json({
      message: "Failed to fetch channel",
    });
  }
};

//gets all posts for a channel
export const getPosts = async (
  req: Request<{ channelId: string }, unknown, unknown, { userId?: string }>,
  res: Response,
) => {
  try {
    const userId = normalizeInput(req.query.userId);
    const channel = await prisma.channel.findUnique({
      where: {
        id: req.params.channelId,
      },
      select: {
        id: true,
      },
    });

    if (!channel) {
      return res.status(404).json({
        message: "Channel not found",
      });
    }

    const posts = await prisma.post.findMany({
      where: {
        channelId: req.params.channelId,
      },
      orderBy: {
        createdAt: "desc",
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

    const postIds = posts.map((post) => post.id);

    const attachments =
      postIds.length > 0
        ? await prisma.attachment.findMany({
            where: {
              targetType: AttachmentTargetType.POST,
              targetId: {
                in: postIds,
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

    const attachmentsByPostId = new Map<
      string,
      Array<{
        id: string;
        mimeType: string;
        originalFilename: string;
      }>
    >();

    for (const attachment of attachments) {
      const groupedAttachments = attachmentsByPostId.get(attachment.targetId) ?? [];
      groupedAttachments.push({
        id: attachment.id,
        mimeType: attachment.mimeType,
        originalFilename: attachment.originalFilename,
      });
      attachmentsByPostId.set(attachment.targetId, groupedAttachments);
    }

    const votes =
      postIds.length > 0
        ? await prisma.vote.findMany({
            where: {
              targetType: VoteTargetType.POST,
              targetId: {
                in: postIds,
              },
            },
            select: {
              targetId: true,
              userId: true,
              value: true,
            },
          })
        : [];

    const scoreByPostId = new Map<string, number>();
    const currentUserVoteByPostId = new Map<string, number>();

    for (const vote of votes) {
      scoreByPostId.set(
        vote.targetId,
        (scoreByPostId.get(vote.targetId) ?? 0) + vote.value,
      );

      if (userId && vote.userId === userId) {
        currentUserVoteByPostId.set(vote.targetId, vote.value);
      }
    }

    return res.status(200).json({
      posts: posts.map((post) => ({
        id: post.id,
        channelId: post.channelId,
        title: post.title,
        body: post.body,
        createdAt: post.createdAt,
        updatedAt: post.updatedAt,
        author: post.author,
        replyCount: post._count.replies,
        attachments: attachmentsByPostId.get(post.id) ?? [],
        vote: {
          score: scoreByPostId.get(post.id) ?? 0,
          currentUserVote: currentUserVoteByPostId.get(post.id) ?? 0,
        },
      })),
    });
  } catch (error) {
    console.error("Failed to fetch posts", error);
    return res.status(500).json({
      message: "Failed to fetch posts",
    });
  }
};

//posts a post to a channel
export const postPosts = async (
  req: Request<
    { channelId: string },
    unknown,
    { authorId?: string; title?: string; body?: string }
  >,
  res: Response,
) => {
  try {
    const authorId = normalizeInput(req.body.authorId);
    const title = normalizeInput(req.body.title);
    const body = normalizeInput(req.body.body);

    if (!authorId || !title) {
      return res.status(400).json({
        message: "authorId and title are required and cannot be blank",
      });
    }

    if (title.length > POST_TITLE_MAX_LENGTH) {
      return res.status(400).json({
        message: `title must be ${POST_TITLE_MAX_LENGTH} characters or fewer`,
      });
    }

    if (body && body.length > TEXT_BODY_MAX_LENGTH) {
      return res.status(400).json({
        message: `body must be ${TEXT_BODY_MAX_LENGTH} characters or fewer`,
      });
    }

    const channel = await prisma.channel.findUnique({
      where: {
        id: req.params.channelId,
      },
      select: {
        id: true,
      },
    });

    if (!channel) {
      return res.status(404).json({
        message: "Channel not found",
      });
    }

    const post = await prisma.post.create({
      data: {
        channelId: req.params.channelId,
        authorId,
        title,
        body: body ?? "",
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

    return res.status(201).json({
      post: {
        id: post.id,
        channelId: post.channelId,
        title: post.title,
        body: post.body,
        createdAt: post.createdAt,
        updatedAt: post.updatedAt,
        author: post.author,
        replyCount: post._count.replies,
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

    console.error("Failed to create post", error);
    return res.status(500).json({
      message: "Failed to create post",
    });
  }
};


//deletes a channel
export const deleteChannel = async (
  req: Request<{ channelId: string }>,
  res: Response,
) => {
  try {
    const channel = await prisma.channel.findUnique({
      where: {
        id: req.params.channelId,
      },
      select: {
        id: true,
      },
    });

    if (!channel) {
      return res.status(404).json({
        message: "Channel not found",
      });
    }

    const posts = await prisma.post.findMany({
      where: {
        channelId: req.params.channelId,
      },
      select: {
        id: true,
      },
    });

    const postIds = posts.map((post) => post.id);

    const replies =
      postIds.length > 0
        ? await prisma.reply.findMany({
            where: {
              postId: {
                in: postIds,
              },
            },
            select: {
              id: true,
            },
          })
        : [];

    const replyIds = replies.map((reply) => reply.id);

    await prisma.vote.deleteMany({
      where: {
        OR: [
          {
            targetType: VoteTargetType.POST,
            targetId: {
              in: postIds.length ? postIds : ["__none__"],
            },
          },
          {
            targetType: VoteTargetType.REPLY,
            targetId: {
              in: replyIds.length ? replyIds : ["__none__"],
            },
          },
        ],
      },
    });

    const attachments = await prisma.attachment.findMany({
      where: {
        OR: [
          {
            targetType: AttachmentTargetType.POST,
            targetId: {
              in: postIds.length ? postIds : ["__none__"],
            },
          },
          {
            targetType: AttachmentTargetType.REPLY,
            targetId: {
              in: replyIds.length ? replyIds : ["__none__"],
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

    await prisma.channel.delete({
      where: {
        id: req.params.channelId,
      },
    });

    return res.status(200).json({
      message: "Channel deleted",
    });
  } catch (error) {
    console.error("Failed to delete channel", error);
    return res.status(500).json({
      message: "Failed to delete channel",
    });
  }
};

//deletes a post
export const deletePost = async (
  req: Request<{ channelId: string; postId: string }>,
  res: Response,
) => {
  try {
    const post = await prisma.post.findFirst({
      where: {
        id: req.params.postId,
        channelId: req.params.channelId,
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
      select: {
        id: true,
      },
    });

    const replyIds = replies.map((reply) => reply.id);

    await prisma.vote.deleteMany({
      where: {
        OR: [
          {
            targetType: VoteTargetType.POST,
            targetId: req.params.postId,
          },
          {
            targetType: VoteTargetType.REPLY,
            targetId: {
              in: replyIds.length ? replyIds : ["__none__"],
            },
          },
        ],
      },
    });

    const attachments = await prisma.attachment.findMany({
      where: {
        OR: [
          {
            targetType: AttachmentTargetType.POST,
            targetId: req.params.postId,
          },
          {
            targetType: AttachmentTargetType.REPLY,
            targetId: {
              in: replyIds.length ? replyIds : ["__none__"],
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

    await prisma.post.delete({
      where: {
        id: req.params.postId,
      },
    });

    return res.status(200).json({
      message: "Post deleted",
    });
  } catch (error) {
    console.error("Failed to delete post", error);
    return res.status(500).json({
      message: "Failed to delete post",
    });
  }
};
