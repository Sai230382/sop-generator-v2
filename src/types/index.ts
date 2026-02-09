// ── Projects ──

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description: string;
  status: "active" | "archived";
  tags: string[];
  created_at: string;
  updated_at: string;
  // Joined data
  file_count?: number;
  sop_count?: number;
}

// ── Files ──

export type FileType = "pdf" | "docx" | "xlsx" | "csv";
export type ParsingStatus = "pending" | "parsing" | "parsed" | "failed";

export interface UploadedFile {
  id: string;
  project_id: string;
  user_id: string;
  original_name: string;
  file_type: FileType;
  storage_path: string;
  file_size_bytes: number;
  parsing_status: ParsingStatus;
  extracted_text: string;
  text_metadata: Record<string, unknown>;
  parsing_error: string | null;
  created_at: string;
  updated_at: string;
}

// ── SOPs ──

export type SOPStatus = "draft" | "review" | "approved" | "archived";

export interface SOPSection {
  id: string;
  title: string;
  content: string;
  order: number;
  section_type?: string;
}

export interface SOP {
  id: string;
  project_id: string;
  user_id: string;
  title: string;
  version: string;
  status: SOPStatus;
  sections: SOPSection[];
  analysis_snapshot: Record<string, unknown> | null;
  document_control: Record<string, unknown>;
  generation_config: Record<string, unknown>;
  source_process: string;
  confidence_score: number;
  confidence_reason: string;
  created_at: string;
  updated_at: string;
}

// ── Diagrams ──

export type DiagramType =
  | "flowchart"
  | "mindmap"
  | "knowledge_graph"
  | "context_graph";

export interface Diagram {
  id: string;
  sop_id: string;
  project_id?: string;
  diagram_type: DiagramType;
  title: string;
  mermaid_syntax: string;
  section_id: string;
  display_order: number;
  created_at: string;
  updated_at: string;
}

// ── Jobs ──

export type JobType = "full_generation" | "section_regeneration" | "export";
export type JobStatus = "queued" | "processing" | "completed" | "failed";

export interface Job {
  id: string;
  user_id: string;
  project_id: string;
  sop_id: string | null;
  job_type: JobType;
  status: JobStatus;
  current_stage: string;
  progress: number;
  stages_completed: string[];
  error_message: string | null;
  metadata: Record<string, unknown>;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

// ── SOP Revisions ──

export interface SOPRevision {
  id: string;
  sop_id: string;
  version: string;
  changed_by: string;
  change_summary: string;
  sections_snapshot: SOPSection[];
  created_at: string;
}
