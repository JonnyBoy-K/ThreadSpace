import { AttachmentTargetType, Prisma } from "@prisma/client";
import { Request, Response } from "express";
import { prisma } from "../lib/prisma";

const normalizeInput = (value?: string) => {
  const trimmedValue = value?.trim();
  return trimmedValue ? trimmedValue : null;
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

    if (!authorId || !title || !body) {
      return res.status(400).json({
        message: "authorId, title, and body are required and cannot be blank",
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
        body,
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
export const deleteChannel = async (_req: Request, _res: Response) => {};

//deletes a post
export const deletePost = async (_req: Request, _res: Response) => {};
