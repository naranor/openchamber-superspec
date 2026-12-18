import type { Skills } from "../contracts.js";
import type { Stage } from "../model.js";

export const stages: { id: Stage; label: string; action: string }[] = [
  { id: "planning", label: "Planning", action: "propose" },
  { id: "ready", label: "Ready", action: "apply" },
  { id: "progress", label: "In progress", action: "apply" },
  { id: "complete", label: "Complete", action: "archive" },
];

export const workflowLabel = (stage: Stage) => stages.find((item) => item.id === stage)!.action;
export const stageLabel = (stage: Stage) => stages.find((item) => item.id === stage)!.label;

export type Workflow =
  "propose" | "ff" | "continue" | "explore" | "apply" | "update" | "verify" | "archive";
export type Destination = "current" | "chat" | "worktree";
export type WorkflowIntent = `${Workflow}:${Destination}`;
export const workflowDestinations = (workflow: Workflow): readonly Destination[] =>
  workflow === "apply" ? ["current", "chat", "worktree"] : ["current", "chat"];
export type ProjectWorkflow = "config" | "specs";
export type ProjectAction = "create config" | "update config" | "generate specs";
/** Closeout-first order while tasks are done but SuperSpec finalize is still open. */
export const progressCloseout: readonly Workflow[] = ["continue", "verify", "apply", "update"];
export const workflows: Record<Stage, readonly Workflow[]> = {
  planning: ["propose", "explore"],
  ready: ["apply", "update", "explore"],
  progress: ["apply", "verify", "continue", "update"],
  complete: ["archive", "continue", "verify"],
};
const candidates: Record<Stage, readonly Workflow[]> = {
  planning: ["propose", "ff", "continue", "explore"],
  ready: workflows.ready,
  progress: workflows.progress,
  complete: workflows.complete,
};
export const workflowSkills: Record<Workflow, string> = {
  propose: "openspec-propose",
  ff: "openspec-ff-change",
  continue: "openspec-continue-change",
  explore: "openspec-explore",
  apply: "openspec-apply-change",
  update: "openspec-update-change",
  verify: "openspec-verify-change",
  archive: "openspec-archive-change",
};

/** Configured or installed workflows; null preserves defaults when the profile is unknown. */
export function availableWorkflows(skills: Skills | null): ReadonlySet<Workflow> | null {
  const profile = skills?.profile;
  if (!skills || !profile) return null;
  return new Set(
    (Object.keys(workflowSkills) as Workflow[]).filter(
      (workflow) =>
        profile.workflows.includes(workflow) || skills.skills.includes(workflowSkills[workflow]),
    ),
  );
}

export type WorkflowContext = {
  completedTasks?: number;
  totalTasks?: number;
};

function defaultsFor(stage: Stage, context?: WorkflowContext): readonly Workflow[] {
  if (
    stage === "progress" &&
    context &&
    (context.totalTasks ?? 0) > 0 &&
    context.completedTasks === context.totalTasks
  )
    return progressCloseout;
  return workflows[stage];
}

/** A stage with no available candidate keeps its default actions. */
export function stageWorkflows(
  stage: Stage,
  available: ReadonlySet<Workflow> | null | undefined,
  context?: WorkflowContext,
): readonly Workflow[] {
  const fallback = defaultsFor(stage, context);
  if (!available) return fallback;
  const pool = stage === "planning" ? candidates.planning : fallback;
  const offered = pool.filter((workflow) => available.has(workflow));
  return offered.length ? offered : fallback;
}
