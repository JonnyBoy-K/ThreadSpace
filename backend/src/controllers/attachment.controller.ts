import fs from "node:fs/promises";
import path from "node:path";
import { AttachmentTargetType, Prisma } from "@prisma/client";
import { Request, Response } from "express";
import { prisma } from "../lib/prisma";

const buildAttachmentResponse = (
  attachment: {
    id: string;
    targetType: AttachmentTargetType;
    targetId: string;
    mimeType: string;
    sizeBytes: number;
    originalFilename: string;
    createdAt: Date;
  },
) => ({
  id: attachment.id,
  targetType: attachment.targetType,
  targetId: attachment.targetId,
  mimeType: attachment.mimeType,
  sizeBytes: attachment.sizeBytes,
  originalFilename: attachment.originalFilename,
  createdAt: attachment.createdAt,
});

const removeUploadedFile = async (file?: Express.Multer.File) => {
  if (!file) {
    return;
  }

  try {
    await fs.unlink(file.path);
  } catch {
    // Best effort cleanup for failed requests.
  }
};

//post an attachment
export const postAttachment = async (
  req: Request<{ postId: string }>,
  res: Response,
) => {
  const file = req.file;

  try {
    if (!file) {
      return res.status(400).json({
        message: "A file upload is required under the 'file' field",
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
      await removeUploadedFile(file);
      return res.status(404).json({
        message: "Post not found",
      });
    }

    const attachment = await prisma.attachment.create({
      data: {
        targetType: AttachmentTargetType.POST,
        targetId: req.params.postId,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        storagePath: path.relative(process.cwd(), file.path),
        originalFilename: file.originalname,
      },
      select: {
        id: true,
        targetType: true,
        targetId: true,
        mimeType: true,
        sizeBytes: true,
        originalFilename: true,
        createdAt: true,
      },
    });

    return res.status(201).json({
      attachment: buildAttachmentResponse(attachment),
    });
  } catch (error) {
    await removeUploadedFile(file);

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2003") {
        return res.status(400).json({
          message: "postId does not reference a valid post",
        });
      }
    }

    console.error("Failed to post attachment", error);
    return res.status(500).json({
      message: "Failed to post attachment",
    });
  }
};

// post an attachment to a reply
export const postAttachmentToReply = async (
  req: Request<{ replyId: string }>,
  res: Response,
) => {
  const file = req.file;

  try {
    if (!file) {
      return res.status(400).json({
        message: "A file upload is required under the 'file' field",
      });
    }

    const reply = await prisma.reply.findUnique({
      where: {
        id: req.params.replyId,
      },
      select: {
        id: true,
      },
    });

    if (!reply) {
      await removeUploadedFile(file);
      return res.status(404).json({
        message: "Reply not found",
      });
    }

    const attachment = await prisma.attachment.create({
      data: {
        targetType: AttachmentTargetType.REPLY,
        targetId: req.params.replyId,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        storagePath: path.relative(process.cwd(), file.path),
        originalFilename: file.originalname,
      },
      select: {
        id: true,
        targetType: true,
        targetId: true,
        mimeType: true,
        sizeBytes: true,
        originalFilename: true,
        createdAt: true,
      },
    });

    return res.status(201).json({
      attachment: buildAttachmentResponse(attachment),
    });
  } catch (error) {
    await removeUploadedFile(file);

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2003") {
        return res.status(400).json({
          message: "replyId does not reference a valid reply",
        });
      }
    }

    console.error("Failed to post attachment to reply", error);
    return res.status(500).json({
      message: "Failed to post attachment to reply",
    });
  }
};

//get an attachment
export const getAttachment = async (
  req: Request<{ attachmentId: string }>,
  res: Response,
) => {
  try {
    const attachment = await prisma.attachment.findUnique({
      where: {
        id: req.params.attachmentId,
      },
      select: {
        id: true,
        targetType: true,
        targetId: true,
        mimeType: true,
        sizeBytes: true,
        storagePath: true,
        originalFilename: true,
        createdAt: true,
      },
    });

    if (!attachment) {
      return res.status(404).json({
        message: "Attachment not found",
      });
    }

    const absolutePath = path.resolve(process.cwd(), attachment.storagePath);

    try {
      await fs.access(absolutePath);
    } catch {
      return res.status(404).json({
        message: "Attachment file not found on disk",
      });
    }

    res.setHeader("Content-Type", attachment.mimeType);
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${attachment.originalFilename}"`,
    );
    res.setHeader("X-Attachment-Id", attachment.id);
    res.setHeader("X-Attachment-Target-Type", attachment.targetType);
    res.setHeader("X-Attachment-Target-Id", attachment.targetId);

    return res.sendFile(absolutePath);
  } catch (error) {
    console.error("Failed to fetch attachment", error);
    return res.status(500).json({
      message: "Failed to fetch attachment",
    });
  }
};

// delete a attachment
export const deleteAttachment = async (
  req: Request<{ attachmentId: string }>,
  res: Response,
) => {
  try {
    const attachment = await prisma.attachment.findUnique({
      where: {
        id: req.params.attachmentId,
      },
      select: {
        id: true,
        storagePath: true,
      },
    });

    if (!attachment) {
      return res.status(404).json({
        message: "Attachment not found",
      });
    }

    const absolutePath = path.resolve(process.cwd(), attachment.storagePath);

    try {
      await fs.unlink(absolutePath);
    } catch {
      // Best effort cleanup when the file is already missing.
    }

    await prisma.attachment.delete({
      where: {
        id: req.params.attachmentId,
      },
    });

    return res.status(200).json({
      message: "Attachment deleted",
    });
  } catch (error) {
    console.error("Failed to delete attachment", error);
    return res.status(500).json({
      message: "Failed to delete attachment",
    });
  }
};
