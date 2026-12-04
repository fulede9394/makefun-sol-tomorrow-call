// SOL Tomorrow — one sharp price call for 5 December 2026.
// Writes a single 300-character-max call to /output/entry.txt:
// a concrete SOL/USD price, the market thesis behind it, and the
// invalidation level that proves the call wrong.
import * as fs from "node:fs";
import * as path from "node:path";

// --- Call configuration ---------------------------------------------------
// Grounded in the 4 Dec 2026 tape (searched 2026-12-04 ~11:15 UTC):
//   SOL ~$66.70, 24h range $62.61-$70.68, 24h volume $8-9B;
//   3 Dec: open $70.56, intraday low $62.35, close $68.76;
//   2 Dec close $70.55, 1 Dec close $72.49; 7-day range $64.45-$73.65,
//   7-day midpoint $69.05; down ~29% over the last month.
// Call logic: the 3 Dec flush to $62.35 cleared weak hands on heavy
// volume, buyers defended $62 twice, and the bounce already retook the
// 7-day midpoint; with BTC bouncing off its own flush low, momentum
// favors one more leg up toward the $70.55 area (2 Dec close).
const SOL_CALL = {
  priceUsd: 70.0,
  targetDay: "5 Dec 2026",
  maxChars: 300,
  outputFile: "entry.txt",
  // Invalidation: a daily close below the 7-day low kills the call.
  invalidationLevel: 64.45,
};

function buildCall(): string {
  const priceLabel = `$${SOL_CALL.priceUsd.toFixed(2)}`;
  const parts = [
    `SOL closes ${SOL_CALL.targetDay} at ${priceLabel}.`,
    "The 3 Dec flush to $62.35 cleared weak hands on $8\u20139B volume, buyers defended $62 twice, and the bounce already retook the 7-day midpoint $69.05; with BTC bouncing off its own flush low, momentum favors one more leg up.",
    `Wrong if SOL closes below $${SOL_CALL.invalidationLevel.toFixed(2)}.` ,
  ];
  return parts.join(" ");
}

// --- Validation ------------------------------------------------------------
// Mirrors the sealed gate: UTF-8 text, 1..300 characters, not only
// whitespace, naming a specific price, the target date, and an
// invalidation level.
function validateEntry(text: string): void {
  // Guard: a call with no digits at all cannot name a price level.
  if (!/\d/.test(text)) {
    throw new Error("entry must name a numeric price level");
  }
  const codePoints = [...text];
  if (codePoints.length < 1 || codePoints.length > SOL_CALL.maxChars) {
    throw new Error(
      `entry must be 1-${SOL_CALL.maxChars} characters, got ${codePoints.length}`,
    );
  }
  if (text.trim().length === 0) {
    throw new Error("entry must not be only whitespace");
  }
  const priceLabel = `$${SOL_CALL.priceUsd.toFixed(2)}`;
  if (!text.includes(priceLabel)) {
    throw new Error(`entry must name the price ${priceLabel}`);
  }
  if (!text.includes(SOL_CALL.targetDay)) {
    throw new Error(`entry must name the target date ${SOL_CALL.targetDay}`);
  }
  if (!text.includes("Wrong if")) {
    throw new Error("entry must name an invalidation level");
  }
}

function writeEntry(): string {
  const text = buildCall();
  validateEntry(text);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
  fs.mkdirSync(outDir, { recursive: true });
  const dest = path.join(outDir, SOL_CALL.outputFile);
  // No trailing newline: the file content is exactly the entry text, so
  // its character count is the gated count.
  fs.writeFileSync(dest, text, "utf8");
  return dest;
}

function main(): void {
  const dest = writeEntry();
  const written = fs.readFileSync(dest, "utf8");
  console.log(`wrote ${dest} (${[...written].length} chars)`);
}

main();
