import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // This file is a Prisma seed entry point.
  // Prisma will run it when you execute `npm run prisma:seed`.
  //
  // Its job is to populate the database with data that is useful before the app
  // starts being used, for example:
  // - required system data
  // - default roles or permissions
  // - initial admin/moderator accounts
  // - predefined channels or categories
  //
  // It is NOT part of your normal application runtime.
  // Your real app routes, controllers, auth flow, and business logic do not call
  // this file on normal requests.
  //
  // Right now this scaffold intentionally does not insert any fake/dev records.
  // That keeps the database empty so you can build your real features from
  // scratch without sample data being mixed in.
  //
  // Later, if your completed project needs first-run setup, replace this no-op
  // section with the minimum real initialization your application requires.
  // Examples:
  // - create a single bootstrap admin account from secure env vars
  // - create required built-in channels
  // - insert fixed lookup/config rows your app expects to exist
  //
  // Example shape for real work later:
  // await prisma.user.upsert({
  //   where: { username: process.env.ADMIN_USERNAME! },
  //   update: {},
  //   create: {
  //     username: process.env.ADMIN_USERNAME!,
  //     displayName: "Administrator",
  //     passwordHash: "<insert your real password hash here>",
  //     role: "ADMIN",
  //   },
  // });
  //
  // If your final project does not need any automatic bootstrap data, it is also
  // valid to keep this file as a documented no-op.
  await prisma.$queryRaw`SELECT 1`;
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
