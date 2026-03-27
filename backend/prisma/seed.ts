import "dotenv/config";
import argon2 from "argon2";
import {
  AttachmentTargetType,
  PrismaClient,
  UserRole,
  VoteTargetType,
} from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const seedPasswords = {
    admin: "admin123",
    alice: "alice123",
    bob: "bob123",
  };

  const users = [
    {
      id: "seed-user-admin",
      username: "admin",
      displayName: "Admin User",
      passwordHash: await argon2.hash(seedPasswords.admin),
      role: UserRole.ADMIN,
    },
    {
      id: "seed-user-alice",
      username: "alice",
      displayName: "Alice",
      passwordHash: await argon2.hash(seedPasswords.alice),
      role: UserRole.MEMBER,
    },
    {
      id: "seed-user-bob",
      username: "bob",
      displayName: "Bob",
      passwordHash: await argon2.hash(seedPasswords.bob),
      role: UserRole.MEMBER,
    },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { id: user.id },
      update: {
        username: user.username,
        displayName: user.displayName,
        passwordHash: user.passwordHash,
        role: user.role,
      },
      create: user,
    });
  }

  const channels = [
    {
      id: "seed-channel-general",
      name: "general",
      description: "General course and project discussion.",
      createdById: "seed-user-admin",
    },
    {
      id: "seed-channel-docker",
      name: "docker",
      description: "Containerization and deployment questions.",
      createdById: "seed-user-admin",
    },
    {
      id: "seed-channel-typescript",
      name: "typescript",
      description: "Frontend and backend TypeScript help.",
      createdById: "seed-user-admin",
    },
    {
      id: "seed-channel-design",
      name: "design",
      description: "UI ideas, layout feedback, and visual polish discussions.",
      createdById: "seed-user-alice",
    },
    {
      id: "seed-channel-debugging",
      name: "debugging",
      description: "A place to work through bugs, stack traces, and strange edge cases.",
      createdById: "seed-user-bob",
    },
    {
      id: "seed-channel-announcements",
      name: "announcements",
      description: "Important updates, milestones, and project-wide notices.",
      createdById: "seed-user-admin",
    },
    {
      id: "seed-channel-resources",
      name: "resources",
      description: null,
      createdById: "seed-user-alice",
    },
  ];

  for (const channel of channels) {
    await prisma.channel.upsert({
      where: { id: channel.id },
      update: {
        name: channel.name,
        description: channel.description,
        createdById: channel.createdById,
      },
      create: channel,
    });
  }

  const posts = [
    {
      id: "seed-post-setup",
      channelId: "seed-channel-general",
      authorId: "seed-user-alice",
      title: "How should we organize the project repo?",
      body: "Looking for a clean way to split frontend, backend, and database work.",
    },
    {
      id: "seed-post-docker",
      channelId: "seed-channel-docker",
      authorId: "seed-user-bob",
      title: "Docker compose startup issue",
      body: "The database starts, but I need to verify how the backend should wait for it.",
    },
    {
      id: "seed-post-announcement-demo",
      channelId: "seed-channel-announcements",
      authorId: "seed-user-admin",
      title: "Demo milestone is ready for review",
      body: "The latest frontend and backend work is now connected end to end. Please use the announcements channel for high-level status updates before the next checkpoint.",
    },
    {
      id: "seed-post-announcement-freeze",
      channelId: "seed-channel-announcements",
      authorId: "seed-user-admin",
      title: "Feature freeze starts Friday at 18:00",
      body: "After feature freeze begins, focus should shift from adding scope to testing, bug fixes, and polishing the core discussion flow.",
    },
    {
      id: "seed-post-announcement-feedback",
      channelId: "seed-channel-announcements",
      authorId: "seed-user-alice",
      title: "UI feedback roundup",
      body: "We have enough structure in place to start collecting feedback on navigation, channel browsing, and post readability. Add any interface notes here so we can track them in one place.",
    },
  ];

  for (const post of posts) {
    await prisma.post.upsert({
      where: { id: post.id },
      update: {
        channelId: post.channelId,
        authorId: post.authorId,
        title: post.title,
        body: post.body,
      },
      create: post,
    });
  }

  const replies = [
    {
      id: "seed-reply-1",
      postId: "seed-post-setup",
      parentReplyId: null,
      authorId: "seed-user-admin",
      body: "Keep the frontend and backend isolated, then connect them through an API contract.",
    },
    {
      id: "seed-reply-2",
      postId: "seed-post-setup",
      parentReplyId: "seed-reply-1",
      authorId: "seed-user-alice",
      body: "That makes sense. I will keep shared assumptions documented in the README.",
    },
    {
      id: "seed-reply-3",
      postId: "seed-post-docker",
      parentReplyId: null,
      authorId: "seed-user-admin",
      body: "Use the compose health check and keep the backend retry-friendly.",
    },
  ];

  for (const reply of replies) {
    await prisma.reply.upsert({
      where: { id: reply.id },
      update: {
        postId: reply.postId,
        parentReplyId: reply.parentReplyId,
        authorId: reply.authorId,
        body: reply.body,
      },
      create: reply,
    });
  }

  const votes = [
    {
      id: "seed-vote-1",
      userId: "seed-user-admin",
      targetType: VoteTargetType.POST,
      targetId: "seed-post-setup",
      value: 1,
    },
    {
      id: "seed-vote-2",
      userId: "seed-user-bob",
      targetType: VoteTargetType.REPLY,
      targetId: "seed-reply-1",
      value: 1,
    },
    {
      id: "seed-vote-3",
      userId: "seed-user-alice",
      targetType: VoteTargetType.POST,
      targetId: "seed-post-docker",
      value: -1,
    },
  ];

  for (const vote of votes) {
    await prisma.vote.upsert({
      where: { id: vote.id },
      update: {
        userId: vote.userId,
        targetType: vote.targetType,
        targetId: vote.targetId,
        value: vote.value,
      },
      create: vote,
    });
  }

  const attachments = [
    {
      id: "seed-attachment-1",
      targetType: AttachmentTargetType.POST,
      targetId: "seed-post-docker",
      mimeType: "image/png",
      sizeBytes: 245760,
      storagePath: "seed/post-docker-compose.png",
      originalFilename: "docker-compose-screenshot.png",
    },
    {
      id: "seed-attachment-2",
      targetType: AttachmentTargetType.REPLY,
      targetId: "seed-reply-3",
      mimeType: "text/plain",
      sizeBytes: 1024,
      storagePath: "seed/backend-health.txt",
      originalFilename: "backend-health.txt",
    },
  ];

  for (const attachment of attachments) {
    await prisma.attachment.upsert({
      where: { id: attachment.id },
      update: {
        targetType: attachment.targetType,
        targetId: attachment.targetId,
        mimeType: attachment.mimeType,
        sizeBytes: attachment.sizeBytes,
        storagePath: attachment.storagePath,
        originalFilename: attachment.originalFilename,
      },
      create: attachment,
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error("Seed failed", error);
    await prisma.$disconnect();
    process.exit(1);
  });
