import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const source = resolve("public/catalog-route-manifest.json");
const target = resolve("dist/catalog-route-manifest.json");

if (!existsSync(source)) {
  throw new Error("Buyer-ready catalogue manifest was not generated in public/");
}

mkdirSync(dirname(target), { recursive: true });
copyFileSync(source, target);

const payload = JSON.parse(readFileSync(target, "utf8"));
if (payload?.schemaVersion !== 1 || payload?.productCount !== 254 || payload?.products?.length !== 254) {
  throw new Error("Copied buyer-ready catalogue manifest is incomplete");
}

// Apply reviewed content after copying the frozen catalogue snapshot, before crawler shells are generated.
const reviewed = JSON.parse(readFileSync(resolve("src/lib/reviewedProductCopy.json"), "utf8"));
const forbidden = /oeko|bsci|sedex|iso 9001|gots|wrap|reach certified|guaranteed delivery|guaranteed lead time|free shipping/i;
const seen = new Set();
for (const entry of reviewed) {
  const row = payload.products.find((p) => p.reference_code === entry.code && p.canonical_path === entry.path && p.product_name === entry.name && p.product_slug === entry.slug && p.main_category_slug === entry.category);
  if (!row || seen.has(entry.code) || !entry.description || !entry.material || forbidden.test(entry.description + " " + entry.material)) throw new Error("Invalid reviewed product entry: " + entry.code);
  seen.add(entry.code);
  if (typeof row.body_text !== "string" || !row.body_text.includes(row.opening_answer) || !row.body_text.includes(row.material_guidance)) throw new Error("Reviewed content body contract failed: " + entry.code);
  const opening = row.opening_answer;
  if (!row.body_text.includes(entry.description)) row.body_text = row.body_text.replace(opening, opening + "\n\n" + entry.description);
  row.body_text = row.body_text.replace(row.material_guidance, entry.material);
  row.product_description = entry.description;
  row.material_guidance = entry.material;
}
writeFileSync(target, JSON.stringify(payload, null, 2) + "\n", "utf8");
console.log("Copied and verified the 254-product buyer-ready catalogue manifest; applied " + seen.size + " reviewed product entries in dist/");
