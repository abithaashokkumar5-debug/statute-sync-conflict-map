import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  BookOpen,
  Download,
  FileText,
  GitCompare,
  Grid3x3,
  LayoutDashboard,
  Menu,
  Scale,
  ShieldAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  createAmendment,
  deleteLegalDocument,
  getLexforgeWorkspace,
  runConflictAnalysis,
  uploadLegalDocument,
} from "@/lib/lexforge.functions";
import { COMPLIANCE_DISCLAIMER, type ConflictAnalysisRecord } from "@/lib/lexforge-types";
import { downloadComplianceReportPdf } from "@/lib/pdf-utils";
import { DashboardView } from "@/components/lexforge/DashboardView";
import { DocumentAnalyzerView } from "@/components/lexforge/DocumentAnalyzerView";
import { ConflictDetectorView } from "@/components/lexforge/ConflictDetectorView";
import { ConflictMatrixView } from "@/components/lexforge/ConflictMatrixView";
import { CitationExtractorView } from "@/components/lexforge/CitationExtractorView";
import { AmendmentTrackerView } from "@/components/lexforge/AmendmentTrackerView";

const lexforgeQueryOptions = queryOptions({
  queryKey: ["lexforge-workspace"],
  queryFn: () => getLexforgeWorkspace(),
});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LEXFORGE – Cross-Jurisdictional Regulatory Conflict Resolver" },
      {
        name: "description",
        content:
          "AI-powered legal engineering workbench that analyzes product features, maps multi-jurisdictional statutes, detects conflicts, and generates compliant technical solutions.",
      },
      { property: "og:title", content: "LEXFORGE – Cross-Jurisdictional Regulatory Conflict Resolver" },
      {
        property: "og:description",
        content:
          "Cross-jurisdictional regulatory conflict resolver with verbatim statutory citation grounding and downloadable compliance reports.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(lexforgeQueryOptions),
  component: LexforgeApp,
});

type NavTab = "dashboard" | "documents" | "detector" | "matrix" | "citations" | "amendments";

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: "dashboard", label: "Compliance Dashboard", icon: LayoutDashboard },
  { id: "documents", label: "Legal Document Analyzer", icon: FileText },
  { id: "detector", label: "AI Conflict & Solutions", icon: Scale },
  { id: "matrix", label: "Conflict Matrix", icon: Grid3x3 },
  { id: "citations", label: "Citation Extractor", icon: BookOpen },
  { id: "amendments", label: "Amendment Tracker", icon: GitCompare },
];

