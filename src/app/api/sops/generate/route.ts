import { NextRequest, NextResponse } from "next/server";
import { store, LOCAL_USER } from "@/lib/local-store";
import { analyzeTranscripts } from "@/lib/ai/transcript-analyzer";
import { generateMultipleSOPs } from "@/lib/ai/sop-generator";
import { generateDiagrams, generateContextGraph } from "@/lib/ai/diagram-generator";
import { parseFile } from "@/lib/file-parser";

export async function POST(request: NextRequest) {
  const { projectId, title, author, department } = await request.json();

  if (!projectId) {
    return NextResponse.json(
      { error: "projectId is required" },
      { status: 400 }
    );
  }

  // Verify project exists
  const { data: project } = store
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .eq("user_id", LOCAL_USER.id)
    .single();

  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  // Get all files for this project
  const { data: files } = store
    .from("files")
    .select("*")
    .eq("project_id", projectId)
    .execute();

  if (!files || files.length === 0) {
    return NextResponse.json(
      { error: "No files found in project" },
      { status: 400 }
    );
  }

  // Check for existing running jobs for this project
  const { data: runningJobs } = store
    .from("jobs")
    .select("*")
    .eq("project_id", projectId)
    .eq("status", "processing")
    .execute();

  if (runningJobs && runningJobs.length > 0) {
    return NextResponse.json(
      { error: "A generation job is already running for this project" },
      { status: 409 }
    );
  }

  // Create a job record
  const { data: job } = store
    .from("jobs")
    .insert({
      user_id: LOCAL_USER.id,
      project_id: projectId,
      job_type: "full_generation",
      status: "queued",
      progress: 0,
      current_stage: "queued",
    })
    .select()
    .single();

  if (!job) {
    return NextResponse.json(
      { error: "Failed to create job" },
      { status: 500 }
    );
  }

  // Start async processing (non-blocking)
  processInBackground(
    job.id as string,
    projectId,
    LOCAL_USER.id,
    files,
    { title: title || (project.name as string), author, department }
  ).catch(console.error);

  return NextResponse.json({ jobId: job.id });
}

