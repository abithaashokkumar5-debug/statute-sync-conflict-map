import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  HelpCircle,
  Scale,
  ShieldAlert,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ConflictAnalysisRecord, LegalDocument } from "@/lib/lexforge-types";

interface DashboardViewProps {
  documents: LegalDocument[];
  analyses: ConflictAnalysisRecord[];
  activeAnalysis: ConflictAnalysisRecord | null;
  onSelectAnalysis: (id: string) => void;
  onExportPdf: (analysis: ConflictAnalysisRecord) => void;
  onNavigate: (tab: string) => void;
}

const PIE_COLORS = [
  "var(--color-destructive)",
  "var(--color-warning)",
  "var(--color-accent)",
  "var(--color-primary)",
];

export function DashboardView({
  documents,
  analyses,
  activeAnalysis,
  onSelectAnalysis,
  onExportPdf,
  onNavigate,
}: DashboardViewProps) {
  const totalSections = documents.reduce((acc, d) => acc + d.statutory_sections.length, 0);
  const confirmedCount = activeAnalysis?.confirmed_conflicts_count ?? 0;
  const potentialCount = activeAnalysis?.potential_conflicts_count ?? 0;
  const missingCount = activeAnalysis?.missing_evidence_count ?? 0;
  const solutionsCount = activeAnalysis?.result_json.solutions.length ?? 0;

  // Build jurisdiction chart data
  const jurisdictionMap = new Map<string, { jurisdiction: string; sections: number; conflicts: number }>();
  for (const doc of documents) {
    const existing = jurisdictionMap.get(doc.jurisdiction) ?? {
      jurisdiction: doc.jurisdiction.replace("United States (", "US ("),
      sections: 0,
      conflicts: 0,
    };
    existing.sections += doc.statutory_sections.length;
    jurisdictionMap.set(doc.jurisdiction, existing);
  }
  if (activeAnalysis) {
    for (const c of activeAnalysis.result_json.conflicts) {
      for (const j of [c.jurisdiction_a, c.jurisdiction_b]) {
        const existing = jurisdictionMap.get(j) ?? {
          jurisdiction: j.replace("United States (", "US ("),
          sections: 0,
          conflicts: 0,
        };
        existing.conflicts += 1;
        jurisdictionMap.set(j, existing);
      }
    }
  }
  const barData = Array.from(jurisdictionMap.values());

  const pieData = [
    { name: "Confirmed Conflicts", value: confirmedCount },
    { name: "Potential Conflicts", value: potentialCount },
    { name: "Missing Evidence", value: missingCount },
    { name: "Technical Solutions", value: solutionsCount },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Compliance Dashboard</h2>
          <p className="text-sm text-muted-foreground">
            Live regulatory conflict posture mapped strictly to retrieved statutory sections.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate("detector")}
            className="lex-gradient-bg lex-glow inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Scale className="h-4 w-4" />
            New Conflict Analysis
          </button>
          {activeAnalysis && (
            <button
              type="button"
              onClick={() => onExportPdf(activeAnalysis)}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground transition-colors hover:bg-secondary/80"
            >
              <Download className="h-4 w-4" />
              Export PDF Report
            </button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lex-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Indexed Regulations</span>
            <FileText className="h-4 w-4 text-accent" />
          </div>
          <div className="mt-2 text-3xl font-bold text-foreground">{documents.length}</div>
          <p className="mt-1 text-xs text-muted-foreground">
            {totalSections} verified statutory sections
          </p>
        </div>

        <div className="lex-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Confirmed Conflicts</span>
            <ShieldAlert className="h-4 w-4 text-destructive" />
          </div>
          <div className="mt-2 text-3xl font-bold text-destructive">{confirmedCount}</div>
          <p className="mt-1 text-xs text-muted-foreground">Direct statutory incompatibilities</p>
        </div>

        <div className="lex-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Potential Conflicts</span>
            <AlertTriangle className="h-4 w-4 text-warning" />
          </div>
          <div className="mt-2 text-3xl font-bold text-warning">{potentialCount}</div>
          <p className="mt-1 text-xs text-muted-foreground">Architecture-dependent triggers</p>
        </div>

        <div className="lex-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Missing Evidence</span>
            <HelpCircle className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 text-3xl font-bold text-primary">{missingCount}</div>
          <p className="mt-1 text-xs text-muted-foreground">
            {solutionsCount} compliant engineering solutions
          </p>
        </div>
      </div>

      {/* Interactive Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lex-card rounded-xl p-5 lg:col-span-2">
          <h3 className="text-base font-semibold text-foreground">
            Statutory Coverage &amp; Conflicts by Jurisdiction
          </h3>
          <p className="mb-4 text-xs text-muted-foreground">
            Indexed statutory sections vs. active analysis conflict hits per jurisdiction.
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis
                  dataKey="jurisdiction"
                  tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }}
                  axisLine={{ stroke: "var(--color-border)" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }}
                  axisLine={{ stroke: "var(--color-border)" }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--color-popover)",
                    borderColor: "var(--color-border)",
                    borderRadius: "0.5rem",
                    color: "var(--color-foreground)",
                  }}
                />
                <Bar dataKey="sections" name="Statutory Sections" fill="var(--color-accent)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="conflicts" name="Conflict Citations" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lex-card rounded-xl p-5">
          <h3 className="text-base font-semibold text-foreground">Active Analysis Breakdown</h3>
          <p className="mb-4 text-xs text-muted-foreground">
            Confirmed vs. potential findings, gaps, and solutions.
          </p>
          <div className="h-64 w-full">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={4}
                  >
                    {pieData.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--color-popover)",
                      borderColor: "var(--color-border)",
                      borderRadius: "0.5rem",
                      color: "var(--color-foreground)",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                Run an analysis to populate metrics.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Analyses History */}
      <div className="lex-card rounded-xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold text-foreground">Saved Compliance Analyses</h3>
          <span className="text-xs text-muted-foreground">{analyses.length} stored in database</span>
        </div>
        <div className="space-y-3">
          {analyses.map((item) => {
            const isSelected = activeAnalysis?.id === item.id;
            const statusBadge =
              item.compliance_status === "Compliant"
                ? "bg-success/15 text-success border-success/30"
                : item.compliance_status === "Potential Conflict"
                  ? "bg-warning/15 text-warning border-warning/30"
                  : "bg-destructive/15 text-destructive border-destructive/30";

            return (
              <div
                key={item.id}
                className={`flex flex-col gap-3 rounded-lg border p-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                  isSelected ? "border-primary bg-primary/10" : "border-border bg-background/40"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-semibold text-foreground">{item.feature_title}</h4>
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadge}`}>
                      {item.compliance_status}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {item.result_json.summary}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <span>{item.jurisdictions.join(" · ")}</span>
                    <span>•</span>
                    <span>{item.confirmed_conflicts_count} confirmed</span>
                    <span>•</span>
                    <span>{item.potential_conflicts_count} potential</span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectAnalysis(item.id);
                      onNavigate("detector");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground hover:bg-secondary/80"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isSelected ? "Viewing" : "Inspect"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onExportPdf(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PDF
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}