import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import type { Database, Json } from "@/integrations/supabase/types";
import {
  AnalysisResultSchema,
  COMPLIANCE_DISCLAIMER,
  validateGroundedCitations,
  type ConflictAnalysisRecord,
  type LegalDocument,
  type LexforgeWorkspaceData,
  type RegulationAmendment,
  type StatutorySection,
} from "./lexforge-types";

function createServerSupabase() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) {
    throw new Error("Backend configuration is missing.");
  }
  return createClient<Database>(url, key, {
    auth: { persistSession: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

async function collectStreamedText(
  stream: AsyncIterable<{ type: string }>,
): Promise<string> {
  let text = "";
  for await (const event of stream) {
    if (
      event.type === "response.output_text.delta" &&
      "delta" in event &&
      typeof event.delta === "string"
    ) {
      text += event.delta;
    }
  }
  return text.trim();
}

export const getLexforgeWorkspace = createServerFn({ method: "GET" }).handler(
  async (): Promise<LexforgeWorkspaceData> => {
    const supabase = createServerSupabase();

    const [docsRes, analysesRes, amendmentsRes] = await Promise.all([
      supabase
        .from("legal_documents")
        .select("*, statutory_sections(*)")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("conflict_analyses")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(25),
      supabase
        .from("regulation_amendments")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    if (docsRes.error) throw new Error(docsRes.error.message);
    if (analysesRes.error) throw new Error(analysesRes.error.message);
    if (amendmentsRes.error) throw new Error(amendmentsRes.error.message);

    const documents: LegalDocument[] = (docsRes.data ?? []).map((doc) => ({
      ...doc,
      statutory_sections: (doc.statutory_sections ?? []) as StatutorySection[],
    }));

    const analyses: ConflictAnalysisRecord[] = (analysesRes.data ?? []).map((row) => ({
      ...row,
      result_json: AnalysisResultSchema.parse(row.result_json),
    }));

    const amendments: RegulationAmendment[] = amendmentsRes.data ?? [];

    return { documents, analyses, amendments };
  },
);

const UploadDocumentInput = z.object({
  title: z.string().trim().min(2, "Document title is required").max(200),
  short_code: z.string().trim().min(2, "Short code is required").max(60),
  jurisdiction: z.string().trim().min(2, "Jurisdiction is required").max(100),
  sector: z.string().trim().min(2).max(80),
  effective_date: z.string().trim().max(40).default(""),
  source_filename: z.string().trim().max(200).nullable().default(null),
  raw_text: z.string().trim().min(30, "Document text must contain at least 30 characters").max(60000),
});

const ExtractedSectionsSchema = z.object({
  sections: z.array(
    z.object({
      section_number: z.string(),
      heading: z.string(),
      verbatim_text: z.string(),
      obligation_type: z.enum(["Mandatory", "Prohibition", "Deadline", "Right"]),
      deadline_hours: z.number().nullable(),
      is_mandatory_right: z.boolean(),
    }),
  ),
});

export const uploadLegalDocument = createServerFn({ method: "POST" })
  .inputValidator((input) => UploadDocumentInput.parse(input))
  .handler(async ({ data }): Promise<LegalDocument> => {
    const supabase = createServerSupabase();

    let extractedSections: z.infer<typeof ExtractedSectionsSchema>["sections"] = [];

    try {
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        instructions:
          "You are a legal engineering parser. Extract statutory sections strictly from the provided legal document text. NEVER fabricate, paraphrase into fake quotes, or invent section numbers. Every verbatim_text must be copied directly from the source text. Extract up to 8 key statutory sections.",
        input: `Extract statutory sections from this uploaded legal text (${data.title}, ${data.jurisdiction}):\n\n${data.raw_text.slice(0, 24000)}`,
        text: {
          format: {
            type: "json_schema",
            name: "extracted_sections",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["sections"],
              properties: {
                sections: {
                  type: "array",
                  items: {
                    type: "object",
                    additionalProperties: false,
                    required: [
                      "section_number",
                      "heading",
                      "verbatim_text",
                      "obligation_type",
                      "deadline_hours",
                      "is_mandatory_right",
                    ],
                    properties: {
                      section_number: { type: "string" },
                      heading: { type: "string" },
                      verbatim_text: { type: "string" },
                      obligation_type: {
                        type: "string",
                        enum: ["Mandatory", "Prohibition", "Deadline", "Right"],
                      },
                      deadline_hours: { type: ["number", "null"] },
                      is_mandatory_right: { type: "boolean" },
                    },
                  },
                },
              },
            },
          },
        },
      });

      const rawJson = await collectStreamedText(stream);
      const parsed = ExtractedSectionsSchema.parse(JSON.parse(rawJson));
      extractedSections = parsed.sections;
    } catch (err) {
      console.error("Section extraction fallback triggered:", err);
      // Deterministic fallback: preserve raw excerpt verbatim if AI extraction fails
      extractedSections = [
        {
          section_number: "Excerpt 1",
          heading: data.title,
          verbatim_text: data.raw_text.slice(0, 1200),
          obligation_type: "Mandatory",
          deadline_hours: null,
          is_mandatory_right: false,
        },
      ];
    }

    const { data: insertedDoc, error: docErr } = await supabase
      .from("legal_documents")
      .insert({
        title: data.title,
        short_code: data.short_code,
        jurisdiction: data.jurisdiction,
        sector: data.sector,
        effective_date: data.effective_date,
        source_filename: data.source_filename,
        raw_text: data.raw_text,
      })
      .select("*")
      .single();

    if (docErr || !insertedDoc) {
      throw new Error(docErr?.message ?? "Failed to store legal document.");
    }

    let insertedSections: StatutorySection[] = [];
    if (extractedSections.length > 0) {
      const { data: secRows, error: secErr } = await supabase
        .from("statutory_sections")
        .insert(
          extractedSections.map((s) => ({
            document_id: insertedDoc.id,
            section_number: s.section_number,
            heading: s.heading,
            verbatim_text: s.verbatim_text,
            obligation_type: s.obligation_type,
            deadline_hours: s.deadline_hours !== null ? Math.round(s.deadline_hours) : null,
            is_mandatory_right: s.is_mandatory_right,
          })),
        )
        .select("*");

      if (secErr) throw new Error(secErr.message);
      insertedSections = (secRows ?? []) as StatutorySection[];
    }

    return {
      ...insertedDoc,
      statutory_sections: insertedSections,
    };
  });

export const deleteLegalDocument = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const supabase = createServerSupabase();
    const { error } = await supabase.from("legal_documents").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { deletedId: data.id };
  });

