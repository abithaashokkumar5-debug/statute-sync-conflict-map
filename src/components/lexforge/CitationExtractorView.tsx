import { useState } from "react";
import { BookOpen, CheckCircle2 } from "lucide-react";
import type { ConflictAnalysisRecord, LegalDocument } from "@/lib/lexforge-types";

interface CitationExtractorViewProps {
  documents: LegalDocument[];
  activeAnalysis: ConflictAnalysisRecord | null;
}

export function CitationExtractorView({ documents, activeAnalysis }: CitationExtractorViewProps) {
  const [scope, setScope] = useState<"active" | "all">("active");
  const [jurisdictionFilter, setJurisdictionFilter] = useState<string>("All");

  const citedIds = new Set<string>();
  if (activeAnalysis) {
    for (const c of activeAnalysis.result_json.conflicts) {
      citedIds.add(c.section_a_id);
      citedIds.add(c.section_b_id);
    }
  }

  const jurisdictions = ["All", ...Array.from(new Set(documents.map((d) => d.jurisdiction)))];

  const rows = documents.flatMap((doc) =>
    doc.statutory_sections.map((sec) => ({
      doc,
      sec,
      isCited: citedIds.has(sec.id),
    })),
  ).filter((item) => {
    if (scope === "active" && activeAnalysis && !item.isCited) return false;
    if (jurisdictionFilter !== "All" && item.doc.jurisdiction !== jurisdictionFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Legal Citation Extractor</h2>
          <p className="text-sm text-muted-foreground">
            Exact law names, section numbers, and verbatim statutory text — zero fabricated
            citations.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setScope("active")}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              scope === "active"
                ? "border-primary bg-primary/20 text-foreground"
                : "border-border bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            Active Analysis Citations ({citedIds.size})
          </button>
          <button
            type="button"
            onClick={() => setScope("all")}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              scope === "all"
                ? "border-primary bg-primary/20 text-foreground"
                : "border-border bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            Full Statutory Corpus
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {jurisdictions.map((j) => (
          <button
            key={j}
            type="button"
            onClick={() => setJurisdictionFilter(j)}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              jurisdictionFilter === j
                ? "border-accent bg-accent/20 text-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {j}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {rows.length === 0 ? (
          <div className="lex-card rounded-xl p-6 text-sm text-muted-foreground">
            No statutory citations match the current filter. Switch to Full Statutory Corpus to view
            all indexed sections.
          </div>
        ) : (
          rows.map(({ doc, sec, isCited }) => (
            <div key={sec.id} className="lex-card rounded-xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <BookOpen className="h-4 w-4 text-primary" />
                  <span className="font-semibold text-foreground">{doc.title}</span>
                  <span className="rounded bg-accent/20 px-2 py-0.5 font-mono text-xs font-semibold text-accent">
                    {sec.section_number}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">
                    {doc.jurisdiction}
                  </span>
                  {isCited && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-success/40 bg-success/15 px-2.5 py-0.5 text-xs font-medium text-success">
                      <CheckCircle2 className="h-3 w-3" />
                      Verified Grounded Citation
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-2 text-sm font-medium text-foreground">{sec.heading}</div>
              <blockquote className="mt-2 rounded-lg border-l-2 border-primary bg-background/60 p-3 font-mono text-xs leading-relaxed text-foreground/90">
                &ldquo;{sec.verbatim_text}&rdquo;
              </blockquote>
              <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                <span>Obligation: {sec.obligation_type}</span>
                {sec.deadline_hours !== null && (
                  <span className="text-destructive">Mandatory Deadline: {sec.deadline_hours} hours</span>
                )}
                {sec.is_mandatory_right && (
                  <span className="text-primary">Mandatory Statutory Right</span>
                )}
                {doc.effective_date && <span>Effective: {doc.effective_date}</span>}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}