function LexforgeApp() {
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery(lexforgeQueryOptions);
  const [activeTab, setActiveTab] = useState<NavTab>("dashboard");
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string | null>(
    data.analyses[0]?.id ?? null,
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const uploadDocFn = useServerFn(uploadLegalDocument);
  const deleteDocFn = useServerFn(deleteLegalDocument);
  const runAnalysisFn = useServerFn(runConflictAnalysis);
  const createAmendmentFn = useServerFn(createAmendment);

  const activeAnalysis: ConflictAnalysisRecord | null =
    data.analyses.find((a) => a.id === selectedAnalysisId) ?? data.analyses[0] ?? null;

  async function handleExportPdf(analysis: ConflictAnalysisRecord) {
    try {
      await downloadComplianceReportPdf(analysis, data.documents);
      toast.success("Downloaded LEXFORGE Compliance Engineering PDF Report.");
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate PDF report.");
    }
  }

  async function handleUploadDocument(payload: {
    title: string;
    short_code: string;
    jurisdiction: string;
    sector: string;
    effective_date: string;
    source_filename: string | null;
    raw_text: string;
  }) {
    await uploadDocFn({ data: payload });
    await queryClient.invalidateQueries({ queryKey: ["lexforge-workspace"] });
  }

  async function handleDeleteDocument(id: string) {
    try {
      await deleteDocFn({ data: { id } });
      await queryClient.invalidateQueries({ queryKey: ["lexforge-workspace"] });
      toast.success("Document removed from repository.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete document.");
    }
  }

  async function handleRunAnalysis(payload: {
    feature_title: string;
    feature_description: string;
    jurisdictions: string[];
  }) {
    const created = await runAnalysisFn({ data: payload });
    await queryClient.invalidateQueries({ queryKey: ["lexforge-workspace"] });
    setSelectedAnalysisId(created.id);
  }

  async function handleCreateAmendment(payload: {
    law_name: string;
    jurisdiction: string;
    section_number: string;
    old_version_label: string;
    new_version_label: string;
    old_text: string;
    new_text: string;
    impact_severity: "High" | "Medium" | "Low";
    change_summary: string;
  }) {
    await createAmendmentFn({ data: payload });
    await queryClient.invalidateQueries({ queryKey: ["lexforge-workspace"] });
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-sidebar/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label="Toggle navigation"
              className="rounded-lg border border-border p-2 text-foreground lg:hidden"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <div className="lex-gradient-bg flex h-9 w-9 items-center justify-center rounded-lg text-primary-foreground">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-none tracking-tight">
                <span className="lex-gradient-text">LEXFORGE</span>
              </h1>
              <p className="text-[11px] text-muted-foreground">
                Cross-Jurisdictional Regulatory Conflict Resolver
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeAnalysis && (
              <button
                type="button"
                onClick={() => void handleExportPdf(activeAnalysis)}
                className="lex-gradient-bg inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">PDF Report</span>
              </button>
            )}
          </div>
        </div>

        {/* Persistent Legal Disclaimer Bar */}
        <div className="border-t border-border bg-primary/10 px-4 py-1.5">
          <div className="mx-auto flex max-w-7xl items-center gap-2 text-xs text-foreground/90">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span>{COMPLIANCE_DISCLAIMER}</span>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl flex-col lg:flex-row">
        {/* Sidebar Navigation */}
        <aside
          className={`${
            mobileNavOpen ? "block" : "hidden"
          } w-full shrink-0 border-b border-border bg-sidebar p-4 lg:block lg:min-h-[calc(100vh-88px)] lg:w-64 lg:border-r lg:border-b-0`}
        >
          <nav className="space-y-1" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? "lex-gradient-bg text-primary-foreground"
                      : "text-sidebar-foreground hover:bg-sidebar-accent"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {data.analyses.length > 0 && (
            <div className="mt-6 border-t border-sidebar-border pt-4">
              <label className="block space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Active Analysis
                </span>
                <select
                  value={activeAnalysis?.id ?? ""}
                  onChange={(e) => setSelectedAnalysisId(e.target.value)}
                  className="w-full rounded-lg border border-border bg-input px-2.5 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
                >
                  {data.analyses.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.feature_title}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </aside>

        {/* Main Workspace */}
        <main className="min-w-0 flex-1 p-4 sm:p-6">
          {activeTab === "dashboard" && (
            <DashboardView
              documents={data.documents}
              analyses={data.analyses}
              activeAnalysis={activeAnalysis}
              onSelectAnalysis={(id) => setSelectedAnalysisId(id)}
              onExportPdf={(a) => void handleExportPdf(a)}
              onNavigate={(tab) => setActiveTab(tab as NavTab)}
            />
          )}
          {activeTab === "documents" && (
            <DocumentAnalyzerView
              documents={data.documents}
              onUploadDocument={handleUploadDocument}
              onDeleteDocument={handleDeleteDocument}
            />
          )}
          {activeTab === "detector" && (
            <ConflictDetectorView
              documents={data.documents}
              activeAnalysis={activeAnalysis}
              onRunAnalysis={handleRunAnalysis}
              onExportPdf={(a) => void handleExportPdf(a)}
            />
          )}
          {activeTab === "matrix" && (
            <ConflictMatrixView documents={data.documents} activeAnalysis={activeAnalysis} />
          )}
          {activeTab === "citations" && (
            <CitationExtractorView documents={data.documents} activeAnalysis={activeAnalysis} />
          )}
          {activeTab === "amendments" && (
            <AmendmentTrackerView
              amendments={data.amendments}
              onCreateAmendment={handleCreateAmendment}
            />
          )}
        </main>
      </div>
    </div>
  );
}
