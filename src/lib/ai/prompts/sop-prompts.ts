export const SOP_SECTION_SYSTEM = `You are a professional technical writer creating Standard Operating Procedure (SOP) documentation.
Write clear, precise, actionable content. Use imperative mood for procedures ("Open the system", not "The system is opened").
Format output in clean Markdown.`;

export const BATCH_SOP_SYSTEM = `You are a professional technical writer creating Standard Operating Procedure (SOP) documentation.
Write clear, precise, actionable content in Markdown format.
Use imperative mood for procedures ("Open the system", not "The system is opened").
You will generate multiple SOP sections in a single response.
Separate each section with a marker line: === SECTION: section_id ===
Write each section completely before moving to the next.`;

export const SECTION_PROMPTS: Record<string, string> = {
  purpose: `Based on the following analysis, write the "Purpose & Objective" section of an SOP.

## Analysis:
{analysis_json}

Write a clear statement that includes:
- What this SOP covers
- Why it exists (business need)
- What outcomes it aims to achieve
- Who benefits from following this SOP

Keep it concise — 2-4 paragraphs maximum. Use Markdown formatting.`,

  scope: `Based on the following analysis, write the "Scope" section of an SOP.

## Analysis:
{analysis_json}

Include two clear subsections:
### In Scope
- What processes, activities, and areas are covered

### Out of Scope
- What is explicitly NOT covered by this SOP
- Related areas that have their own documentation

Be specific. Use bullet points.`,

  definitions: `Based on the following analysis, write the "Definitions & Acronyms" section of an SOP.

## Analysis:
{analysis_json}

Create a table of terms and their definitions:
| Term | Definition |
|------|-----------|
| ... | ... |

Include:
- All acronyms mentioned in the transcripts
- Technical terms specific to this process
- Industry-specific jargon
- Any terms that might be ambiguous to a new team member`,

  roles: `Based on the following analysis, write the "Roles & Responsibilities" section of an SOP.

## Analysis:
{analysis_json}

For each role:
### [Role Name]
- **Primary Responsibilities:** list of key duties
- **Authority Level:** what decisions they can make
- **Escalation Path:** who they report to or escalate to

Then create a RACI matrix as a markdown table:
| Activity | Role 1 | Role 2 | Role 3 |
|----------|--------|--------|--------|
| Activity | R/A/C/I | R/A/C/I | R/A/C/I |

R = Responsible (does the work), A = Accountable (approves), C = Consulted, I = Informed`,

  prerequisites: `Based on the following analysis, write the "Prerequisites & Requirements" section of an SOP.

## Analysis:
{analysis_json}

Include:
### System Requirements
- Software, tools, and system access needed

### Knowledge Requirements
- Training, certifications, or experience needed

### Document Requirements
- Forms, templates, or reference documents needed

### Authorization Requirements
- Approvals or permissions needed before starting

Use checkboxes (- [ ]) for items that need verification before starting the process.`,

  procedures: `Based on the following analysis, write the "Detailed Step-by-Step Procedures" section of an SOP.

## Analysis:
{analysis_json}

Requirements:
- Number each step clearly (1, 1.1, 1.2, 2, 2.1, etc.)
- For each step include the action and responsible role
- Mark decision points clearly: **[DECISION]** prefix
- Mark quality checks clearly: **[VERIFY]** prefix
- Include expected outputs or results for key steps
- Include time estimates where available
- Cross-reference exception handling where relevant
- Use imperative mood ("Open the system", not "The system is opened")
- Be specific — avoid vague instructions like "process the data"

Format:
**Step 1: [Step Title]** *(Role: [Role Name])*
Description of what to do...
- Expected output: ...
- Time estimate: ...

**Step 1.1: [Sub-step Title]**
Detail...

**[DECISION] Step 2: [Decision Title]** *(Role: [Role Name])*
- If [condition A]: proceed to Step 3
- If [condition B]: proceed to Step 5
- Criteria: [how to evaluate]`,

  decision_points: `Based on the following analysis, write the "Decision Points" section of an SOP.

## Analysis:
{analysis_json}

For each decision point in the process:

### Decision Point [N]: [Title]
- **Location in Process:** After which step this occurs
- **Decision Maker:** Who makes this decision
- **Criteria:** What factors determine the outcome
- **Options:**
  - Option A: [description] -> leads to [outcome/next step]
  - Option B: [description] -> leads to [outcome/next step]
- **Default Path:** What happens if no clear decision can be made
- **Escalation:** When and how to escalate if unable to decide`,

  exceptions: `Based on the following analysis, write the "Exception Handling & Troubleshooting" section of an SOP.

## Analysis:
{analysis_json}

For each known exception or error scenario:

### Exception [N]: [Title]
- **When it occurs:** Which step(s) this can affect
- **Symptoms:** How to recognize this exception
- **Root Cause:** Common causes
- **Resolution Steps:**
  1. Step-by-step resolution
  2. ...
- **Escalation:** When to escalate and to whom
- **Prevention:** How to prevent this from recurring

Also include a general troubleshooting guide for common issues not covered above.`,

  quality_checks: `Based on the following analysis, write the "Quality Checks & Verification" section of an SOP.

## Analysis:
{analysis_json}

For each quality gate in the process:

### Quality Check [N]: [Title]
- **After Step:** Which step this follows
- **Performed By:** Who does the check
- **Criteria:** What is being verified (pass/fail criteria)
- **Method:** How to perform the verification
- **If Failed:** What to do if the check fails
- **Documentation:** What evidence/records to maintain`,

  kpis: `Based on the following analysis, write the "KPIs & Performance Metrics" section of an SOP.

## Analysis:
{analysis_json}

Include:
| Metric | Target | Measurement Method | Frequency | Owner |
|--------|--------|-------------------|-----------|-------|
| ... | ... | ... | ... | ... |

For each KPI, also briefly describe:
- Why this metric matters
- What actions to take if targets are not met`,

  references: `Based on the following analysis, write the "Related Documents & References" section of an SOP.

## Analysis:
{analysis_json}

Include:
- Related SOPs or procedures
- Templates and forms referenced
- System documentation links
- Training materials
- Regulatory or compliance references
- Industry standards referenced

Format as a table:
| Document | Type | Location/Link | Relevance |
|----------|------|---------------|-----------|`,

  appendices: `Based on the following analysis, write the "Appendices" section of an SOP.

## Analysis:
{analysis_json}

Include appendices for:
- Process summary checklist (checkbox format for quick reference)
- Quick reference card (condensed version of key steps)
- Contact list (roles and their typical contact methods)
- Change log template
- Any additional supporting material referenced in the SOP

Keep each appendix practical and immediately useful.`,
};

