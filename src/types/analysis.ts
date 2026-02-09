import { z } from "zod";

// ── Coercion helpers (replaces Python's _flatten_to_strings) ──

function flattenToStrings(values: unknown[]): string[] {
  const result: string[] = [];
  for (const v of values) {
    if (typeof v === "string") {
      result.push(v);
    } else if (v && typeof v === "object" && !Array.isArray(v)) {
      const parts = Object.entries(v as Record<string, unknown>).map(
        ([k, val]) => `${k}: ${val}`
      );
      result.push(parts.join(" | "));
    } else {
      result.push(String(v));
    }
  }
  return result;
}

const coercedStringArray = z.preprocess((val) => {
  if (!Array.isArray(val)) return [];
  return flattenToStrings(val);
}, z.array(z.string()));

const coercedString = z.preprocess((val) => {
  if (val === null || val === undefined) return "";
  if (typeof val === "object" && !Array.isArray(val)) {
    return Object.entries(val as Record<string, unknown>)
      .map(([k, v]) => `${k}: ${v}`)
      .join(" | ");
  }
  return String(val);
}, z.string());

const coercedBool = z.preprocess((val) => {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") return ["true", "yes", "1"].includes(val.toLowerCase());
  return Boolean(val);
}, z.boolean());

// ── Entity Extraction ──

export const ProcessEntitySchema = z.object({
  name: z.string(),
  description: z.string().default(""),
});

export const RoleEntitySchema = z.object({
  name: z.string(),
  responsibilities: z.array(z.string()).default([]),
});

export const ToolEntitySchema = z.object({
  name: z.string(),
  purpose: z.string().default(""),
});

export const EntityExtractionSchema = z.object({
  processes: z.array(ProcessEntitySchema).default([]),
  roles: z.array(RoleEntitySchema).default([]),
  tools: z.array(ToolEntitySchema).default([]),
  kpis: coercedStringArray.default([]),
  definitions: z.record(z.string(), z.string()).default({}),
  business_context: coercedString.default(""),
});

// ── Process Analysis ──

export const ProcessStepSchema: z.ZodType<{
  step_number: string;
  action: string;
  responsible_role: string;
  expected_output: string;
  time_estimate: string;
  is_decision_point: boolean;
  decision_criteria: string;
  sub_steps: unknown[];
}> = z.object({
  step_number: coercedString.default(""),
  action: coercedString.default(""),
  responsible_role: coercedString.default(""),
  expected_output: coercedString.default(""),
  time_estimate: coercedString.default(""),
  is_decision_point: coercedBool.default(false),
  decision_criteria: coercedString.default(""),
  sub_steps: z.lazy(() => z.array(ProcessStepSchema)).default([]),
});

export const ProcessAnalysisSchema = z.object({
  process_name: z.string(),
  steps: z.array(ProcessStepSchema).default([]),
  prerequisites: coercedStringArray.default([]),
  exceptions: coercedStringArray.default([]),
  handoff_points: coercedStringArray.default([]),
  quality_gates: coercedStringArray.default([]),
  dependencies: coercedStringArray.default([]),
});

// ── Gap Analysis ──

export const GapAnalysisSchema = z.object({
  gaps: coercedStringArray.default([]),
  conflicts: coercedStringArray.default([]),
  assumptions: coercedStringArray.default([]),
  missing_information: coercedStringArray.default([]),
  suggested_processes: coercedStringArray.default([]),
});

// ── Full Analysis ──

export const FullAnalysisResultSchema = z.object({
  entities: EntityExtractionSchema,
  process_analyses: z.array(ProcessAnalysisSchema).default([]),
  gap_analysis: GapAnalysisSchema.default({
    gaps: [],
    conflicts: [],
    assumptions: [],
    missing_information: [],
    suggested_processes: [],
  }),
});

// ── Inferred Types ──

export type ProcessEntity = z.infer<typeof ProcessEntitySchema>;
export type RoleEntity = z.infer<typeof RoleEntitySchema>;
export type ToolEntity = z.infer<typeof ToolEntitySchema>;
export type EntityExtraction = z.infer<typeof EntityExtractionSchema>;
export type ProcessStep = z.infer<typeof ProcessStepSchema>;
export type ProcessAnalysis = z.infer<typeof ProcessAnalysisSchema>;
export type GapAnalysis = z.infer<typeof GapAnalysisSchema>;
export type FullAnalysisResult = z.infer<typeof FullAnalysisResultSchema>;
