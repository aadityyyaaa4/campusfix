import { readFile } from "node:fs/promises";
import { colleges } from "./drizzle/schema";
import { getDb } from "./server/db";

type DirectoryManifest = {
  sourceYear: string;
  institutes: Array<{
    capInstituteCode: string;
    name: string;
    district: string;
  }>;
};

const SYSTEM_DIRECTORY_IMPORT_USER_ID = 0;

function slugFor(name: string, instituteCode: string) {
  const base = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72)
    .replace(/-+$/g, "");
  return `${base}-${instituteCode.toLowerCase()}`;
}

async function main() {
  const manifest = JSON.parse(
    await readFile(
      new URL("./data/pune-engineering-colleges-2025-26.json", import.meta.url),
      "utf8"
    )
  ) as DirectoryManifest;
  if (!manifest.sourceYear || manifest.institutes.length === 0)
    throw new Error("The verified college directory manifest is empty.");
  if (manifest.institutes.some(row => row.district !== "Pune"))
    throw new Error("Refusing to seed a college outside Pune district.");

  const db = await getDb();
  if (!db) throw new Error("Database is not available.");

  const result = await db.transaction(async tx => {
    const existing = await tx
      .select({ id: colleges.id, name: colleges.name, slug: colleges.slug })
      .from(colleges);
    const bySlug = new Map(existing.map(row => [row.slug, row]));
    const byName = new Map(existing.map(row => [row.name, row]));
    const rowsToInsert: Array<{
      name: string;
      slug: string;
      createdByUserId: number;
    }> = [];

    for (const institute of manifest.institutes) {
      const slug = slugFor(institute.name, institute.capInstituteCode);
      const matchingSlug = bySlug.get(slug);
      if (matchingSlug) {
        if (matchingSlug.name !== institute.name)
          throw new Error(`Slug conflict for CAP code ${institute.capInstituteCode}.`);
        continue;
      }
      const matchingName = byName.get(institute.name);
      if (matchingName)
        throw new Error(
          `College name already exists under a different slug: ${institute.name}`
        );
      rowsToInsert.push({
        name: institute.name,
        slug,
        // System import sentinel. This does not create a user or staff membership.
        createdByUserId: SYSTEM_DIRECTORY_IMPORT_USER_ID,
      });
    }

    if (rowsToInsert.length) await tx.insert(colleges).values(rowsToInsert);
    return { inserted: rowsToInsert.length, existingRows: existing.length };
  });

  const finalCount = await db
    .select({ id: colleges.id, name: colleges.name, slug: colleges.slug })
    .from(colleges);
  console.log(
    JSON.stringify(
      {
        sourceYear: manifest.sourceYear,
        directoryRowsInserted: result.inserted,
        directoryRowsAlreadyPresent: manifest.institutes.length - result.inserted,
        totalCollegeRows: finalCount.length,
        reportsModified: 0,
        staffMembershipsCreated: 0,
      },
      null,
      2
    )
  );
}

main().catch(error => {
  console.error("Pune college directory seed failed:", error);
  process.exitCode = 1;
});
