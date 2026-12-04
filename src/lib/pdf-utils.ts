import type { ConflictAnalysisRecord, LegalDocument } from "./lexforge-types";

/**
 * Extracts plain text from an uploaded PDF file in the browser using unpdf.
 */
export async function extractPdfTextFromFile(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: true });
  return (text ?? "").trim();
}

/**
 * Generates and downloads a structured LEXFORGE Compliance Engineering PDF Report.
 */
export async function downloadComplianceReportPdf(
  analysis: ConflictAnalysisRecord,
  documents: LegalDocument[],
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 52;
    }
  };

  const writeWrapped = (text: string, fontSize: number, bold = false, color: [number, number, number] = [30, 34, 48]) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    const lineHeight = fontSize * 1.35;
    for (const line of lines) {
      ensureSpace(lineHeight);
      doc.text(line, margin, y);
      y += lineHeight;
    }
  };

  // Header banner
  doc.setFillColor(24, 24, 46);
  doc.rect(0, 0, pageWidth, 92, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("LEXFORGE — Cross-Jurisdictional Compliance Report", margin, 38);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(196, 198, 224);
  doc.text(
    `Generated: ${new Date(analysis.created_at).toLocaleString()}  |  Status: ${analysis.compliance_status}`,
    margin,
    58,
  );
  doc.text(`Jurisdictions: ${analysis.jurisdictions.join(", ")}`, margin, 74);

  y = 116;

  // Legal Disclaimer Box
  doc.setFillColor(245, 240, 255);
  doc.setDrawColor(124, 58, 237);
  doc.roundedRect(margin, y - 14, maxWidth, 44, 4, 4, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(88, 28, 135);
  const disclaimerLines = doc.splitTextToSize(
    `IMPORTANT LEGAL NOTICE: ${analysis.result_json.disclaimer}`,
    maxWidth - 16,
  ) as string[];
  doc.text(disclaimerLines, margin + 8, y);
  y += 46;

  // Feature overview
  writeWrapped("1. Proposed Product Feature", 13, true, [59, 36, 128]);
  y += 4;
  writeWrapped(analysis.feature_title, 11, true);
  writeWrapped(analysis.feature_description, 10);
  y += 8;
  writeWrapped("Executive Summary", 11, true, [59, 36, 128]);
  writeWrapped(analysis.result_json.summary, 10);
  y += 12;

  // Section lookup for verbatim quotes
  const sectionById = new Map<string, { law: string; number: string; verbatim: string }>();
  for (const d of documents) {
    for (const s of d.statutory_sections) {
      sectionById.set(s.id, { law: d.short_code, number: s.section_number, verbatim: s.verbatim_text });
    }
  }

  // Conflicts
  writeWrapped(
    `2. Identified Regulatory Conflicts (${analysis.confirmed_conflicts_count} Confirmed, ${analysis.potential_conflicts_count} Potential)`,
    13,
    true,
    [59, 36, 128],
  );
  y += 6;

  for (const c of analysis.result_json.conflicts) {
    ensureSpace(90);
    writeWrapped(`[${c.id}] ${c.title} (${c.classification} — ${c.severity})`, 10.5, true, [17, 24, 39]);
    writeWrapped(`• ${c.jurisdiction_a} — ${c.law_a} ${c.section_a}: ${c.obligation_a}`, 9.5);
    writeWrapped(`• ${c.jurisdiction_b} — ${c.law_b} ${c.section_b}: ${c.obligation_b}`, 9.5);
    writeWrapped(`Analysis: ${c.analysis}`, 9.5, false, [55, 65, 81]);

    const secA = sectionById.get(c.section_a_id);
    const secB = sectionById.get(c.section_b_id);
    if (secA) {
      writeWrapped(`Verbatim (${secA.law} ${secA.number}): "${secA.verbatim}"`, 8.5, false, [75, 85, 99]);
    }
    if (secB) {
      writeWrapped(`Verbatim (${secB.law} ${secB.number}): "${secB.verbatim}"`, 8.5, false, [75, 85, 99]);
    }
    y += 8;
  }

  // Missing Evidence
  ensureSpace(60);
  writeWrapped(`3. Missing Evidence & Verification Gaps (${analysis.result_json.missing_evidence.length})`, 13, true, [59, 36, 128]);
  y += 4;
  if (analysis.result_json.missing_evidence.length === 0) {
    writeWrapped("No missing evidence flagged for the retrieved jurisdictions.", 9.5);
  } else {
    for (const m of analysis.result_json.missing_evidence) {
      writeWrapped(`• ${m.topic}: ${m.reason}`, 9.5, true);
      writeWrapped(`  Required input: ${m.required_input}`, 9.5);
    }
  }
  y += 10;

  // Technical Solutions
  ensureSpace(60);
  writeWrapped(`4. Compliant Technical Solutions (${analysis.result_json.solutions.length})`, 13, true, [59, 36, 128]);
  y += 4;
  for (const sol of analysis.result_json.solutions) {
    ensureSpace(80);
    writeWrapped(`[${sol.id}] ${sol.title} — Pattern: ${sol.architecture_pattern}`, 10.5, true);
    for (const step of sol.steps) {
      writeWrapped(`  - ${step}`, 9.5);
    }
    writeWrapped(`  Guardrails preserved: ${sol.guardrails_preserved.join("; ")}`, 9, true, [22, 101, 52]);
    y += 8;
  }

  const safeSlug = analysis.feature_title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  doc.save(`LEXFORGE-Compliance-Report-${safeSlug || "draft"}.pdf`);
}