const RunConflictAnalysisInput = z.object({
  feature_title: z.string().trim().min(3, "Feature title is required").max(160),
  feature_description: z.string().trim().min(15, "Provide a clearer feature description").max(5000),
  jurisdictions: z.array(z.string().trim().min(1)).min(1, "Select at least one jurisdiction"),
});

export const runConflictAnalysis = createServerFn({ method: "POST" })
  .inputValidator((input) => RunConflictAnalysisInput.parse(input))
  .handler(async ({ data }): Promise<ConflictAnalysisRecord> => {
    const supabase = createServerSupabase();

    const { data: docs, error: docsError } = await supabase
      .from("legal_documents")
      .select("*, statutory_sections(*)")
      .in("jurisdiction", data.jurisdictions);

    if (docsError) throw new Error(docsError.message);

    const retrievedSections = (docs ?? []).flatMap((doc) =>
      (doc.statutory_sections ?? []).map((sec) => ({
        id: sec.id,
        law_code: doc.short_code,
        law_title: doc.title,
        jurisdiction: doc.jurisdiction,
        section_number: sec.section_number,
        heading: sec.heading,
        verbatim_text: sec.verbatim_text,
        obligation_type: sec.obligation_type,
        deadline_hours: sec.deadline_hours,
        is_mandatory_right: sec.is_mandatory_right,
      })),
    );

    if (retrievedSections.length === 0) {
      const insufficientResult = {
        disclaimer: COMPLIANCE_DISCLAIMER,
        summary:
          "No statutory sections were found in the repository for the selected jurisdictions. Upload relevant legal documents before running conflict resolution.",
        conflicts: [],
        missing_evidence: [
          {
            topic: "Missing Statutory Corpus",
            reason: `No indexed statutory sections exist for: ${data.jurisdictions.join(", ")}.`,
            required_input: "Upload official legal PDFs for each target jurisdiction in the Document Analyzer.",
          },
        ],
        solutions: [],
      };

      const { data: saved, error: saveErr } = await supabase
        .from("conflict_analyses")
        .insert({
          feature_title: data.feature_title,
          feature_description: data.feature_description,
          jurisdictions: data.jurisdictions,
          compliance_status: "Insufficient Evidence",
          confirmed_conflicts_count: 0,
          potential_conflicts_count: 0,
          missing_evidence_count: 1,
          result_json: insufficientResult as unknown as NonNullable<Json>,
        })
        .select("*")
        .single();

      if (saveErr || !saved) throw new Error(saveErr?.message ?? "Failed to save analysis.");
      return { ...saved, result_json: AnalysisResultSchema.parse(saved.result_json) };
    }

    const corpusText = retrievedSections
      .map(
        (s) =>
          `[SECTION_ID: ${s.id}]\nJurisdiction: ${s.jurisdiction}\nLaw: ${s.law_code} (${s.law_title})\nSection: ${s.section_number} — ${s.heading}\nType: ${s.obligation_type}${s.deadline_hours ? ` | Mandatory Deadline: ${s.deadline_hours} hours` : ""}${s.is_mandatory_right ? " | Mandatory Statutory Right: YES" : ""}\nVerbatim Text: "${s.verbatim_text}"`,
      )
      .join("\n\n---\n\n");

    const systemInstructions = `You are LEXFORGE, an AI Legal Engineering System.
STRICT LEGAL GUARDRAILS (NON-NEGOTIABLE):
1. NEVER generate fake legal citations. Every conflict MUST cite exact SECTION_ID values from the RETRIEVED STATUTORY CORPUS below for both section_a_id and section_b_id.
2. Every legal claim must map strictly to a retrieved statutory section provided in the corpus.
3. Clearly identify missing evidence whenever a jurisdiction, transfer mechanism, consent basis, or statutory text is absent.
4. Explicitly distinguish "Confirmed Conflict" (direct incompatibility between retrieved statutory obligations or between the feature and a mandatory statutory requirement) from "Potential Conflict" (depends on architecture or downstream data flow).
5. NEVER recommend removing mandatory statutory rights (e.g., erasure, deletion, opt-out).
6. NEVER recommend modifying, relaxing, or averaging mandatory breach notification deadlines (e.g., 6 hours CERT-In, 72 hours GDPR, 60 days HIPAA). Always satisfy the strictest deadline while maintaining parallel reporting timers.
7. Set disclaimer to: "${COMPLIANCE_DISCLAIMER}"`;

    let rawJsonText = "";
    try {
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        instructions: systemInstructions,
        input: `PROPOSED PRODUCT FEATURE:\nTitle: ${data.feature_title}\nDescription: ${data.feature_description}\nTarget Jurisdictions: ${data.jurisdictions.join(", ")}\n\nRETRIEVED STATUTORY CORPUS (ONLY CITE THESE EXACT SECTION_IDs):\n\n${corpusText}`,
        text: {
          format: {
            type: "json_schema",
            name: "lexforge_conflict_analysis",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["disclaimer", "summary", "conflicts", "missing_evidence", "solutions"],
              properties: {
                disclaimer: { type: "string" },
                summary: { type: "string" },
                conflicts: {
                  type: "array",
                  items: {
                    type: "object",
                    additionalProperties: false,
                    required: [
                      "id",
                      "title",
                      "classification",
                      "severity",
                      "jurisdiction_a",
                      "law_a",
                      "section_a",
                      "section_a_id",
                      "obligation_a",
                      "jurisdiction_b",
                      "law_b",
                      "section_b",
                      "section_b_id",
                      "obligation_b",
                      "analysis",
                    ],
                    properties: {
                      id: { type: "string" },
                      title: { type: "string" },
                      classification: {
                        type: "string",
                        enum: ["Confirmed Conflict", "Potential Conflict"],
                      },
                      severity: {
                        type: "string",
                        enum: ["Critical", "High", "Medium", "Low"],
                      },
                      jurisdiction_a: { type: "string" },
                      law_a: { type: "string" },
                      section_a: { type: "string" },
                      section_a_id: { type: "string" },
                      obligation_a: { type: "string" },
                      jurisdiction_b: { type: "string" },
                      law_b: { type: "string" },
                      section_b: { type: "string" },
                      section_b_id: { type: "string" },
                      obligation_b: { type: "string" },
                      analysis: { type: "string" },
                    },
                  },
                },
                missing_evidence: {
                  type: "array",
                  items: {
                    type: "object",
                    additionalProperties: false,
                    required: ["topic", "reason", "required_input"],
                    properties: {
                      topic: { type: "string" },
                      reason: { type: "string" },
                      required_input: { type: "string" },
                    },
                  },
                },
                solutions: {
                  type: "array",
                  items: {
                    type: "object",
                    additionalProperties: false,
                    required: [
                      "id",
                      "title",
                      "addresses_conflicts",
                      "architecture_pattern",
                      "steps",
                      "guardrails_preserved",
                    ],
                    properties: {
                      id: { type: "string" },
                      title: { type: "string" },
                      addresses_conflicts: { type: "array", items: { type: "string" } },
                      architecture_pattern: { type: "string" },
                      steps: { type: "array", items: { type: "string" } },
                      guardrails_preserved: { type: "array", items: { type: "string" } },
                    },
                  },
                },
              },
            },
          },
        },
      });

      rawJsonText = await collectStreamedText(stream);
    } catch (err) {
      if (err instanceof GatewayError) {
        console.error("AI Gateway error:", err.code, err.httpStatus, err.message);
        throw new Error(`AI analysis failed (${err.code}). Please try again.`);
      }
      throw err;
    }

    const parsedResult = AnalysisResultSchema.parse(JSON.parse(rawJsonText));
    const grounded = validateGroundedCitations(parsedResult, retrievedSections);

    const confirmedCount = grounded.conflicts.filter(
      (c) => c.classification === "Confirmed Conflict",
    ).length;
    const potentialCount = grounded.conflicts.filter(
      (c) => c.classification === "Potential Conflict",
    ).length;
    const missingCount = grounded.missing_evidence.length;

    const complianceStatus =
      confirmedCount > 0
        ? "Conflict Detected"
        : potentialCount > 0
          ? "Potential Conflict"
          : missingCount > 0
            ? "Insufficient Evidence"
            : "Compliant";

    const { data: saved, error: saveErr } = await supabase
      .from("conflict_analyses")
      .insert({
        feature_title: data.feature_title,
        feature_description: data.feature_description,
        jurisdictions: data.jurisdictions,
        compliance_status: complianceStatus,
        confirmed_conflicts_count: confirmedCount,
        potential_conflicts_count: potentialCount,
        missing_evidence_count: missingCount,
        result_json: grounded as unknown as NonNullable<Json>,
      })
      .select("*")
      .single();

    if (saveErr || !saved) {
      throw new Error(saveErr?.message ?? "Failed to save conflict analysis.");
    }

    return {
      ...saved,
      result_json: AnalysisResultSchema.parse(saved.result_json),
    };
  });

const CreateAmendmentInput = z.object({
  law_name: z.string().trim().min(2).max(160),
  jurisdiction: z.string().trim().min(2).max(100),
  section_number: z.string().trim().min(1).max(80),
  old_version_label: z.string().trim().min(2).max(80),
  new_version_label: z.string().trim().min(2).max(80),
  old_text: z.string().trim().min(10).max(5000),
  new_text: z.string().trim().min(10).max(5000),
  impact_severity: z.enum(["High", "Medium", "Low"]),
  change_summary: z.string().trim().min(5).max(1000),
});

export const createAmendment = createServerFn({ method: "POST" })
  .inputValidator((input) => CreateAmendmentInput.parse(input))
  .handler(async ({ data }): Promise<RegulationAmendment> => {
    const supabase = createServerSupabase();
    const { data: row, error } = await supabase
      .from("regulation_amendments")
      .insert(data)
      .select("*")
      .single();
    if (error || !row) throw new Error(error?.message ?? "Failed to save amendment.");
    return row;
  });