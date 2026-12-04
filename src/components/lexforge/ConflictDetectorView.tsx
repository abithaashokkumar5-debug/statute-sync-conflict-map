import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Download,
  HelpCircle,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import type { ConflictAnalysisRecord, LegalDocument } from "@/lib/lexforge-types";

interface ConflictDetectorViewProps {
  documents: LegalDocument[];
  activeAnalysis: ConflictAnalysisRecord | null;
  onRunAnalysis: (payload: {
    feature_title: string;
    feature_description: string;
    jurisdictions: string[];
  }) => Promise<void>;
  onExportPdf: (analysis: ConflictAnalysisRecord) => void;
}

const DEMO_PRESETS = [
  {
    label: "Global Telemetry & 48h Breach Pipeline",
    title: "Unified Global Telemetry & Incident Logging Pipeline",
    description:
      "Centralize user session logs (IP addresses, user IDs, device fingerprints) from EU, India, and California users into a single US-East analytics lake with 30-day automatic purge and a unified 48-hour incident reporting workflow.",
    jurisdictions: ["European Union", "India", "United States (California)"],
  },
  {
    label: "Cross-Border AI Health Assistant",
    title: "Cross-Border Patient Triage & Behavioral Ads Sharing",
    description:
      "Store patient intake records from US, EU, and Indian clinics in a single multi-tenant US database without per-user deletion endpoints, share anonymized-ish usage events with third-party ad partners, and notify regulators within 30 days of any security breach.",
    jurisdictions: ["European Union", "India", "United States (Federal)", "United States (California)"],
  },
];

