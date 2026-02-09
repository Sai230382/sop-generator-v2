import { callClaudeJSON } from "./claude-client";
import {
  EntityExtractionSchema,
  ProcessAnalysisSchema,
  GapAnalysisSchema,
  type EntityExtraction,
  type ProcessAnalysis,
  type GapAnalysis,
  type FullAnalysisResult,
} from "@/types/analysis";
import {
  ENTITY_EXTRACTION_SYSTEM,
  ENTITY_EXTRACTION_USER,
  DEEP_PROCESS_ANALYSIS_SYSTEM,
  DEEP_PROCESS_ANALYSIS_USER,
  GAP_ANALYSIS_SYSTEM,
  GAP_ANALYSIS_USER,
} from "./prompts/analysis-prompts";

function countTokens(text: string): number {
  // Rough estimate: ~4 chars per token
  return Math.ceil(text.length / 4);
}

export async function analyzeTranscripts(
  texts: string[],
  projectContext: string = ""
): Promise<FullAnalysisResult> {
  let combinedText = texts.join("\n\n---\n\n");
  let totalTokens = countTokens(combinedText);

  // Limit input to ~10k tokens
  const maxInputTokens = 10000;
  if (totalTokens > maxInputTokens) {
    const ratio = maxInputTokens / totalTokens;
    const truncated = texts.map((t) => {
      const charLimit = Math.floor(t.length * ratio);
      return t.substring(0, charLimit) + "\n\n[... transcript truncated for length ...]";
    });
    combinedText = truncated.join("\n\n---\n\n");
    totalTokens = countTokens(combinedText);
    console.log(`[Analyzer] Truncated input to ~${totalTokens} tokens`);
  }

  console.log(`[Analyzer] Starting 3-pass analysis (~${totalTokens} tokens)`);

  // Pass 1: Entity extraction
  console.log("[Analyzer] Pass 1/3: Entity extraction...");
  const entities = await extractEntities(combinedText, projectContext);
  console.log(
    `[Analyzer] Found ${entities.processes.length} processes, ${entities.roles.length} roles, ${entities.tools.length} tools`
  );

  // Pass 2: Deep process analysis — limit to max 3 processes
  const maxProcesses = 3;
  const processesToAnalyze = entities.processes.slice(0, maxProcesses);
  if (entities.processes.length > maxProcesses) {
    console.log(
      `[Analyzer] Limiting to top ${maxProcesses} of ${entities.processes.length} processes`
    );
  }

  const processAnalyses: ProcessAnalysis[] = [];
  for (let i = 0; i < processesToAnalyze.length; i++) {
    const process = processesToAnalyze[i];
    console.log(
      `[Analyzer] Pass 2/3: Process ${i + 1}/${processesToAnalyze.length}: ${process.name}`
    );
    const analysis = await analyzeProcess(
      process.name,
      combinedText,
      entities
    );
    processAnalyses.push(analysis);
  }

  // Pass 3: Gap analysis
  console.log("[Analyzer] Pass 3/3: Gap analysis...");
  const gapAnalysis = await runGapAnalysis(processAnalyses, entities);

  console.log("[Analyzer] All 3 passes complete!");

  return {
    entities,
    process_analyses: processAnalyses,
    gap_analysis: gapAnalysis,
  };
}

async function extractEntities(
  text: string,
  projectContext: string
): Promise<EntityExtraction> {
  const contextSection = projectContext
    ? `## Project Context:\n${projectContext}\n`
    : "";

  const prompt = ENTITY_EXTRACTION_USER
    .replace("{context_section}", contextSection)
    .replace("{text}", text);

  const result = await callClaudeJSON({
    systemPrompt: ENTITY_EXTRACTION_SYSTEM,
    userPrompt: prompt,
    maxTokens: 8192,
  });

  return EntityExtractionSchema.parse(result);
}

async function analyzeProcess(
  processName: string,
  text: string,
  entities: EntityExtraction
): Promise<ProcessAnalysis> {
  const entityContext = JSON.stringify(
    {
      processes: entities.processes,
      roles: entities.roles,
      tools: entities.tools,
      business_context: entities.business_context,
    },
    null,
    2
  );

  const prompt = DEEP_PROCESS_ANALYSIS_USER
    .replaceAll("{process_name}", processName)
    .replace("{entity_context}", entityContext)
    .replace("{text}", text);

  const result = await callClaudeJSON({
    systemPrompt: DEEP_PROCESS_ANALYSIS_SYSTEM,
    userPrompt: prompt,
    maxTokens: 16384,
  });

  return ProcessAnalysisSchema.parse(result);
}

async function runGapAnalysis(
  processAnalyses: ProcessAnalysis[],
  entities: EntityExtraction
): Promise<GapAnalysis> {
  const analysesJson = JSON.stringify(processAnalyses, null, 2);

  const entityContext = JSON.stringify(
    {
      roles: entities.roles,
      tools: entities.tools,
      kpis: entities.kpis,
      business_context: entities.business_context,
    },
    null,
    2
  );

  const prompt = GAP_ANALYSIS_USER
    .replace("{analyses_json}", analysesJson)
    .replace("{entity_context}", entityContext);

  const result = await callClaudeJSON({
    systemPrompt: GAP_ANALYSIS_SYSTEM,
    userPrompt: prompt,
    maxTokens: 8192,
  });

  return GapAnalysisSchema.parse(result);
}
