import { describe, expect, it } from "vitest";
import reviewedProductCopy from "./reviewedProductCopy.json";
import { resolveBuyerReadyProductContent, hasBlockedBuyerReadyTerm } from "./buyerReadyProductContent";

describe("reviewed buyer content parity", () => {
  it("uses exact reviewed product descriptions while retaining generated buyer FAQs", () => {
    expect(reviewedProductCopy).toHaveLength(8);
    for (const item of reviewedProductCopy) {
      const input = { name: item.name, slug: item.slug, mainCategorySlug: item.category, description: "unreviewed database text" };
      const content = resolveBuyerReadyProductContent(input);
      expect(content.productDescription).toBe(item.description);
      expect(content.materialGuidance).toBe(item.material);
      expect(content.bodyText).toContain(item.description);
      expect(content.faqs.length).toBeGreaterThanOrEqual(2);
      expect(hasBlockedBuyerReadyTerm(item.description + item.material)).toBe(false);
    }
  });
  it("retains safe generated fallback for mismatched identity and unreviewed content", () => {
    const entry = reviewedProductCopy[0];
    const content = resolveBuyerReadyProductContent({ name: entry.name, slug: entry.slug, mainCategorySlug: "sportswear", description: "guaranteed delivery" });
    expect(content.productDescription).not.toBe(entry.description);
    expect(content.productDescription).not.toContain("guaranteed delivery");
  });
});
