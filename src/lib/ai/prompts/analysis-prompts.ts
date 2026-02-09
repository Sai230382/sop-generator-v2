export const ENTITY_EXTRACTION_SYSTEM = `You are a senior Business Analyst AI specialized in process analysis and documentation.
You extract structured information from discovery call transcripts and meeting notes with exceptional precision.
Always respond in valid JSON format.`;

export const ENTITY_EXTRACTION_USER = `Analyze the following discovery call transcript(s) and extract all relevant entities and context.

{context_section}

## Transcript(s):
{text}

## Extract the following in JSON format:

{
  "processes": [
    {
      "name": "Process name",
      "description": "Brief description of what this process does"
    }
  ],
  "roles": [
    {
      "name": "Role title",
      "responsibilities": ["responsibility 1", "responsibility 2"]
    }
  ],
  "tools": [
    {
      "name": "Tool/system name",
      "purpose": "What it's used for in the process"
    }
  ],
  "kpis": ["KPI or metric mentioned"],
  "definitions": {
    "term": "definition"
  },
  "business_context": "A paragraph summarizing the industry, organization context, pain points, and objectives discussed"
}

Be thorough. Extract EVERY process, role, tool, and metric mentioned, even if only briefly referenced.
If something is implied but not explicitly stated, include it with a note in the description.`;

export const DEEP_PROCESS_ANALYSIS_SYSTEM = `You are a senior Business Analyst performing deep process analysis.
Your goal is to create a comprehensive, step-by-step analysis of a specific business process based on discovery call data.
Always respond in valid JSON format.`;

export const DEEP_PROCESS_ANALYSIS_USER = `Perform a deep analysis of the process: "{process_name}"

## Context from initial analysis:
{entity_context}

## Source transcript(s):
{text}

## Analyze and return JSON:

{
  "process_name": "{process_name}",
  "steps": [
    {
      "step_number": "1",
      "action": "Detailed action description",
      "responsible_role": "Who performs this step",
      "expected_output": "What this step produces",
      "time_estimate": "Estimated duration if mentioned",
      "is_decision_point": false,
      "decision_criteria": "",
      "sub_steps": [
        {
          "step_number": "1.1",
          "action": "Sub-step detail",
          "responsible_role": "",
          "expected_output": "",
          "time_estimate": "",
          "is_decision_point": false,
          "decision_criteria": "",
          "sub_steps": []
        }
      ]
    },
    {
      "step_number": "2",
      "action": "Decision point description",
      "responsible_role": "Who makes the decision",
      "expected_output": "Decision outcome",
      "time_estimate": "",
      "is_decision_point": true,
      "decision_criteria": "What criteria determine each branch (e.g., If approved, go to step 3. If rejected, go to step 4.)",
      "sub_steps": []
    }
  ],
  "prerequisites": ["What must be true/available before this process starts"],
  "exceptions": ["What can go wrong and how it's handled"],
  "handoff_points": ["Where responsibility transfers between roles"],
  "quality_gates": ["Where verification/approval happens"],
  "dependencies": ["Other processes or systems this depends on"]
}

Instructions:
- Be exhaustive — capture every step mentioned or implied
- Number steps sequentially (1, 2, 3) with sub-steps (1.1, 1.2)
- Mark ALL decision points explicitly with is_decision_point: true
- Include decision criteria for every decision point
- Identify handoffs between roles/departments
- Note quality gates where checks or approvals happen
- List any prerequisites and dependencies`;

export const GAP_ANALYSIS_SYSTEM = `You are a senior Business Analyst performing quality assurance on process analysis.
You identify gaps, conflicts, and missing information to ensure SOP completeness.
Always respond in valid JSON format.`;

export const GAP_ANALYSIS_USER = `Review the following process analyses for consistency, completeness, and quality.

## Process Analyses:
{analyses_json}

## Entity Context:
{entity_context}

## Return JSON:

{
  "gaps": [
    "Description of missing steps or information between processes"
  ],
  "conflicts": [
    "Description of contradictory information found"
  ],
  "assumptions": [
    "Things that seem implied but were never explicitly confirmed"
  ],
  "missing_information": [
    "Critical details needed for a complete SOP that weren't discussed"
  ],
  "suggested_processes": [
    "Additional processes that likely exist based on context but weren't discussed"
  ]
}

Be critical and thorough. A good SOP requires identifying what's NOT said as much as what IS said.
Focus on:
- Steps that reference outputs from unstated processes
- Role handoffs where the receiving role's actions aren't documented
- Decision points without clear criteria
- Error handling paths that are incomplete
- Time-sensitive steps without documented SLAs`;
