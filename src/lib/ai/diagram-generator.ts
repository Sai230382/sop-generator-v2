import { callClaude } from "./claude-client";
import { type FullAnalysisResult } from "@/types/analysis";
import type { SOPSection } from "@/types";
import {
  FLOWCHART_SYSTEM,
  FLOWCHART_PROMPT,
  MINDMAP_SYSTEM,
  MINDMAP_PROMPT,
  KNOWLEDGE_GRAPH_SYSTEM,
  KNOWLEDGE_GRAPH_PROMPT,
  CONTEXT_GRAPH_SYSTEM,
  CONTEXT_GRAPH_PROMPT,
} from "./prompts/diagram-prompts";

interface DiagramResult {
  diagram_type: string;
  title: string;
  mermaid_syntax: string;
  section_id: string;
}

export async function generateDiagrams(
  sopTitle: string,
  sections: SOPSection[],
  analysis: FullAnalysisResult,
  processName: string
): Promise<DiagramResult[]> {
  const diagrams: DiagramResult[] = [];

  // 1. Flowchart
  console.log("[DiagramGen] Generating flowchart...");
  try {
    const flowchart = await generateFlowchart(sopTitle, sections);
    if (flowchart) diagrams.push(flowchart);
  } catch (err) {
    console.error("[DiagramGen] Flowchart failed:", err);
  }

  // 2. Mind Map
  console.log("[DiagramGen] Generating mindmap...");
  try {
    const mindmap = await generateMindmap(sopTitle, sections);
    if (mindmap) diagrams.push(mindmap);
  } catch (err) {
    console.error("[DiagramGen] Mindmap failed:", err);
  }

  // 3. Knowledge Graph
  console.log("[DiagramGen] Generating knowledge graph...");
  try {
    const kg = await generateKnowledgeGraph(processName, analysis);
    if (kg) diagrams.push(kg);
  } catch (err) {
    console.error("[DiagramGen] Knowledge graph failed:", err);
  }

  return diagrams;
}

export async function generateContextGraph(
  sops: { title: string; source_process: string; sections: SOPSection[] }[],
  analysis: FullAnalysisResult
): Promise<DiagramResult | null> {
  console.log("[DiagramGen] Generating context graph...");

  const sopsSummary = sops
    .map((s) => {
      const proceduresSection = s.sections.find(
        (sec) => sec.id === "procedures"
      );
      const summary = proceduresSection
        ? proceduresSection.content.substring(0, 500)
        : "No procedures section";
      return `### ${s.title} (Process: ${s.source_process})\n${summary}`;
    })
    .join("\n\n");

  const analysisJson = JSON.stringify(
    {
      entities: analysis.entities,
      process_analyses: analysis.process_analyses.map((pa) => ({
        process_name: pa.process_name,
        steps: pa.steps.slice(0, 5),
        dependencies: pa.dependencies,
        handoff_points: pa.handoff_points,
      })),
    },
    null,
    2
  );

  const prompt = CONTEXT_GRAPH_PROMPT
    .replace("{sops_summary}", sopsSummary)
    .replace("{analysis_json}", analysisJson);

  try {
    const syntax = await callClaude({
      systemPrompt: CONTEXT_GRAPH_SYSTEM,
      userPrompt: prompt,
      maxTokens: 4096,
      temperature: 0.2,
    });

    return {
      diagram_type: "context_graph",
      title: "Project Context Graph — Process Dependencies",
      mermaid_syntax: cleanMermaidSyntax(syntax),
      section_id: "",
    };
  } catch (err) {
    console.error("[DiagramGen] Context graph failed:", err);
    return null;
  }
}

async function generateFlowchart(
  sopTitle: string,
  sections: SOPSection[]
): Promise<DiagramResult | null> {
  const procedures = getSectionContent(sections, "procedures");
  if (!procedures) return null;

  const prompt = FLOWCHART_PROMPT.replace(
    "{procedures_content}",
    procedures
  );

  const syntax = await callClaude({
    systemPrompt: FLOWCHART_SYSTEM,
    userPrompt: prompt,
    maxTokens: 4096,
    temperature: 0.2,
  });

  return {
    diagram_type: "flowchart",
    title: `${sopTitle} — Process Flow`,
    mermaid_syntax: cleanMermaidSyntax(syntax),
    section_id: "procedures",
  };
}

async function generateMindmap(
  sopTitle: string,
  sections: SOPSection[]
): Promise<DiagramResult | null> {
  const sectionsSummary = sections
    .filter((s) => s.content)
    .map((s) => `- ${s.title}: ${s.content.substring(0, 200)}...`)
    .join("\n");

  const prompt = MINDMAP_PROMPT
    .replace("{sop_title}", sopTitle)
    .replace("{sections_summary}", sectionsSummary);

  const syntax = await callClaude({
    systemPrompt: MINDMAP_SYSTEM,
    userPrompt: prompt,
    maxTokens: 2048,
    temperature: 0.2,
  });

  return {
    diagram_type: "mindmap",
    title: `${sopTitle} — Overview`,
    mermaid_syntax: cleanMermaidSyntax(syntax),
    section_id: "",
  };
}

async function generateKnowledgeGraph(
  processName: string,
  analysis: FullAnalysisResult
): Promise<DiagramResult | null> {
  const entitiesJson = JSON.stringify(
    {
      roles: analysis.entities.roles,
      tools: analysis.entities.tools,
      processes: analysis.entities.processes,
    },
    null,
    2
  );

  const processAnalysis = analysis.process_analyses.find(
    (pa) => pa.process_name === processName
  );

  const processAnalysisJson = processAnalysis
    ? JSON.stringify(processAnalysis, null, 2)
    : "No detailed analysis available";

  const prompt = KNOWLEDGE_GRAPH_PROMPT
    .replace("{process_name}", processName)
    .replace("{entities_json}", entitiesJson)
    .replace("{process_analysis_json}", processAnalysisJson);

  const syntax = await callClaude({
    systemPrompt: KNOWLEDGE_GRAPH_SYSTEM,
    userPrompt: prompt,
    maxTokens: 4096,
    temperature: 0.2,
  });

  return {
    diagram_type: "knowledge_graph",
    title: `${processName} — Knowledge Graph`,
    mermaid_syntax: cleanMermaidSyntax(syntax),
    section_id: "",
  };
}

function getSectionContent(sections: SOPSection[], sectionId: string): string {
  const section = sections.find((s) => s.id === sectionId);
  return section?.content || "";
}

function cleanMermaidSyntax(syntax: string): string {
  let cleaned = syntax.trim();
  if (cleaned.startsWith("```")) {
    const lines = cleaned.split("\n");
    const filtered = lines.filter((l) => !l.trim().startsWith("```"));
    cleaned = filtered.join("\n");
  }
  return cleaned.trim();
}
