import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * This project no longer ships with mock students/posts/groups — everything
 * is created by real, Google-authenticated users through the app.
 *
 * This file is here as a hook if you ever want to seed reference data
 * (e.g. an official "Campus Announcements" group). It's a no-op by default.
 */
async function main() {
  console.log("No seed data configured — this app is designed to run on real user data only.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