async function processInBackground(
  jobId: string,
  projectId: string,
  userId: string,
  files: Array<Record<string, unknown>>,
  config: { title: string; author?: string; department?: string }
) {
  try {
    // Update job status
    store
      .from("jobs")
      .update({ status: "processing", started_at: new Date().toISOString() })
      .eq("id", jobId)
      .single();

    // Step 1: Parse any unparsed files
    store
      .from("jobs")
      .update({ current_stage: "parsing", progress: 0.05 })
      .eq("id", jobId)
      .single();

    const texts: string[] = [];

    for (const file of files) {
      if (file.extracted_text && (file.extracted_text as string).length > 0) {
        texts.push(file.extracted_text as string);
      } else if (file.storage_path) {
        try {
          const { text } = await parseFile(
            file.storage_path as string,
            file.file_type as string
          );
          texts.push(text);
          // Update the file record with parsed text
          store
            .from("files")
            .update({ extracted_text: text, parsing_status: "parsed" })
            .eq("id", file.id)
            .single();
        } catch (err) {
          console.error("Parse error for file:", file.original_name, err);
        }
      }
    }

    if (texts.length === 0) {
      throw new Error("No text could be extracted from uploaded files");
    }

    // Step 2: Run 3-pass analysis
    store
      .from("jobs")
      .update({ current_stage: "analyzing", progress: 0.1 })
      .eq("id", jobId)
      .single();

    const analysis = await analyzeTranscripts(texts, config.title);

    // Step 3: Generate multiple SOPs
    store
      .from("jobs")
      .update({ current_stage: "generating", progress: 0.4 })
      .eq("id", jobId)
      .single();

    const sopResults = await generateMultipleSOPs(analysis, config);

    // Step 4: Generate diagrams for each SOP
    store
      .from("jobs")
      .update({ current_stage: "diagrams", progress: 0.7 })
      .eq("id", jobId)
      .single();

    const totalSOPs = sopResults.length;
    let firstSavedSopId: string | undefined;

    const savedSOPs: {
      title: string;
      source_process: string;
      sections: Array<{ id: string; title: string; content: string; order: number }>;
    }[] = [];

    for (let idx = 0; idx < totalSOPs; idx++) {
      const { sop: sopData, model_used } = sopResults[idx];
      const progressBase = 0.7 + (idx / totalSOPs) * 0.2;

      store
        .from("jobs")
        .update({ progress: progressBase })
        .eq("id", jobId)
        .single();

      // Generate 3 diagrams per SOP (flowchart, mindmap, knowledge graph)
      let diagramsList: Array<{
        diagram_type: string;
        title: string;
        mermaid_syntax: string;
        section_id: string;
      }> = [];

      try {
        diagramsList = await generateDiagrams(
          sopData.title,
          sopData.sections,
          analysis,
          sopData.source_process
        );
      } catch (err) {
        console.error(`Diagram generation failed for SOP ${idx + 1}:`, err);
      }

      // Save SOP to store
      const { data: savedSop } = store
        .from("sops")
        .insert({
          project_id: projectId,
          user_id: userId,
          title: sopData.title,
          version: sopData.version,
          status: "draft",
          sections: sopData.sections,
          analysis_snapshot: analysis,
          document_control: sopData.document_control,
          source_process: sopData.source_process || "",
          confidence_score: sopData.confidence_score,
          confidence_reason: sopData.confidence_reason,
          generation_config: { model: model_used },
        })
        .select()
        .single();

      if (idx === 0 && savedSop) firstSavedSopId = savedSop.id as string;

      // Save diagrams
      if (savedSop && diagramsList.length > 0) {
        store.from("diagrams").insert(
          diagramsList.map((d, i) => ({
            sop_id: savedSop.id,
            diagram_type: d.diagram_type,
            title: d.title,
            mermaid_syntax: d.mermaid_syntax,
            section_id: d.section_id || "",
            display_order: i,
          }))
        );
      }

      // Save to list for context graph
      savedSOPs.push({
        title: sopData.title,
        source_process: sopData.source_process,
        sections: sopData.sections,
      });

      // Create initial revision
      if (savedSop) {
        store.from("sop_revisions").insert({
          sop_id: savedSop.id,
          version: "1.0",
          changed_by: userId,
          change_summary: `Initial version generated for process: ${sopData.source_process || sopData.title}`,
          sections_snapshot: sopData.sections,
        });
      }
    }

    // Step 5: Generate context graph (project-level)
    if (savedSOPs.length > 1) {
      store
        .from("jobs")
        .update({ current_stage: "context_graph", progress: 0.92 })
        .eq("id", jobId)
        .single();

      try {
        const contextGraph = await generateContextGraph(savedSOPs, analysis);
        if (contextGraph) {
          store.from("diagrams").insert({
            sop_id: firstSavedSopId || "",
            project_id: projectId,
            diagram_type: "context_graph",
            title: contextGraph.title,
            mermaid_syntax: contextGraph.mermaid_syntax,
            section_id: "",
            display_order: 0,
          });
        }
      } catch (err) {
        console.error("Context graph generation failed:", err);
      }
    }

    // Mark job as completed
    store
      .from("jobs")
      .update({
        status: "completed",
        sop_id: firstSavedSopId,
        progress: 1.0,
        current_stage: "completed",
        completed_at: new Date().toISOString(),
      })
      .eq("id", jobId)
      .single();
  } catch (error) {
    store
      .from("jobs")
      .update({
        status: "failed",
        error_message:
          error instanceof Error ? error.message : "Unknown error",
        completed_at: new Date().toISOString(),
      })
      .eq("id", jobId)
      .single();
  }
}