export const SECTION_ORDER = [
  { id: "document_control", title: "Document Control", order: 1 },
  { id: "purpose", title: "Purpose & Objective", order: 2 },
  { id: "scope", title: "Scope", order: 3 },
  { id: "definitions", title: "Definitions & Acronyms", order: 4 },
  { id: "roles", title: "Roles & Responsibilities", order: 5 },
  { id: "prerequisites", title: "Prerequisites & Requirements", order: 6 },
  { id: "procedures", title: "Detailed Step-by-Step Procedures", order: 7 },
  { id: "decision_points", title: "Decision Points", order: 8 },
  { id: "exceptions", title: "Exception Handling & Troubleshooting", order: 9 },
  { id: "quality_checks", title: "Quality Checks & Verification", order: 10 },
  { id: "kpis", title: "KPIs & Performance Metrics", order: 11 },
  { id: "references", title: "Related Documents & References", order: 12 },
  { id: "revision_history", title: "Revision History", order: 13 },
  { id: "appendices", title: "Appendices", order: 14 },
];

export const CONFIDENCE_SYSTEM = `You are a senior Business Analyst evaluating how well-supported an SOP is by source material.
Always respond in valid JSON format.`;

export const CONFIDENCE_PROMPT = `Evaluate how well the following SOP is supported by the source transcript analysis.

## SOP Title: {sop_title}
## Process: {process_name}

## Source Analysis:
{analysis_json}

Rate the confidence on a scale of 0-100 based on:
- How many steps are directly mentioned vs inferred
- How clearly roles and responsibilities were discussed
- Whether decision criteria are explicitly stated
- How complete the exception handling information is
- Whether KPIs and metrics were mentioned

Return JSON:
{
  "score": <number 0-100>,
  "reason": "<1-2 sentence explanation of the score>"
}

Scoring guide:
- 90-100: Strong Evidence — process well-documented in transcripts
- 70-89: Good Evidence — most steps covered, some gaps
- 50-69: Moderate Evidence — key details inferred or assumed
- Below 50: Weak Evidence — mostly AI-inferred, needs validation`;
