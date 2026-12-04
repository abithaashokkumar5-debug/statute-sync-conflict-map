import { useState, type ChangeEvent, type FormEvent } from "react";
import { FileText, Loader2, Trash2, Upload, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import type { LegalDocument } from "@/lib/lexforge-types";
import { extractPdfTextFromFile } from "@/lib/pdf-utils";

interface DocumentAnalyzerViewProps {
  documents: LegalDocument[];
  onUploadDocument: (payload: {
    title: string;
    short_code: string;
    jurisdiction: string;
    sector: string;
    effective_date: string;
    source_filename: string | null;
    raw_text: string;
  }) => Promise<void>;
  onDeleteDocument: (id: string) => Promise<void>;
}

export function DocumentAnalyzerView({
  documents,
  onUploadDocument,
  onDeleteDocument,
}: DocumentAnalyzerViewProps) {
  const [title, setTitle] = useState("");
  const [shortCode, setShortCode] = useState("");
  const [jurisdiction, setJurisdiction] = useState("European Union");
  const [sector, setSector] = useState("Data Privacy");
  const [effectiveDate, setEffectiveDate] = useState("2025-01-01");
  const [sourceFilename, setSourceFilename] = useState<string | null>(null);
  const [rawText, setRawText] = useState("");
  const [extractingPdf, setExtractingPdf] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [expandedDocId, setExpandedDocId] = useState<string | null>(documents[0]?.id ?? null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setSourceFilename(file.name);
    if (!title) {
      setTitle(file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " "));
    }

    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      setExtractingPdf(true);
      try {
        const extracted = await extractPdfTextFromFile(file);
        if (extracted.length < 30) {
          toast.error("Could not extract readable text from this PDF. Paste statutory text below.");
        } else {
          setRawText(extracted);
          toast.success(`Extracted ${extracted.length.toLocaleString()} characters from ${file.name}`);
        }
      } catch (err) {
        console.error(err);
        toast.error("PDF parsing failed. You can paste the statutory text directly.");
      } finally {
        setExtractingPdf(false);
      }
    } else {
      const text = await file.text();
      setRawText(text);
      toast.success(`Loaded ${file.name}`);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (title.trim().length < 2 || shortCode.trim().length < 2 || rawText.trim().length < 30) {
      toast.error("Provide a title, short code, and at least 30 characters of statutory text.");
      return;
    }
    setSubmitting(true);
    try {
      await onUploadDocument({
        title: title.trim(),
        short_code: shortCode.trim(),
        jurisdiction: jurisdiction.trim(),
        sector: sector.trim(),
        effective_date: effectiveDate.trim(),
        source_filename: sourceFilename,
        raw_text: rawText.trim(),
      });
      setTitle("");
      setShortCode("");
      setSourceFilename(null);
      setRawText("");
      toast.success("Legal document indexed and statutory sections extracted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to index legal document.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Legal Document Analyzer</h2>
        <p className="text-sm text-muted-foreground">
          Upload official legal PDFs or statutory text. LEXFORGE extracts verbatim sections and stores
          them for grounded conflict analysis.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="lex-card space-y-4 rounded-xl p-5">
        <div className="flex flex-col gap-3 rounded-lg border border-dashed border-primary/50 bg-primary/5 p-5 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <div className="flex items-center gap-3">
            <div className="lex-gradient-bg flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-primary-foreground">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-foreground">
                {sourceFilename ? `Selected: ${sourceFilename}` : "Upload Legal PDF or Text File"}
              </div>
              <div className="text-xs text-muted-foreground">
                Extracts real text from PDF pages directly in your browser before indexing.
              </div>
            </div>
          </div>
          <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-secondary px-4 py-2 text-xs font-semibold text-secondary-foreground hover:bg-secondary/80">
            {extractingPdf ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            {extractingPdf ? "Extracting PDF..." : "Choose PDF / TXT"}
            <input
              type="file"
              accept=".pdf,.txt,application/pdf,text/plain"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Law / Regulation Title *</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., EU AI Act (Regulation 2024/1689)"
              className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Short Code *</span>
            <input
              type="text"
              required
              value={shortCode}
              onChange={(e) => setShortCode(e.target.value)}
              placeholder="e.g., EU AI Act"
              className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Jurisdiction *</span>
            <input
              type="text"
              required
              value={jurisdiction}
              onChange={(e) => setJurisdiction(e.target.value)}
              placeholder="e.g., European Union"
              className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Sector</span>
            <input
              type="text"
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              placeholder="Data Privacy, AI, Healthcare"
              className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            Extracted / Statutory Source Text * (verbatim sections will be indexed)
          </span>
          <textarea
            rows={5}
            required
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Upload a PDF above or paste verbatim statutory sections here..."
            className="w-full rounded-lg border border-border bg-input px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={effectiveDate}
            onChange={(e) => setEffectiveDate(e.target.value)}
            placeholder="Effective Date (YYYY-MM-DD)"
            aria-label="Effective Date"
            className="w-44 rounded-lg border border-border bg-input px-3 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting || extractingPdf}
            className="lex-gradient-bg lex-glow inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {submitting ? "Extracting & Indexing..." : "Analyze & Index Document"}
          </button>
        </div>
      </form>

      {/* Indexed Repository */}
      <div className="space-y-3">
        <h3 className="text-base font-semibold text-foreground">
          Indexed Regulatory Repository ({documents.length} Frameworks)
        </h3>
        {documents.map((doc) => {
          const expanded = expandedDocId === doc.id;
          return (
            <div key={doc.id} className="lex-card overflow-hidden rounded-xl">
              <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => setExpandedDocId(expanded ? null : doc.id)}
                  className="flex-1 text-left"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-primary/20 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                      {doc.short_code}
                    </span>
                    <span className="font-semibold text-foreground">{doc.title}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span>{doc.jurisdiction}</span>
                    <span>•</span>
                    <span>{doc.sector}</span>
                    <span>•</span>
                    <span>{doc.statutory_sections.length} statutory sections</span>
                    {doc.source_filename && (
                      <>
                        <span>•</span>
                        <span className="font-mono">{doc.source_filename}</span>
                      </>
                    )}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => void onDeleteDocument(doc.id)}
                  aria-label={`Delete ${doc.short_code}`}
                  className="inline-flex items-center gap-1.5 self-start rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:border-destructive/50 hover:text-destructive sm:self-center"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>

              {expanded && (
                <div className="border-t border-border bg-background/50 p-4">
                  <div className="space-y-3">
                    {doc.statutory_sections.map((sec) => (
                      <div key={sec.id} className="rounded-lg border border-border bg-card p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-accent">
                            {sec.section_number}
                          </span>
                          <span className="text-sm font-medium text-foreground">{sec.heading}</span>
                          <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                            {sec.obligation_type}
                          </span>
                          {sec.deadline_hours !== null && (
                            <span className="rounded-full bg-destructive/15 px-2 py-0.5 font-mono text-xs text-destructive">
                              Mandatory Deadline: {sec.deadline_hours}h
                            </span>
                          )}
                          {sec.is_mandatory_right && (
                            <span className="rounded-full bg-primary/20 px-2 py-0.5 text-xs text-primary">
                              Mandatory Statutory Right
                            </span>
                          )}
                        </div>
                        <blockquote className="mt-2 border-l-2 border-primary/50 pl-3 text-xs leading-relaxed text-muted-foreground">
                          &ldquo;{sec.verbatim_text}&rdquo;
                        </blockquote>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}