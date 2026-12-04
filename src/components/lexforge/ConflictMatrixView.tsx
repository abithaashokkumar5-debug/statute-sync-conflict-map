import { AlertTriangle, Clock, ShieldAlert, ShieldCheck } from "lucide-react";
import type { ConflictAnalysisRecord, LegalDocument } from "@/lib/lexforge-types";

interface ConflictMatrixViewProps {
  documents: LegalDocument[];
  activeAnalysis: ConflictAnalysisRecord | null;
}

export function ConflictMatrixView({ documents, activeAnalysis }: ConflictMatrixViewProps) {
  const conflicts = activeAnalysis?.result_json.conflicts ?? [];

  const deadlineRows = documents.flatMap((doc) =>
    doc.statutory_sections
      .filter((s) => s.deadline_hours !== null)
      .map((s) => ({
        id: s.id,
        jurisdiction: doc.jurisdiction,
        law: doc.short_code,
        section: s.section_number,
        heading: s.heading,
        hours: s.deadline_hours as number,
      })),
  ).sort((a, b) => a.hours - b.hours);

  const mandatoryRights = documents.flatMap((doc) =>
    doc.statutory_sections
      .filter((s) => s.is_mandatory_right)
      .map((s) => ({
        id: s.id,
        jurisdiction: doc.jurisdiction,
        law: doc.short_code,
        section: s.section_number,
        heading: s.heading,
      })),
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Cross-Jurisdictional Conflict Matrix</h2>
        <p className="text-sm text-muted-foreground">
          Visual comparison of conflicting legal obligations, immutable breach deadlines, and
          protected statutory rights.
        </p>
      </div>

      {/* Conflict Comparison Table */}
      <div className="lex-card overflow-hidden rounded-xl">
        <div className="border-b border-border px-5 py-4">
          <h3 className="text-base font-semibold text-foreground">
            Obligation Conflict Matrix
            {activeAnalysis ? ` — ${activeAnalysis.feature_title}` : ""}
          </h3>
        </div>
        {conflicts.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground">
            No conflicts recorded in the selected analysis. Run the AI Conflict Detector to compare
            obligations.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/40 text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3">Status &amp; Severity</th>
                  <th className="px-4 py-3">Jurisdiction A Obligation</th>
                  <th className="px-4 py-3">Jurisdiction B Obligation</th>
                  <th className="px-4 py-3">Conflict Assessment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {conflicts.map((c) => {
                  const confirmed = c.classification === "Confirmed Conflict";
                  return (
                    <tr key={c.id} className="align-top hover:bg-secondary/20">
                      <td className="px-4 py-4">
                        <div className="font-mono text-xs text-muted-foreground">{c.id}</div>
                        <span
                          className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${
                            confirmed
                              ? "border-destructive/40 bg-destructive/15 text-destructive"
                              : "border-warning/40 bg-warning/15 text-warning"
                          }`}
                        >
                          {confirmed ? (
                            <ShieldAlert className="h-3 w-3" />
                          ) : (
                            <AlertTriangle className="h-3 w-3" />
                          )}
                          {c.classification}
                        </span>
                        <div className="mt-1 text-xs text-muted-foreground">Severity: {c.severity}</div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-xs font-semibold text-primary">
                          {c.jurisdiction_a} · {c.law_a} ({c.section_a})
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-foreground/90">
                          {c.obligation_a}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-xs font-semibold text-accent">
                          {c.jurisdiction_b} · {c.law_b} ({c.section_b})
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-foreground/90">
                          {c.obligation_b}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-xs leading-relaxed text-muted-foreground">
                        {c.analysis}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Guardrails Reference Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="lex-card rounded-xl p-5">
          <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <Clock className="h-4 w-4 text-destructive" />
            Immutable Breach Notification Deadlines
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Strictest-first ordering. LEXFORGE never relaxes or averages statutory breach clocks.
          </p>
          <div className="mt-4 space-y-2.5">
            {deadlineRows.map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/50 p-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-foreground">
                    {row.law} <span className="font-mono text-xs text-accent">{row.section}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {row.jurisdiction} — {row.heading}
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-destructive/40 bg-destructive/15 px-3 py-1 font-mono text-xs font-bold text-destructive">
                  {row.hours >= 48 && row.hours % 24 === 0
                    ? `${row.hours / 24} days (${row.hours}h)`
                    : `${row.hours} hours`}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lex-card rounded-xl p-5">
          <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <ShieldCheck className="h-4 w-4 text-success" />
            Non-Derogable Mandatory Statutory Rights
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Every generated technical solution is constrained to preserve these rights in full.
          </p>
          <div className="mt-4 space-y-2.5">
            {mandatoryRights.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/50 p-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-foreground">
                    {r.law} <span className="font-mono text-xs text-primary">{r.section}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {r.jurisdiction} — {r.heading}
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-success/40 bg-success/15 px-2.5 py-0.5 text-xs font-medium text-success">
                  Protected
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}