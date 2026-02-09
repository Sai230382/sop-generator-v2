"use client";

import { useEffect, useState } from "react";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, Loader2, AlertCircle } from "lucide-react";

interface Stage {
  id: string;
  label: string;
}

const STAGES: Stage[] = [
  { id: "parsing", label: "Parsing uploaded files" },
  { id: "analyzing", label: "Analyzing transcripts" },
  { id: "generating", label: "Generating SOP sections" },
  { id: "diagrams", label: "Creating flowcharts & diagrams" },
  { id: "completed", label: "Complete" },
];

interface GenerationProgressProps {
  jobId: string;
  onComplete?: (data: Record<string, unknown>) => void;
  onError?: (error: string) => void;
}

export function GenerationProgress({
  jobId,
  onComplete,
  onError,
}: GenerationProgressProps) {
  const [currentStage, setCurrentStage] = useState("queued");
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("Starting...");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let interval: NodeJS.Timeout;

    async function poll() {
      try {
        const res = await fetch(`/api/jobs/${jobId}/status`);
        if (!res.ok) return;
        const data = await res.json();

        setCurrentStage(data.current_stage || "queued");
        setProgress(Math.round((data.progress || 0) * 100));

        const stageLabels: Record<string, string> = {
          queued: "Waiting to start...",
          parsing: "Parsing uploaded files...",
          analyzing: "Analyzing transcripts with AI...",
          generating: "Generating SOP sections...",
          diagrams: "Creating flowcharts & diagrams...",
          context_graph: "Building context graph...",
          completed: "Generation complete!",
          failed: data.error_message || "Generation failed",
        };
        setMessage(stageLabels[data.current_stage] || data.current_stage);

        if (data.status === "completed") {
          clearInterval(interval);
          onComplete?.(data);
        }
        if (data.status === "failed") {
          clearInterval(interval);
          setError(data.error_message || "Unknown error");
          onError?.(data.error_message || "Unknown error");
        }
      } catch {
        // Retry on network error
      }
    }

    poll();
    interval = setInterval(poll, 3000);

    return () => clearInterval(interval);
  }, [jobId, onComplete, onError]);

  const currentStageIndex = STAGES.findIndex((s) => s.id === currentStage);

  return (
    <div className="space-y-6 p-6">
      <div>
        <div className="flex justify-between text-sm mb-2">
          <span className="font-medium">{message}</span>
          <span className="text-gray-500">{progress}%</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 text-sm p-3 rounded-md flex items-center gap-2">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      )}

      <div className="space-y-3">
        {STAGES.filter((s) => s.id !== "completed").map((stage, idx) => {
          const isCompleted = idx < currentStageIndex;
          const isCurrent = stage.id === currentStage;
          const isPending = idx > currentStageIndex;

          return (
            <div key={stage.id} className="flex items-center gap-3">
              {isCompleted && (
                <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
              )}
              {isCurrent && !error && (
                <Loader2 className="h-5 w-5 text-blue-500 animate-spin flex-shrink-0" />
              )}
              {isCurrent && error && (
                <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
              )}
              {isPending && (
                <div className="h-5 w-5 rounded-full border-2 border-gray-200 flex-shrink-0" />
              )}
              <span
                className={`text-sm ${
                  isCompleted
                    ? "text-green-700"
                    : isCurrent
                    ? "text-blue-700 font-medium"
                    : "text-gray-400"
                }`}
              >
                {stage.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