export function ConflictDetectorView({
  documents,
  activeAnalysis,
  onRunAnalysis,
  onExportPdf,
}: ConflictDetectorViewProps) {
  const availableJurisdictions = Array.from(new Set(documents.map((d) => d.jurisdiction)));
  const [featureTitle, setFeatureTitle] = useState(DEMO_PRESETS[0]!.title);
  const [featureDescription, setFeatureDescription] = useState(DEMO_PRESETS[0]!.description);
  const [selectedJurisdictions, setSelectedJurisdictions] = useState<string[]>(
    availableJurisdictions.slice(0, 3),
  );
  const [running, setRunning] = useState(false);

  function toggleJurisdiction(j: string) {
    setSelectedJurisdictions((prev) =>
      prev.includes(j) ? prev.filter((item) => item !== j) : [...prev, j],
    );
  }

  async function handleRun(e: FormEvent) {
    e.preventDefault();
    if (selectedJurisdictions.length === 0) {
      toast.error("Select at least one jurisdiction to analyze.");
      return;
    }
    setRunning(true);
    try {
      await onRunAnalysis({
        feature_title: featureTitle.trim(),
        feature_description: featureDescription.trim(),
        jurisdictions: selectedJurisdictions,
      });
      toast.success("AI conflict analysis completed and grounded to retrieved statutes.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Conflict analysis failed.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">
            AI Conflict Detector &amp; Solution Generator
          </h2>
          <p className="text-sm text-muted-foreground">
            Analyze proposed product features strictly against indexed statutory sections and
            generate compliant technical architectures.
          </p>
        </div>
        {activeAnalysis && (
          <button
            type="button"
            onClick={() => onExportPdf(activeAnalysis)}
            className="inline-flex items-center gap-2 self-start rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground hover:bg-secondary/80 sm:self-center"
          >
            <Download className="h-4 w-4" />
            Download PDF Report
          </button>
        )}
      </div>

      {/* Input Form */}
      <form onSubmit={handleRun} className="lex-card space-y-4 rounded-xl p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Demo scenarios:</span>
          {DEMO_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setFeatureTitle(preset.title);
                setFeatureDescription(preset.description);
                setSelectedJurisdictions(
                  preset.jurisdictions.filter((j) => availableJurisdictions.includes(j)),
                );
              }}
              className="rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground hover:border-primary/60"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">Proposed Product Feature *</span>
          <input
            type="text"
            required
            value={featureTitle}
            onChange={(e) => setFeatureTitle(e.target.value)}
            placeholder="e.g., Global Customer Analytics & 48-Hour Breach Reporting"
            className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            Technical Architecture &amp; Data Flow Description *
          </span>
          <textarea
            rows={4}
            required
            value={featureDescription}
            onChange={(e) => setFeatureDescription(e.target.value)}
            placeholder="Describe where data is collected, stored, transferred, retained, deleted, and how incidents are reported..."
            className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
          />
        </label>

        <div className="space-y-2">
          <span className="text-xs font-medium text-muted-foreground">Target Jurisdictions *</span>
          <div className="flex flex-wrap gap-2">
            {availableJurisdictions.map((j) => {
              const active = selectedJurisdictions.includes(j);
              return (
                <button
                  key={j}
                  type="button"
                  onClick={() => toggleJurisdiction(j)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-primary bg-primary/20 text-foreground"
                      : "border-border bg-background/40 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {j}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={running}
            className="lex-gradient-bg lex-glow inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {running ? "Analyzing Statutory Sections..." : "Run AI Conflict Analysis"}
          </button>
        </div>
      </form>

      {/* Active Analysis Results */}
      {activeAnalysis && (
        <div className="space-y-6">
          <div className="lex-gradient-subtle rounded-xl border border-primary/30 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-foreground">{activeAnalysis.feature_title}</h3>
              <span className="rounded-full border border-primary/40 bg-primary/20 px-3 py-1 text-xs font-semibold text-foreground">
                {activeAnalysis.compliance_status}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-foreground/90">
              {activeAnalysis.result_json.summary}
            </p>
          </div>

          {/* Detected Conflicts */}
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
              <ShieldAlert className="h-4 w-4 text-destructive" />
              Detected Regulatory Conflicts ({activeAnalysis.result_json.conflicts.length})
            </h3>
            {activeAnalysis.result_json.conflicts.map((conflict) => {
              const isConfirmed = conflict.classification === "Confirmed Conflict";
              return (
                <div key={conflict.id} className="lex-card rounded-xl p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">{conflict.id}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        isConfirmed
                          ? "border-destructive/40 bg-destructive/15 text-destructive"
                          : "border-warning/40 bg-warning/15 text-warning"
                      }`}
                    >
                      {isConfirmed ? (
                        <ShieldAlert className="h-3 w-3" />
                      ) : (
                        <AlertTriangle className="h-3 w-3" />
                      )}
                      {conflict.classification}
                    </span>
                    <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">
                      Severity: {conflict.severity}
                    </span>
                  </div>
                  <h4 className="mt-2 text-base font-semibold text-foreground">{conflict.title}</h4>

                  <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="rounded-lg border border-border bg-background/50 p-3">
                      <div className="flex items-center justify-between text-xs font-semibold text-primary">
                        <span>{conflict.jurisdiction_a}</span>
                        <span className="font-mono">
                          {conflict.law_a} · {conflict.section_a}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-muted-foreground">{conflict.obligation_a}</p>
                    </div>
                    <div className="rounded-lg border border-border bg-background/50 p-3">
                      <div className="flex items-center justify-between text-xs font-semibold text-accent">
                        <span>{conflict.jurisdiction_b}</span>
                        <span className="font-mono">
                          {conflict.law_b} · {conflict.section_b}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-muted-foreground">{conflict.obligation_b}</p>
                    </div>
                  </div>

                  <p className="mt-3 text-sm text-foreground/90">{conflict.analysis}</p>
                </div>
              );
            })}
          </div>

          {/* Missing Evidence */}
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
              <HelpCircle className="h-4 w-4 text-warning" />
              Missing Evidence &amp; Verification Gaps ({activeAnalysis.result_json.missing_evidence.length})
            </h3>
            {activeAnalysis.result_json.missing_evidence.length === 0 ? (
              <div className="lex-card rounded-xl p-4 text-sm text-muted-foreground">
                No missing statutory evidence detected for this scope.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {activeAnalysis.result_json.missing_evidence.map((gap, i) => (
                  <div key={`${gap.topic}-${i}`} className="lex-card rounded-xl border-warning/30 p-4">
                    <div className="text-sm font-semibold text-warning">{gap.topic}</div>
                    <p className="mt-1 text-xs text-muted-foreground">{gap.reason}</p>
                    <p className="mt-2 rounded bg-background/60 p-2 text-xs text-foreground">
                      <strong className="text-foreground">Required Input:</strong> {gap.required_input}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI Solution Generator Output */}
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
              <Cpu className="h-4 w-4 text-success" />
              AI Compliant Technical Solutions ({activeAnalysis.result_json.solutions.length})
            </h3>
            {activeAnalysis.result_json.solutions.map((sol) => (
              <div key={sol.id} className="lex-card rounded-xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs text-accent">{sol.id}</span>
                    <h4 className="text-base font-semibold text-foreground">{sol.title}</h4>
                  </div>
                  <span className="rounded-full bg-accent/15 px-3 py-1 text-xs font-medium text-accent">
                    {sol.architecture_pattern}
                  </span>
                </div>
                <ul className="mt-3 space-y-2">
                  {sol.steps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-foreground/90">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                  {sol.guardrails_preserved.map((g, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded-full border border-success/30 bg-success/10 px-2.5 py-0.5 text-xs text-success"
                    >
                      <ShieldCheck className="h-3 w-3" />
                      {g}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}