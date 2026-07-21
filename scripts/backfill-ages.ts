/**
 * Backfill ageAtDeath from SA ID + dateDeceased where age is null.
 * Batched updates for speed.
 *
 * Usage: npx tsx scripts/backfill-ages.ts
 */
import { PrismaClient } from "@prisma/client";
import { ageFromIdAndDeath } from "../src/lib/utils";

const prisma = new PrismaClient();
const BATCH = 200;

async function main() {
  const rows = await prisma.deceased.findMany({
    where: {
      ageAtDeath: null,
      idOrBirthCert: { not: null },
      dateDeceased: { not: null },
    },
    select: { id: true, idOrBirthCert: true, dateDeceased: true },
  });

  const updates: { id: number; age: number }[] = [];
  let skipped = 0;
  for (const row of rows) {
    const age = ageFromIdAndDeath(row.idOrBirthCert, row.dateDeceased);
    if (age == null) {
      skipped++;
      continue;
    }
    updates.push({ id: row.id, age });
  }

  console.log(`Candidates ${rows.length}, will update ${updates.length}, skip ${skipped}`);

  for (let i = 0; i < updates.length; i += BATCH) {
    const chunk = updates.slice(i, i + BATCH);
    await prisma.$transaction(
      chunk.map((u) =>
        prisma.deceased.update({
          where: { id: u.id },
          data: { ageAtDeath: u.age },
        }),
      ),
    );
    console.log(`  ... ${Math.min(i + BATCH, updates.length)}/${updates.length}`);
  }

  console.log(`Updated ${updates.length}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
