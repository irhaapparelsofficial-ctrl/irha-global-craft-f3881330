import { describe, expect, it } from "vitest";
import {
  APEX_ORIGIN,
  buildBreadcrumbListSchema,
  buildCollectionPageSchema,
  buildOrganizationSchema,
  buildManufacturingServiceSchemaOrNull,
  humanizeSlug,
} from "./seoStructuredData";
import type { ProductSlot } from "./catalogTaxonomyManifest";

function approvedSlot(overrides: Partial<ProductSlot> = {}): ProductSlot {
  return {
    referenceCode: "IRHA-SPT-MEN-SHR-001",
    workingTitle: "Men's Football Shorts — Design 01",
    slug: "mens-football-shorts-design-01",
    draftStatus: "approved",
    publicationStatus: "published",
    mediaStatus: "approved",
    ...overrides,
  };
}

describe("seoStructuredData", () => {
  it("BreadcrumbList is 1-indexed with Home first, apex-origin absolute URLs", () => {
    const schema = buildBreadcrumbListSchema(
      "sportswear/men/mens-football-shorts",
    ) as {
      itemListElement: Array<{ position: number; name: string; item: string }>;
    };
    expect(schema.itemListElement[0]).toMatchObject({
      position: 1,
      name: "Home",
      item: `${APEX_ORIGIN}/`,
    });
    expect(schema.itemListElement).toHaveLength(4);
    for (const item of schema.itemListElement) {
      expect(item.item.startsWith(APEX_ORIGIN)).toBe(true);
      expect(item.item).not.toMatch(/www\./);
    }
  });

  it("Organization schema uses legal name and apex origin", () => {
    const org = buildOrganizationSchema() as { name: string; url: string };
    expect(org.name).toBe("Irha Apparels");
    expect(org.url).toBe(`${APEX_ORIGIN}/`);
  });

  it("Service schema returns null unless slot is fully publishable + media approved", () => {
    expect(
      buildManufacturingServiceSchemaOrNull({
        slot: approvedSlot({ draftStatus: "in_review" }),
        familyFullSlugPath: "sportswear/men/mens-football-shorts",
        approvedImageUrl: "https://irhaapparels.com/img/a.jpg",
      }),
    ).toBeNull();
    expect(
      buildManufacturingServiceSchemaOrNull({
        slot: approvedSlot({ mediaStatus: "pending_review" }),
        familyFullSlugPath: "sportswear/men/mens-football-shorts",
        approvedImageUrl: "https://irhaapparels.com/img/a.jpg",
      }),
    ).toBeNull();
    expect(
      buildManufacturingServiceSchemaOrNull({
        slot: approvedSlot(),
        familyFullSlugPath: "sportswear/men/mens-football-shorts",
        approvedImageUrl: undefined,
      }),
    ).toBeNull();
  });

  it("Service schema omits Product commerce markup and fabricated fields", () => {
    const schema = buildManufacturingServiceSchemaOrNull({
      slot: approvedSlot(),
      familyFullSlugPath: "sportswear/men/mens-football-shorts",
      approvedImageUrl: "https://irhaapparels.com/img/a.jpg",
      factualDescription: "B2B manufacturing planned record.",
    }) as Record<string, unknown>;
    expect(schema["@type"]).toBe("Service");
    for (const forbidden of [
      "offers",
      "price",
      "priceCurrency",
      "availability",
      "aggregateRating",
      "review",
      "gtin",
      "gtin13",
      "mpn",
      "sku",
    ]) {
      expect(schema).not.toHaveProperty(forbidden);
    }
    expect(schema.identifier).toBe("IRHA-SPT-MEN-SHR-001");
    expect(schema.url).toBe(
      `${APEX_ORIGIN}/sportswear/men/mens-football-shorts/mens-football-shorts-design-01`,
    );
  });

  it("CollectionPage schema uses apex canonical, no invented fields", () => {
    const c = buildCollectionPageSchema({
      name: "Sportswear",
      fullSlugPath: "sportswear",
    }) as Record<string, string>;
    expect(c["@type"]).toBe("CollectionPage");
    expect(c.url).toBe(`${APEX_ORIGIN}/sportswear`);
  });

  it("humanizeSlug converts hyphenated slugs to title case", () => {
    expect(humanizeSlug("mens-short-lederhosen")).toBe("Mens Short Lederhosen");
    expect(humanizeSlug("bavarian-trachten-wear")).toBe(
      "Bavarian Trachten Wear",
    );
  });
});
