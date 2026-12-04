import { z } from "zod";

export const COMPLIANCE_DISCLAIMER =
  "Compliance-engineering draft only — not formal legal counsel. Every legal claim is strictly mapped to retrieved statutory sections in the LEXFORGE repository.";

export interface StatutorySection {
  id: string;
  document_id: string;
  section_number: string;
  heading: string;
  verbatim_text: string;
  obligation_type: string;
  deadline_hours: number | null;
  is_mandatory_right: boolean;
  created_at: string;
}

export interface LegalDocument {
  id: string;
  title: string;
  short_code: string;
  jurisdiction: string;
  sector: string;
  effective_date: string;
  source_filename: string | null;
  raw_text: string;
  created_at: string;
  statutory_sections: StatutorySection[];
}

export const ConflictItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  classification: z.enum(["Confirmed Conflict", "Potential Conflict"]),
  severity: z.enum(["Critical", "High", "Medium", "Low"]),
  jurisdiction_a: z.string(),
  law_a: z.string(),
  section_a: z.string(),
  section_a_id: z.string(),
  obligation_a: z.string(),
  jurisdiction_b: z.string(),
  law_b: z.string(),
  section_b: z.string(),
  section_b_id: z.string(),
  obligation_b: z.string(),
  analysis: z.string(),
});

export const MissingEvidenceSchema = z.object({
  topic: z.string(),
  reason: z.string(),
  required_input: z.string(),
});

export const SolutionItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  addresses_conflicts: z.array(z.string()),
  architecture_pattern: z.string(),
  steps: z.array(z.string()),
  guardrails_preserved: z.array(z.string()),
});

export const AnalysisResultSchema = z.object({
  disclaimer: z.string(),
  summary: z.string(),
  conflicts: z.array(ConflictItemSchema),
  missing_evidence: z.array(MissingEvidenceSchema),
  solutions: z.array(SolutionItemSchema),
});

export type ConflictItem = z.infer<typeof ConflictItemSchema>;
export type MissingEvidenceItem = z.infer<typeof MissingEvidenceSchema>;
export type SolutionItem = z.infer<typeof SolutionItemSchema>;
export type AnalysisResultPayload = z.infer<typeof AnalysisResultSchema>;

export interface ConflictAnalysisRecord {
  id: string;
  feature_title: string;
  feature_description: string;
  jurisdictions: string[];
  compliance_status: string;
  confirmed_conflicts_count: number;
  potential_conflicts_count: number;
  missing_evidence_count: number;
  result_json: AnalysisResultPayload;
  created_at: string;
}

export interface RegulationAmendment {
  id: string;
  law_name: string;
  jurisdiction: string;
  section_number: string;
  old_version_label: string;
  new_version_label: string;
  old_text: string;
  new_text: string;
  impact_severity: string;
  change_summary: string;
  created_at: string;
}

export interface LexforgeWorkspaceData {
  documents: LegalDocument[];
  analyses: ConflictAnalysisRecord[];
  amendments: RegulationAmendment[];
}

/**
 * Grounding guard: ensures every cited statutory section ID in an AI analysis
 * actually exists in the retrieved statutory sections set. Any ungrounded item
 * is rejected and moved into missing_evidence so fake citations are never shown.
 */
export function validateGroundedCitations(
  result: AnalysisResultPayload,
  retrievedSections: Pick<StatutorySection, "id" | "section_number">[],
): AnalysisResultPayload {
  const validIds = new Set(retrievedSections.map((s) => s.id));
  const groundedConflicts: ConflictItem[] = [];
  const extraMissing: MissingEvidenceItem[] = [];

  for (const conflict of result.conflicts) {
    const aValid = validIds.has(conflict.section_a_id);
    const bValid = validIds.has(conflict.section_b_id);
    if (aValid && bValid) {
      groundedConflicts.push(conflict);
    } else {
      extraMissing.push({
        topic: `Unverified citation filtered: ${conflict.title}`,
        reason:
          "A candidate conflict referenced a statutory section not present in the retrieved repository and was excluded by the anti-hallucination guardrail.",
        required_input: `Upload the official statutory PDF covering ${!aValid ? `${conflict.law_a} ${conflict.section_a}` : `${conflict.law_b} ${conflict.section_b}`} to verify this claim.`,
      });
    }
  }

  return {
    ...result,
    disclaimer: COMPLIANCE_DISCLAIMER,
    conflicts: groundedConflicts,
    missing_evidence: [...result.missing_evidence, ...extraMissing],
  };
}

/**
 * Checks whether a proposed breach notification window (in hours) violates any
 * mandatory statutory breach notification deadline in the retrieved sections.
 */
export function detectBreachDeadlineViolations(
  proposedHours: number,
  sections: Array<Pick<StatutorySection, "id" | "section_number" | "deadline_hours"> & { law_code: string }>,
): Array<{ section_id: string; law_code: string; section_number: string; mandatory_hours: number }> {
  if (!Number.isFinite(proposedHours) || proposedHours <= 0) return [];
  return sections
    .filter((s) => s.deadline_hours !== null && proposedHours > s.deadline_hours)
    .map((s) => ({
      section_id: s.id,
      law_code: s.law_code,
      section_number: s.section_number,
      mandatory_hours: s.deadline_hours as number,
    }));
}

export interface DiffToken {
  text: string;
  kind: "same" | "removed" | "added";
}

/**
 * Simple word-level LCS diff for comparing old and updated statutory text.
 */
export function computeWordDiff(oldText: string, newText: string): { oldTokens: DiffToken[]; newTokens: DiffToken[] } {
  const a = oldText.trim().split(/\s+/).filter(Boolean);
  const b = newText.trim().split(/\s+/).filter(Boolean);
  const m = a.length;
  const n = b.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      const row = dp[i]!;
      if (a[i] === b[j]) {
        row[j] = (dp[i + 1]?.[j + 1] ?? 0) + 1;
      } else {
        row[j] = Math.max(dp[i + 1]?.[j] ?? 0, row[j + 1] ?? 0);
      }
    }
  }

  const oldTokens: DiffToken[] = [];
  const newTokens: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      oldTokens.push({ text: a[i]!, kind: "same" });
      newTokens.push({ text: b[j]!, kind: "same" });
      i++;
      j++;
    } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0)) {
      oldTokens.push({ text: a[i]!, kind: "removed" });
      i++;
    } else {
      newTokens.push({ text: b[j]!, kind: "added" });
      j++;
    }
  }
  while (i < m) {
    oldTokens.push({ text: a[i]!, kind: "removed" });
    i++;
  }
  while (j < n) {
    newTokens.push({ text: b[j]!, kind: "added" });
    j++;
  }

  return { oldTokens, newTokens };
}