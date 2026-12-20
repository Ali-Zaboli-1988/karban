import { PrismaClient } from "@prisma/client";
import { MeiliSearch } from "meilisearch";
import { normalizeFa } from "../src/common/normalize-fa";

const prisma = new PrismaClient();
const client = new MeiliSearch({
  host: process.env.MEILI_URL || "http://localhost:7700",
  apiKey: process.env.MEILI_KEY || "dev-master-key",
});

async function main() {
  const index = client.index("jobs");
  await index.updateSettings({
    searchableAttributes: ["titleNorm", "descriptionNorm", "companyName", "categoryName"],
    filterableAttributes: ["status", "citySlug", "categorySlug", "workType", "remoteType", "isFeatured"],
    sortableAttributes: ["publishedAt", "salaryMax", "isFeatured"],
  });

  const jobs = await prisma.job.findMany({
    where: { status: "PUBLISHED", deletedAt: null },
    include: { company: true, city: true, category: true },
  });

  const docs = jobs.map((j) => ({
    id: j.id,
    slug: j.slug,
    title: j.title,
    titleNorm: normalizeFa(j.title),
    descriptionNorm: normalizeFa(j.description || ""),
    companyName: j.company?.nameFa || "",
    categoryName: j.category?.nameFa || "",
    citySlug: j.city?.slug || "",
    categorySlug: j.category?.slug || "",
    workType: j.workType,
    remoteType: j.remoteType,
    salaryMin: j.salaryMin,
    salaryMax: j.salaryMax,
    isFeatured: j.isFeatured,
    publishedAt: j.publishedAt,
    status: j.status,
  }));

  await index.addDocuments(docs);
  console.log("Reindexed " + docs.length + " jobs");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
