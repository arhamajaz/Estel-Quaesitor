import { PrismaClient } from "@prisma/client";
import * as fs from "fs";
import * as path from "path";
import * as readline from "readline";

const prisma = new PrismaClient();

async function main() {
  const filePath = path.join(process.cwd(), "prisma", "data", "train.tsv");
  
  console.log(`Checking for data file at: ${filePath}`);
  
  if (!fs.existsSync(filePath)) {
    console.error(`ERROR: LIAR dataset file not found at ${filePath}`);
    process.exit(1);
  }

  const fileStream = fs.createReadStream(filePath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity,
  });

  let count = 0;
  let batch: any[] = [];
  const BATCH_SIZE = 1000;

  console.log("------------------------------------------");
  console.log("🚀 Starting LIAR Dataset Seeding...");
  console.log("------------------------------------------");

  for await (const line of rl) {
    // LIAR TSV structure (0-indexed):
    // 0: id, 1: label, 2: statement, 3: subject, 4: speaker, 
    // 5: job, 6: state, 7: party, 8-12: counts, 13: context
    const parts = line.split("\t");
    
    // Basic validation: must have at least ID, Label, and Statement
    if (parts.length < 3) continue;

    const claim = {
      liarId: parts[0]?.trim() || "unknown",
      label: parts[1]?.trim() || "unknown",
      statement: parts[2]?.trim() || "",
      speaker: parts[4]?.trim() || null,
      context: parts[13]?.trim() || null,
    };

    // Optimization: Skip empty statements if they exist
    if (!claim.statement) continue;

    batch.push(claim);

    // CRITICAL for Supabase: Batch insert to prevent timeouts
    if (batch.length >= BATCH_SIZE) {
      try {
        await prisma.factCheckClaim.createMany({
          data: batch,
          skipDuplicates: true,
        });
        count += batch.length;
        console.log(`✅ Progress: Inserted ${count} rows...`);
        batch = [];
      } catch (err) {
        console.error("Batch insertion error:", err);
        // Continue to next batch
        batch = [];
      }
    }
  }

  // Final catch-all for remaining rows
  if (batch.length > 0) {
    try {
      await prisma.factCheckClaim.createMany({
        data: batch,
        skipDuplicates: true,
      });
      count += batch.length;
      console.log(`✅ Final batch inserted. Total rows: ${count}`);
    } catch (err) {
      console.error("Final batch insertion error:", err);
    }
  }

  console.log("------------------------------------------");
  console.log("✨ LIAR Seeding Completed Successfully.");
  console.log("------------------------------------------");
}

main()
  .catch((e) => {
    console.error("❌ CRITICAL: Seeding pipeline failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
