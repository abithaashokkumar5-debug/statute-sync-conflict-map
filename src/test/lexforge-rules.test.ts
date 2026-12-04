import { describe, expect, it } from "vitest";
import {
  COMPLIANCE_DISCLAIMER,
  computeWordDiff,
  detectBreachDeadlineViolations,
  validateGroundedCitations,
  type AnalysisResultPayload,
} from "@/lib/lexforge-types";

describe("LEXFORGE Legal Engineering Guardrails", () => {
  it("filters out fabricated statutory citations and records them as missing evidence", () => {
    const retrievedSections = [
      { id: "sec-gdpr-17", section_number: "Article 17(1)" },
      { id: "sec-certin-4", section_number: "Direction (iv)" },
    ];

    const rawResult: AnalysisResultPayload = {
      disclaimer: "custom",
      summary: "Summary",
      conflicts: [
        {
          id: "CONF-1",
          title: "Grounded conflict",
          classification: "Confirmed Conflict",
          severity: "Critical",
          jurisdiction_a: "India",
          law_a: "CERT-In 2022",
          section_a: "Direction (iv)",
          section_a_id: "sec-certin-4",
          obligation_a: "180 days",
          jurisdiction_b: "European Union",
          law_b: "GDPR",
          section_b: "Article 17(1)",
          section_b_id: "sec-gdpr-17",
          obligation_b: "Erasure",
          analysis: "Direct conflict.",
        },
        {
          id: "CONF-FAKE",
          title: "Fabricated statute claim",
          classification: "Confirmed Conflict",
          severity: "High",
          jurisdiction_a: "Brazil",
          law_a: "LGPD",
          section_a: "Art. 999",
          section_a_id: "non-existent-id",
          obligation_a: "Fake rule",
          jurisdiction_b: "European Union",
          law_b: "GDPR",
          section_b: "Article 17(1)",
          section_b_id: "sec-gdpr-17",
          obligation_b: "Erasure",
          analysis: "Hallucinated.",
        },
      ],
      missing_evidence: [],
      solutions: [],
    };

    const validated = validateGroundedCitations(rawResult, retrievedSections);

    expect(validated.disclaimer).toBe(COMPLIANCE_DISCLAIMER);
    expect(validated.conflicts).toHaveLength(1);
    expect(validated.conflicts[0]?.id).toBe("CONF-1");
    expect(validated.missing_evidence).toHaveLength(1);
    expect(validated.missing_evidence[0]?.topic).toContain("Fabricated statute claim");
  });

  it("flags breach notification workflows that exceed mandatory statutory deadlines", () => {
    const violations = detectBreachDeadlineViolations(48, [
      { id: "s1", law_code: "CERT-In 2022", section_number: "Direction (i)", deadline_hours: 6 },
      { id: "s2", law_code: "GDPR", section_number: "Article 33(1)", deadline_hours: 72 },
      { id: "s3", law_code: "HIPAA", section_number: "45 CFR § 164.404(b)", deadline_hours: 1440 },
    ]);

    expect(violations).toHaveLength(1);
    expect(violations[0]?.law_code).toBe("CERT-In 2022");
    expect(violations[0]?.mandatory_hours).toBe(6);
  });

  it("detects added and removed statutory terms in amendment comparisons", () => {
    const { oldTokens, newTokens } = computeWordDiff(
      "business that sells personal information",
      "business that sells or shares personal information",
    );

    expect(oldTokens.filter((t) => t.kind === "removed")).toHaveLength(0);
    expect(newTokens.filter((t) => t.kind === "added").map((t) => t.text)).toEqual(["or", "shares"]);
  });
});