import { useState, type FormEvent } from "react";
import { GitCompare, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { computeWordDiff, type RegulationAmendment } from "@/lib/lexforge-types";

interface AmendmentTrackerViewProps {
  amendments: RegulationAmendment[];
  onCreateAmendment: (payload: {
    law_name: string;
    jurisdiction: string;
    section_number: string;
    old_version_label: string;
    new_version_label: string;
    old_text: string;
    new_text: string;
    impact_severity: "High" | "Medium" | "Low";
    change_summary: string;
  }) => Promise<void>;
}

export function AmendmentTrackerView({
  amendments,
  onCreateAmendment,
}: AmendmentTrackerViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lawName, setLawName] = useState("");
  const [jurisdiction, setJurisdiction] = useState("European Union");
  const [sectionNumber, setSectionNumber] = useState("");
  const [oldLabel, setOldLabel] = useState("Previous Version");
  const [newLabel, setNewLabel] = useState("Amended Version");
  const [oldText, setOldText] = useState("");
  const [newText, setNewText] = useState("");
  const [impactSeverity, setImpactSeverity] = useState<"High" | "Medium" | "Low">("High");
  const [changeSummary, setChangeSummary] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onCreateAmendment({
        law_name: lawName.trim(),
        jurisdiction: jurisdiction.trim(),
        section_number: sectionNumber.trim(),
        old_version_label: oldLabel.trim(),
        new_version_label: newLabel.trim(),
        old_text: oldText.trim(),
        new_text: newText.trim(),
        impact_severity: impactSeverity,
        change_summary: changeSummary.trim(),
      });
      setLawName("");
      setSectionNumber("");
      setOldText("");
      setNewText("");
      setChangeSummary("");
      setShowForm(false);
      toast.success("Regulatory amendment comparison saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save amendment.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Amendment Tracker</h2>
          <p className="text-sm text-muted-foreground">
            Side-by-side statutory diff comparing legacy provisions against amended regulations.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="lex-gradient-bg lex-glow inline-flex items-center gap-2 self-start rounded-lg px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 sm:self-center"
        >
          <Plus className="h-4 w-4" />
          {showForm ? "Cancel" : "Compare New Amendment"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="lex-card space-y-4 rounded-xl p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-muted-foreground">Law Name *</span>
              <input
                type="text"
                required
                value={lawName}
                onChange={(e) => setLawName(e.target.value)}
                placeholder="e.g., UK Data Protection Act"
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-muted-foreground">Jurisdiction *</span>
              <input
                type="text"
                required
                value={jurisdiction}
                onChange={(e) => setJurisdiction(e.target.value)}
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-muted-foreground">Section Number *</span>
              <input
                type="text"
                required
                value={sectionNumber}
                onChange={(e) => setSectionNumber(e.target.value)}
                placeholder="e.g., Article 33(1)"
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <input
                type="text"
                required
                value={oldLabel}
                onChange={(e) => setOldLabel(e.target.value)}
                aria-label="Old version label"
                className="w-full rounded-lg border border-border bg-input px-3 py-1.5 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
              />
              <textarea
                rows={4}
                required
                value={oldText}
                onChange={(e) => setOldText(e.target.value)}
                placeholder="Paste original statutory text..."
                className="w-full rounded-lg border border-border bg-input px-3 py-2 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </div>
            <div className="space-y-2">
              <input
                type="text"
                required
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                aria-label="New version label"
                className="w-full rounded-lg border border-border bg-input px-3 py-1.5 text-xs font-semibold text-foreground focus:border-primary focus:outline-none"
              />
              <textarea
                rows={4}
                required
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                placeholder="Paste amended statutory text..."
                className="w-full rounded-lg border border-border bg-input px-3 py-2 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <label className="block space-y-1 sm:col-span-3">
              <span className="text-xs font-medium text-muted-foreground">Engineering Impact Summary *</span>
              <input
                type="text"
                required
                value={changeSummary}
                onChange={(e) => setChangeSummary(e.target.value)}
                placeholder="Describe what engineering teams must update..."
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-muted-foreground">Impact Severity</span>
              <select
                value={impactSeverity}
                onChange={(e) => setImpactSeverity(e.target.value as "High" | "Medium" | "Low")}
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="lex-gradient-bg inline-flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Amendment Diff
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {amendments.map((item) => {
          const { oldTokens, newTokens } = computeWordDiff(item.old_text, item.new_text);
          const severityStyle =
            item.impact_severity === "High"
              ? "border-destructive/40 bg-destructive/15 text-destructive"
              : item.impact_severity === "Medium"
                ? "border-warning/40 bg-warning/15 text-warning"
                : "border-success/40 bg-success/15 text-success";

          return (
            <div key={item.id} className="lex-card rounded-xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <GitCompare className="h-4 w-4 text-primary" />
                  <h3 className="text-base font-semibold text-foreground">{item.law_name}</h3>
                  <span className="rounded bg-accent/20 px-2 py-0.5 font-mono text-xs text-accent">
                    {item.section_number}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{item.jurisdiction}</span>
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${severityStyle}`}>
                    {item.impact_severity} Impact
                  </span>
                </div>
              </div>

              <p className="mt-2 text-sm text-foreground/90">{item.change_summary}</p>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-border bg-background/60 p-3.5">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {item.old_version_label}
                  </div>
                  <p className="font-mono text-xs leading-relaxed text-foreground/85">
                    {oldTokens.map((t, idx) => (
                      <span
                        key={idx}
                        className={
                          t.kind === "removed"
                            ? "rounded bg-destructive/25 px-0.5 text-destructive line-through"
                            : ""
                        }
                      >
                        {t.text}{" "}
                      </span>
                    ))}
                  </p>
                </div>

                <div className="rounded-lg border border-border bg-background/60 p-3.5">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-accent">
                    {item.new_version_label}
                  </div>
                  <p className="font-mono text-xs leading-relaxed text-foreground/90">
                    {newTokens.map((t, idx) => (
                      <span
                        key={idx}
                        className={
                          t.kind === "added"
                            ? "rounded bg-success/25 px-0.5 font-semibold text-success"
                            : ""
                        }
                      >
                        {t.text}{" "}
                      </span>
                    ))}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}