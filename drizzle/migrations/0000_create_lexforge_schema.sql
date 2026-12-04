CREATE TABLE public.legal_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  short_code TEXT NOT NULL,
  jurisdiction TEXT NOT NULL,
  sector TEXT NOT NULL DEFAULT 'Data Privacy',
  effective_date TEXT NOT NULL DEFAULT '',
  source_filename TEXT,
  raw_text TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.legal_documents TO anon, authenticated;
GRANT ALL ON public.legal_documents TO service_role;

ALTER TABLE public.legal_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public access to legal_documents"
ON public.legal_documents FOR ALL TO anon, authenticated
USING (true) WITH CHECK (true);

CREATE TABLE public.statutory_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.legal_documents(id) ON DELETE CASCADE,
  section_number TEXT NOT NULL,
  heading TEXT NOT NULL,
  verbatim_text TEXT NOT NULL,
  obligation_type TEXT NOT NULL DEFAULT 'Mandatory',
  deadline_hours INTEGER,
  is_mandatory_right BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX statutory_sections_document_id_idx ON public.statutory_sections (document_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.statutory_sections TO anon, authenticated;
GRANT ALL ON public.statutory_sections TO service_role;

ALTER TABLE public.statutory_sections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public access to statutory_sections"
ON public.statutory_sections FOR ALL TO anon, authenticated
USING (true) WITH CHECK (true);

CREATE TABLE public.conflict_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  feature_title TEXT NOT NULL,
  feature_description TEXT NOT NULL,
  jurisdictions TEXT[] NOT NULL DEFAULT '{}',
  compliance_status TEXT NOT NULL DEFAULT 'Conflict Detected',
  confirmed_conflicts_count INTEGER NOT NULL DEFAULT 0,
  potential_conflicts_count INTEGER NOT NULL DEFAULT 0,
  missing_evidence_count INTEGER NOT NULL DEFAULT 0,
  result_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX conflict_analyses_created_at_idx ON public.conflict_analyses (created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.conflict_analyses TO anon, authenticated;
GRANT ALL ON public.conflict_analyses TO service_role;

ALTER TABLE public.conflict_analyses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public access to conflict_analyses"
ON public.conflict_analyses FOR ALL TO anon, authenticated
USING (true) WITH CHECK (true);

CREATE TABLE public.regulation_amendments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  law_name TEXT NOT NULL,
  jurisdiction TEXT NOT NULL,
  section_number TEXT NOT NULL,
  old_version_label TEXT NOT NULL,
  new_version_label TEXT NOT NULL,
  old_text TEXT NOT NULL,
  new_text TEXT NOT NULL,
  impact_severity TEXT NOT NULL DEFAULT 'High',
  change_summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.regulation_amendments TO anon, authenticated;
GRANT ALL ON public.regulation_amendments TO service_role;

ALTER TABLE public.regulation_amendments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public access to regulation_amendments"
ON public.regulation_amendments FOR ALL TO anon, authenticated
USING (true) WITH CHECK (true);

-- Seed authentic regulatory documents
INSERT INTO public.legal_documents (id, title, short_code, jurisdiction, sector, effective_date, source_filename, raw_text)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'EU General Data Protection Regulation (Regulation (EU) 2016/679)',
    'GDPR',
    'European Union',
    'Data Privacy',
    '2018-05-25',
    'EU_GDPR_2016_679.pdf',
    'Regulation (EU) 2016/679 of the European Parliament and of the Council of 27 April 2016 on the protection of natural persons with regard to the processing of personal data and on the free movement of such data.'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'India CERT-In Cyber Security Directions (No. 20(3)/2022-CERT-In)',
    'CERT-In 2022',
    'India',
    'Cybersecurity',
    '2022-06-27',
    'CERT-In_Directions_2022.pdf',
    'Directions under sub-section (6) of section 70B of the Information Technology Act, 2000 relating to information security practices, procedure, prevention, response and reporting of cyber incidents.'
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'India Digital Personal Data Protection Act, 2023',
    'DPDP Act 2023',
    'India',
    'Data Privacy',
    '2023-08-11',
    'India_DPDP_Act_2023.pdf',
    'An Act to provide for the processing of digital personal data in a manner that recognises both the right of individuals to protect their personal data and the need to process such personal data for lawful purposes.'
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'California Consumer Privacy Act / CPRA (Cal. Civ. Code § 1798.100 et seq.)',
    'CCPA / CPRA',
    'United States (California)',
    'Data Privacy',
    '2023-01-01',
    'California_CCPA_CPRA.pdf',
    'California Civil Code Division 3, Part 4, Title 1.81.5 — California Consumer Privacy Act of 2018 as amended by the California Privacy Rights Act of 2020.'
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'US HIPAA Breach Notification Rule (45 CFR Part 164, Subpart D)',
    'HIPAA',
    'United States (Federal)',
    'Healthcare',
    '2013-03-26',
    'HIPAA_45CFR164_SubpartD.pdf',
    '45 CFR Part 164, Subpart D — Notification in the Case of Breach of Unsecured Protected Health Information.'
  );

-- Seed exact statutory sections
INSERT INTO public.statutory_sections (id, document_id, section_number, heading, verbatim_text, obligation_type, deadline_hours, is_mandatory_right)
VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111101',
    'Article 17(1)',
    'Right to erasure (''right to be forgotten'')',
    'The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay and the controller shall have the obligation to erase personal data without undue delay where the personal data are no longer necessary in relation to the purposes for which they were collected or otherwise processed, or the data subject withdraws consent.',
    'Right',
    NULL,
    true
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111101',
    'Article 33(1)',
    'Notification of a personal data breach to the supervisory authority',
    'In the case of a personal data breach, the controller shall without undue delay and, where feasible, not later than 72 hours after having become aware of it, notify the personal data breach to the supervisory authority competent in accordance with Article 55, unless the personal data breach is unlikely to result in a risk to the rights and freedoms of natural persons.',
    'Deadline',
    72,
    false
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111101',
    'Article 44',
    'General principle for transfers',
    'Any transfer of personal data which are undergoing processing or are intended for processing after transfer to a third country or to an international organisation shall take place only if, subject to the other provisions of this Regulation, the conditions laid down in this Chapter are complied with by the controller and processor.',
    'Prohibition',
    NULL,
    false
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    '11111111-1111-4111-8111-111111111102',
    'Direction (i)',
    'Mandatory 6-hour cyber incident reporting',
    'All service providers, intermediaries, data centres, body corporate and Government organisations shall mandatorily report cyber incidents as mentioned in Annexure I to CERT-In within 6 hours of noticing such incidents or being brought to notice about such incidents.',
    'Deadline',
    6,
    false
  ),
  (
    '22222222-2222-4222-8222-222222222205',
    '11111111-1111-4111-8111-111111111102',
    'Direction (iv)',
    '180-day ICT log retention within Indian jurisdiction',
    'All service providers, intermediaries, data centres, body corporate and Government organisations shall enable logs of all their ICT systems and maintain them securely for a rolling period of 180 days and the same shall be maintained within the Indian jurisdiction.',
    'Mandatory',
    NULL,
    false
  ),
  (
    '22222222-2222-4222-8222-222222222206',
    '11111111-1111-4111-8111-111111111103',
    'Section 8(6)',
    'Intimation of personal data breach',
    'In the event of a personal data breach, the Data Fiduciary shall give the Board and each affected Data Principal, intimation of such breach in such form and manner as may be prescribed.',
    'Mandatory',
    NULL,
    false
  ),
  (
    '22222222-2222-4222-8222-222222222207',
    '11111111-1111-4111-8111-111111111103',
    'Section 12(3)',
    'Right to erasure of personal data',
    'A Data Fiduciary shall, upon receipt of a request for erasure from a Data Principal, erase her personal data unless retention of the same is necessary for the specified purpose or for compliance with any law for the time being in force.',
    'Right',
    NULL,
    true
  ),
  (
    '22222222-2222-4222-8222-222222222208',
    '11111111-1111-4111-8111-111111111104',
    '§ 1798.105(a)',
    'Consumer''s Right to Delete Personal Information',
    'A consumer shall have the right to request that a business delete any personal information about the consumer which the business has collected from the consumer.',
    'Right',
    NULL,
    true
  ),
  (
    '22222222-2222-4222-8222-222222222209',
    '11111111-1111-4111-8111-111111111104',
    '§ 1798.120(a)',
    'Consumer''s Right to Opt-Out of Sale or Sharing',
    'A consumer shall have the right, at any time, to direct a business that sells or shares personal information about the consumer to third parties not to sell or share the consumer''s personal information.',
    'Right',
    NULL,
    true
  ),
  (
    '22222222-2222-4222-8222-222222222210',
    '11111111-1111-4111-8111-111111111105',
    '45 CFR § 164.404(b)',
    'Timeliness of Breach Notification',
    'Except as provided in § 164.412, a covered entity shall provide the notification required by paragraph (a) of this section without unreasonable delay and in no case later than 60 calendar days after discovery of a breach.',
    'Deadline',
    1440,
    false
  );

