import { PrismaClient } from '@prisma/client';

async function main() {
  const prisma = new PrismaClient();
  const user = await prisma.user.findFirst({
    where: {
      bio: { not: null },
      listings: { some: {} },
    },
    include: { listings: true },
  });
  if (user) {
    console.log(`User: ${user.alias} (ID: ${user.id})`);
    console.log(`Bio: ${user.bio}`);
    console.log(`Listings: ${user.listings.map(l => l.id).join(', ')}`);
  } else {
    console.log('No user found with both a bio and at least one listing.');
  }
  await prisma.$disconnect();
}

main().catch(e => { console.error(e); process.exit(1); });
