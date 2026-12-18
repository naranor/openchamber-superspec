export type Stage = "planning" | "ready" | "progress" | "complete";

export type Artifact = {
  id: string;
  status: "done" | "skipped" | "ready" | "blocked";
  requires: string[];
  outputPath: string;
};

export type ChangeSummary = {
  id: string;
  goal: string | null;
  affectedAreas: string[];
  artifacts: Artifact[];
  applyRequires: string[];
  completedTasks: number;
  totalTasks: number;
  documents?: { artifactId: string; selector: string; label: string }[];
};

export type DerivedChange = ChangeSummary & {
  stage: Stage;
  completedArtifacts: number;
  totalArtifacts: number;
  pendingCondition: boolean;
};

function requiredArtifactIds(change: ChangeSummary): Set<string> {
  const byId = new Map(change.artifacts.map((artifact) => [artifact.id, artifact]));
  const required = new Set<string>();
  const visit = (id: string): void => {
    if (required.has(id)) return;
    required.add(id);
    byId.get(id)?.requires.forEach(visit);
  };
  change.applyRequires.forEach(visit);
  return required;
}

function isSettled(artifact: Artifact | undefined): boolean {
  return artifact?.status === "done" || artifact?.status === "skipped";
}

export function deriveChange(change: ChangeSummary): DerivedChange {
  const required = requiredArtifactIds(change);
  const applicable = change.artifacts.filter((artifact) => required.has(artifact.id));
  const completedArtifacts = applicable.filter((artifact) => isSettled(artifact)).length;
  const pendingCondition = applicable.some((artifact) => !isSettled(artifact));
  const byId = new Map(change.artifacts.map((artifact) => [artifact.id, artifact]));
  // SuperSpec closeout: keep the change out of Complete until finalize settles.
  const finalize = byId.get("finalize");
  const closeoutPending = !!finalize && !isSettled(finalize);
  const tasksDone = change.totalTasks > 0 && change.completedTasks === change.totalTasks;
  const stage: Stage = pendingCondition
    ? "planning"
    : change.totalTasks === 0 || change.completedTasks === 0
      ? "ready"
      : !tasksDone || closeoutPending
        ? "progress"
        : "complete";

  return {
    ...change,
    stage,
    completedArtifacts,
    totalArtifacts: applicable.length,
    pendingCondition,
  };
}

export function isChangeName(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}