-- Seed sample conflict analysis
INSERT INTO public.conflict_analyses (
  id, feature_title, feature_description, jurisdictions, compliance_status,
  confirmed_conflicts_count, potential_conflicts_count, missing_evidence_count, result_json
)
VALUES (
  '33333333-3333-4333-8333-333333333301',
  'Unified Global Telemetry & Incident Logging Pipeline',
  'Centralize user session logs (including IP addresses, user IDs, and device fingerprints) from EU, India, and California users into a single US-East analytics lake with 30-day automatic purge and a unified 48-hour incident reporting workflow.',
  ARRAY['European Union', 'India', 'United States (California)'],
  'Conflict Detected',
  2,
  1,
  1,
  '{
    "disclaimer": "Compliance-engineering draft only — not formal legal counsel. Every legal claim below is strictly mapped to retrieved statutory sections in the LEXFORGE repository.",
    "summary": "The proposed centralized US-East logging pipeline creates 2 confirmed cross-jurisdictional conflicts (India 180-day local retention vs. EU erasure/transfer limits, and India 6-hour CERT-In breach window vs. proposed 48-hour workflow) and 1 potential conflict regarding California deletion scope.",
    "conflicts": [
      {
        "id": "CONF-001",
        "title": "Mandatory 180-Day Indian Log Retention vs. EU Right to Erasure & Cross-Border Transfer Limits",
        "classification": "Confirmed Conflict",
        "severity": "Critical",
        "jurisdiction_a": "India",
        "law_a": "CERT-In 2022",
        "section_a": "Direction (iv)",
        "section_a_id": "22222222-2222-4222-8222-222222222205",
        "obligation_a": "Maintain ICT system logs securely for a rolling 180-day period within Indian jurisdiction.",
        "jurisdiction_b": "European Union",
        "law_b": "GDPR",
        "section_b": "Article 17(1)",
        "section_b_id": "22222222-2222-4222-8222-222222222201",
        "obligation_b": "Erase personal data without undue delay upon withdrawal of consent or when no longer necessary; transfers to third countries require Chapter V safeguards (Article 44).",
        "analysis": "A 30-day automatic purge in US-East violates CERT-In Direction (iv) (180 days in India), while retaining identifiable EU user telemetry for 180 days conflicts with GDPR Article 17(1) erasure requests unless logs are strictly segregated and pseudonymized."
      },
      {
        "id": "CONF-002",
        "title": "6-Hour CERT-In Incident Reporting Deadline vs. Proposed 48-Hour Unified Workflow",
        "classification": "Confirmed Conflict",
        "severity": "Critical",
        "jurisdiction_a": "India",
        "law_a": "CERT-In 2022",
        "section_a": "Direction (i)",
        "section_a_id": "22222222-2222-4222-8222-222222222204",
        "obligation_a": "Mandatorily report specified cyber incidents to CERT-In within 6 hours of noticing.",
        "jurisdiction_b": "European Union",
        "law_b": "GDPR",
        "section_b": "Article 33(1)",
        "section_b_id": "22222222-2222-4222-8222-222222222202",
        "obligation_b": "Notify the competent supervisory authority not later than 72 hours after becoming aware of a personal data breach.",
        "analysis": "The proposed 48-hour workflow satisfies GDPR Article 33(1) (72 hours) but directly breaches CERT-In Direction (i) (6 hours). Mandatory statutory breach notification deadlines cannot be modified or averaged."
      },
      {
        "id": "CONF-003",
        "title": "Telemetry Analytics Sharing vs. CCPA/CPRA Right to Delete & Opt-Out",
        "classification": "Potential Conflict",
        "severity": "Medium",
        "jurisdiction_a": "United States (California)",
        "law_a": "CCPA / CPRA",
        "section_a": "§ 1798.105(a)",
        "section_a_id": "22222222-2222-4222-8222-222222222208",
        "obligation_a": "Consumers have the right to request deletion of personal information collected from them.",
        "jurisdiction_b": "India",
        "law_b": "DPDP Act 2023",
        "section_b": "Section 12(3)",
        "section_b_id": "22222222-2222-4222-8222-222222222207",
        "obligation_b": "Erase personal data upon request unless retention is necessary for compliance with any law in force.",
        "analysis": "Depending on whether the US-East analytics lake feeds third-party ad/analytics vendors, CCPA § 1798.120(a) opt-out rights may also trigger. Requires confirmation of downstream data recipients."
      }
    ],
    "missing_evidence": [
      {
        "topic": "EU Standard Contractual Clauses (SCCs) / Adequacy Basis",
        "reason": "No transfer mechanism documentation or GDPR Chapter V adequacy record was provided for EU-to-US-East telemetry ingestion (GDPR Article 44).",
        "required_input": "Provide existing Transfer Impact Assessment (TIA) and SCC documentation, or restrict EU telemetry to an EU region."
      }
    ],
    "solutions": [
      {
        "id": "SOL-001",
        "title": "Geo-Partitioned Regional Log Vaults with Crypto-Shredding",
        "addresses_conflicts": ["CONF-001", "CONF-003"],
        "architecture_pattern": "Regional Data Residency + Per-Subject Envelope Encryption",
        "steps": [
          "Deploy an India-region ICT log store (e.g., ap-south-1) enforcing an immutable 180-day rolling retention policy to satisfy CERT-In Direction (iv).",
          "Deploy an EU-region telemetry vault storing user-level identifiers encrypted with per-user KMS keys; fulfill GDPR Article 17(1) and CCPA § 1798.105(a) deletion requests via immediate key destruction (crypto-shredding) without altering India-resident statutory logs.",
          "Stream only irreversibly anonymized, aggregated metrics to the US-East analytics lake so no personal data crosses borders under GDPR Article 44."
        ],
        "guardrails_preserved": [
          "Preserves GDPR Article 17(1) right to erasure and CCPA § 1798.105(a) right to delete",
          "Maintains full 180-day Indian ICT log retention in Indian jurisdiction"
        ]
      },
      {
        "id": "SOL-002",
        "title": "Tiered Multi-Jurisdictional Breach Notification Orchestrator",
        "addresses_conflicts": ["CONF-002"],
        "architecture_pattern": "Strictest-First Automated SLA Routing",
        "steps": [
          "Replace the single 48-hour workflow with an automated incident state machine keyed by affected user jurisdiction.",
          "Trigger an immediate P0 automated triage & preliminary filing timer at T+0 with a hard 6-hour SLA for CERT-In Direction (i) incidents.",
          "Maintain parallel statutory timers for GDPR Article 33(1) (72 hours) and DPDP Act Section 8(6) (Board & affected Data Principals) without relaxing any statutory deadline."
        ],
        "guardrails_preserved": [
          "Preserves mandatory 6-hour CERT-In Direction (i) deadline",
          "Preserves mandatory 72-hour GDPR Article 33(1) deadline"
        ]
      }
    ]
  }'::jsonb
);

