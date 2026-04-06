import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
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
    cara: "cara123",
    dave: "dave123",
  };

  // Reset all app data so reseeding returns the DB to a clean demo-only state.
  await prisma.attachment.deleteMany();
  await prisma.vote.deleteMany();
  await prisma.reply.deleteMany();
  await prisma.post.deleteMany();
  await prisma.channel.deleteMany();
  await prisma.user.deleteMany();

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
    {
      id: "seed-user-cara",
      username: "cara",
      displayName: "Cara",
      passwordHash: await argon2.hash(seedPasswords.cara),
      role: UserRole.MEMBER,
    },
    {
      id: "seed-user-dave",
      username: "dave",
      displayName: "Dave",
      passwordHash: await argon2.hash(seedPasswords.dave),
      role: UserRole.MEMBER,
    },
  ];

  await prisma.user.createMany({
    data: users,
  });

  const channels = [
    {
      id: "seed-channel-general",
      name: "general",
      description: "General project discussion.",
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
      description: "Helpful references, demo assets, and setup notes.",
      createdById: "seed-user-alice",
    },
    {
      id: "seed-channel-testing",
      name: "testing",
      description: "Test plans, bug repro steps, and release-readiness checklists.",
      createdById: "seed-user-cara",
    },
  ];

  await prisma.channel.createMany({
    data: channels,
  });

  const posts = [
    {
      id: "seed-post-setup",
      channelId: "seed-channel-general",
      authorId: "seed-user-alice",
      title: "How should we organize the project repo?",
      body: "Looking for a clean way to split frontend, backend, and database work.",
    },
    {
      id: "seed-post-demo-plan",
      channelId: "seed-channel-general",
      authorId: "seed-user-admin",
      title: "Demo recording order",
      body: "I want the demo to cover sign in, channel browsing, post creation, threaded replies, voting, search, and admin deletes in one clean run.",
    },
    {
      id: "seed-post-search-notes",
      channelId: "seed-channel-general",
      authorId: "seed-user-dave",
      title: "Search ideas worth keeping",
      body: "The dedicated search page feels strong because it supports content search, author search, post-count queries, and ranking queries in one place.",
    },
    {
      id: "seed-post-docker",
      channelId: "seed-channel-docker",
      authorId: "seed-user-bob",
      title: "Docker compose startup issue",
      body: "The database starts, but I need to verify how the backend should wait for it.",
    },
    {
      id: "seed-post-docker-reset",
      channelId: "seed-channel-docker",
      authorId: "seed-user-cara",
      title: "Best way to reset the database",
      body: "For demo cleanup I want a reliable way to wipe the database and return to seeded data only.",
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
    {
      id: "seed-post-typescript-types",
      channelId: "seed-channel-typescript",
      authorId: "seed-user-cara",
      title: "Best way to share API types between frontend and backend",
      body: "I want to avoid copy-pasting response types between the Express server and the Next.js frontend. Is there a simple pattern that keeps both sides aligned without turning the repo into a giant monorepo abstraction exercise?",
    },
    {
      id: "seed-post-typescript-guards",
      channelId: "seed-channel-typescript",
      authorId: "seed-user-dave",
      title: "Type narrowing after fetch responses",
      body: "When a response can be either a success shape or an error shape, what is the cleanest way to guard access to nested fields in TypeScript without creating noisy code everywhere?",
    },
    {
      id: "seed-post-design-navbar",
      channelId: "seed-channel-design",
      authorId: "seed-user-alice",
      title: "Navbar spacing and purple branding notes",
      body: "The current navbar layout is close, but I think the brand text and action buttons still need tighter visual rhythm. I also want the purple heading color to stay consistent across channels, posts, and search.",
    },
    {
      id: "seed-post-design-cards",
      channelId: "seed-channel-design",
      authorId: "seed-user-cara",
      title: "Card spacing for search results",
      body: "Search results should probably reuse the same card language as channels and posts. That keeps the app feeling unified and makes clickable content easier to scan during demos.",
    },
    {
      id: "seed-post-debugging-404",
      channelId: "seed-channel-debugging",
      authorId: "seed-user-bob",
      title: "Intermittent 404 on nested post route",
      body: "I am still documenting the weird nested route issue where the navbar renders but the post detail page throws a hard 404. It seems tied to the dev server rather than the API itself.",
    },
    {
      id: "seed-post-debugging-hydration",
      channelId: "seed-channel-debugging",
      authorId: "seed-user-dave",
      title: "Hydration mismatch after auth state loads",
      body: "The mismatch came from the server rendering signed-out HTML and the client immediately hydrating with a stored user. The fix was to make the auth snapshot stable before hydration.",
    },
    {
      id: "seed-post-resources-docs",
      channelId: "seed-channel-resources",
      authorId: "seed-user-admin",
      title: "Helpful project references",
      body: "Dropping a small list of references for Prisma indexing, App Router routing patterns, and accessible dialog design. This should make it easier to justify implementation decisions in the final report.",
    },
    {
      id: "seed-post-image-bird",
      channelId: "seed-channel-resources",
      authorId: "seed-user-bob",
      title: "Test post with image",
      body: "This seeded post exists to show that image attachments render correctly in the app and survive a database reset.",
    },
    {
      id: "seed-post-testing-plan",
      channelId: "seed-channel-testing",
      authorId: "seed-user-cara",
      title: "Manual regression checklist for demo prep",
      body: "Before recording the demo, I want to step through sign in, sign out, channel creation, post creation, reply threading, voting, admin deletes, and search load-more behavior in a single run.",
    },
    {
      id: "seed-post-testing-mobile",
      channelId: "seed-channel-testing",
      authorId: "seed-user-dave",
      title: "Mobile layout smoke test notes",
      body: "On smaller screens the search filters wrap well, but I still want to verify that the navbar buttons, reply cards, and vote controls remain easy to tap and visually clear.",
    },
  ];

  await prisma.post.createMany({
    data: posts,
  });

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
      postId: "seed-post-demo-plan",
      parentReplyId: null,
      authorId: "seed-user-bob",
      body: "Start with admin sign in, then show content creation, then finish with search and moderation.",
    },
    {
      id: "seed-reply-4",
      postId: "seed-post-search-notes",
      parentReplyId: null,
      authorId: "seed-user-cara",
      body: "The load-more button is especially useful for demoing that results are paginated and not all dumped at once.",
    },
    {
      id: "seed-reply-5",
      postId: "seed-post-docker",
      parentReplyId: null,
      authorId: "seed-user-admin",
      body: "Use the compose health check and keep the backend retry-friendly.",
    },
    {
      id: "seed-reply-6",
      postId: "seed-post-docker-reset",
      parentReplyId: null,
      authorId: "seed-user-admin",
      body: "The simplest demo reset is to clear the volume or run a seed that deletes existing app rows before recreating them.",
    },
    {
      id: "seed-reply-7",
      postId: "seed-post-announcement-feedback",
      parentReplyId: null,
      authorId: "seed-user-bob",
      body: "The card spacing feels a lot better now that the page widths are more consistent. I still think search results should show a short snippet and the linked channel name.",
    },
    {
      id: "seed-reply-8",
      postId: "seed-post-announcement-feedback",
      parentReplyId: "seed-reply-7",
      authorId: "seed-user-admin",
      body: "Agreed. The snippet gives enough context for a demo without forcing someone to click into every result.",
    },
    {
      id: "seed-reply-9",
      postId: "seed-post-typescript-types",
      parentReplyId: null,
      authorId: "seed-user-admin",
      body: "A shared types package would be the cleanest long-term option, but for this project a lightweight shared file or explicit duplicated API contracts may be enough.",
    },
    {
      id: "seed-reply-10",
      postId: "seed-post-typescript-types",
      parentReplyId: "seed-reply-9",
      authorId: "seed-user-cara",
      body: "That makes sense. I mostly want to avoid drifting response shapes when I add new fields like vote score or search snippets.",
    },
    {
      id: "seed-reply-11",
      postId: "seed-post-design-navbar",
      parentReplyId: null,
      authorId: "seed-user-dave",
      body: "The purple is strong now, but spacing does most of the work in making the navbar feel intentional rather than crowded.",
    },
    {
      id: "seed-reply-12",
      postId: "seed-post-debugging-404",
      parentReplyId: null,
      authorId: "seed-user-dave",
      body: "I hit the same issue after a container restart. It looked like the route file existed, but the dev server acted like the nested page had disappeared.",
    },
    {
      id: "seed-reply-13",
      postId: "seed-post-debugging-404",
      parentReplyId: "seed-reply-12",
      authorId: "seed-user-bob",
      body: "Exactly. The most reliable workaround seemed to be restructuring the route and avoiding the flakiest dev tooling path.",
    },
    {
      id: "seed-reply-14",
      postId: "seed-post-image-bird",
      parentReplyId: null,
      authorId: "seed-user-alice",
      body: "Perfect. This gives us a clean seeded example of a post with an image attachment for demos and screenshots.",
    },
    {
      id: "seed-reply-15",
      postId: "seed-post-testing-plan",
      parentReplyId: null,
      authorId: "seed-user-alice",
      body: "Add search author queries and ranked-content queries to the checklist too. Those are easy to forget when rehearsing the full flow.",
    },
    {
      id: "seed-reply-16",
      postId: "seed-post-testing-mobile",
      parentReplyId: null,
      authorId: "seed-user-cara",
      body: "The responsive wrapping looks good in screenshots, but I want one more pass on the load-more button spacing and the stacked metadata under search result cards.",
    },
  ];

  await prisma.reply.createMany({
    data: replies,
  });

  const votes = [
    {
      userId: "seed-user-admin",
      targetType: VoteTargetType.POST,
      targetId: "seed-post-setup",
      value: 1,
    },
    {
      userId: "seed-user-bob",
      targetType: VoteTargetType.REPLY,
      targetId: "seed-reply-1",
      value: 1,
    },
    {
      userId: "seed-user-alice",
      targetType: VoteTargetType.POST,
      targetId: "seed-post-docker",
      value: -1,
    },
    {
      userId: "seed-user-admin",
      targetType: VoteTargetType.POST,
      targetId: "seed-post-announcement-feedback",
      value: 1,
    },
    {
      userId: "seed-user-bob",
      targetType: VoteTargetType.POST,
      targetId: "seed-post-announcement-feedback",
      value: 1,
    },
    {
      userId: "seed-user-cara",
      targetType: VoteTargetType.POST,
      targetId: "seed-post-design-cards",
      value: 1,
    },
    {
      userId: "seed-user-admin",
      targetType: VoteTargetType.POST,
      targetId: "seed-post-debugging-404",
      value: -1,
    },
    {
      userId: "seed-user-alice",
      targetType: VoteTargetType.POST,
      targetId: "seed-post-debugging-404",
      value: -1,
    },
    {
      userId: "seed-user-dave",
      targetType: VoteTargetType.POST,
      targetId: "seed-post-testing-plan",
      value: 1,
    },
    {
      userId: "seed-user-admin",
      targetType: VoteTargetType.POST,
      targetId: "seed-post-image-bird",
      value: 1,
    },
    {
      userId: "seed-user-cara",
      targetType: VoteTargetType.POST,
      targetId: "seed-post-image-bird",
      value: 1,
    },
    {
      userId: "seed-user-admin",
      targetType: VoteTargetType.REPLY,
      targetId: "seed-reply-12",
      value: 1,
    },
    {
      userId: "seed-user-cara",
      targetType: VoteTargetType.REPLY,
      targetId: "seed-reply-15",
      value: 1,
    },
    {
      userId: "seed-user-bob",
      targetType: VoteTargetType.REPLY,
      targetId: "seed-reply-16",
      value: -1,
    },
  ];

  await prisma.vote.createMany({
    data: votes,
  });

  const birdFilename = "9631b124-6032-4bf4-ba5b-0303b65fa566.jpg";
  const birdRelativePath = path.posix.join("uploads", birdFilename);
  const birdAbsolutePath = path.join(process.cwd(), birdRelativePath);
  const birdStats = await fs.stat(birdAbsolutePath);

  await prisma.attachment.createMany({
    data: [
      {
        id: "seed-attachment-bird-post",
        targetType: AttachmentTargetType.POST,
        targetId: "seed-post-image-bird",
        mimeType: "image/jpeg",
        sizeBytes: birdStats.size,
        storagePath: birdRelativePath,
        originalFilename: "little-bird.jpg",
      },
    ],
  });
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