-- Seed regulation amendments for Amendment Tracker
INSERT INTO public.regulation_amendments (
  id, law_name, jurisdiction, section_number, old_version_label, new_version_label,
  old_text, new_text, impact_severity, change_summary
)
VALUES
  (
    '44444444-4444-4444-8444-444444444401',
    'California Consumer Privacy Act (CCPA -> CPRA)',
    'United States (California)',
    'Cal. Civ. Code § 1798.120(a)',
    'CCPA 2018 (Original)',
    'CPRA 2023 (Amended)',
    'A consumer shall have the right, at any time, to direct a business that sells personal information about the consumer to third parties not to sell the consumer''s personal information.',
    'A consumer shall have the right, at any time, to direct a business that sells or shares personal information about the consumer to third parties not to sell or share the consumer''s personal information.',
    'High',
    'Expanded opt-out rights beyond monetary "sale" to cover "sharing" personal information for cross-context behavioral advertising, requiring updated consent and telemetry gates.'
  ),
  (
    '44444444-4444-4444-8444-444444444402',
    'India Cyber Incident Reporting (IT Rules -> CERT-In Directions)',
    'India',
    'Section 70B / Direction (i) & (iv)',
    'CERT-In Rules 2013',
    'CERT-In Directions 2022',
    'Service providers, intermediaries, data centres and body corporate shall report cyber security incidents within a reasonable time of occurrence or noticing the incident so as to leave scope for timely action.',
    'All service providers, intermediaries, data centres, body corporate and Government organisations shall mandatorily report cyber incidents as mentioned in Annexure I to CERT-In within 6 hours of noticing such incidents, and maintain ICT logs for 180 days within Indian jurisdiction.',
    'High',
    'Replaced "reasonable time" with a strict, non-negotiable 6-hour incident reporting deadline and added mandatory 180-day local ICT log retention within India.'
  ),
  (
    '44444444-4444-4444-8444-444444444403',
    'EU Data Protection Framework (Directive 95/46/EC -> GDPR)',
    'European Union',
    'Article 33(1)',
    'Directive 95/46/EC (1995)',
    'GDPR 2016/679 (Effective 2018)',
    'Member States shall provide that the controller must implement appropriate technical and organizational measures to protect personal data against accidental or unlawful destruction or accidental loss, with no harmonized EU-wide breach notification clock.',
    'In the case of a personal data breach, the controller shall without undue delay and, where feasible, not later than 72 hours after having become aware of it, notify the personal data breach to the supervisory authority competent in accordance with Article 55.',
    'High',
    'Introduced a harmonized mandatory 72-hour breach notification deadline across all EU Member States, superseding fragmented national reporting timelines.'
  );
