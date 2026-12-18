import { cp, lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const SCHEMA_NAME = "superspec";
const CONFIG_NAMES = ["config.yaml", "config.yml"] as const;

/**
 * Vendored schema directory at the extension root.
 * Callers pass the extension root (repo root or `join(__dirname, "..")` from the service bundle).
 */
export function superspecSchemaVendorRoot(extensionRoot: string): string {
  return join(extensionRoot, "vendor", "superspec-schema");
}

export async function ensureSuperspecSchema(
  planningRoot: string,
  vendorRoot: string,
): Promise<{ installed: boolean; message: string | null }> {
  await lstat(vendorRoot);
  const destination = join(planningRoot, "schemas", SCHEMA_NAME);
  let hadSchema = true;
  try {
    await lstat(join(destination, "schema.yaml"));
  } catch (caught) {
    if ((caught as NodeJS.ErrnoException).code !== "ENOENT") throw caught;
    hadSchema = false;
  }
  await mkdir(destination, { recursive: true });
  await cp(vendorRoot, destination, { recursive: true });
  const schemaLine = `schema: ${SCHEMA_NAME}`;
  let configPath: string | null = null;
  for (const name of CONFIG_NAMES) {
    const candidate = join(planningRoot, name);
    try {
      await lstat(candidate);
      configPath = candidate;
      break;
    } catch (caught) {
      if ((caught as NodeJS.ErrnoException).code !== "ENOENT") throw caught;
    }
  }
  if (!configPath) {
    configPath = join(planningRoot, "config.yaml");
    await writeFile(configPath, `${schemaLine}\n`, "utf8");
    return {
      installed: true,
      message: hadSchema ? null : "Installed SuperSpec schema and created config.yaml.",
    };
  }
  const previous = await readFile(configPath, "utf8");
  const next = /^schema:\s*.*$/m.test(previous)
    ? previous.replace(/^schema:\s*.*$/m, schemaLine)
    : `${schemaLine}\n${previous}`;
  if (next !== previous) await writeFile(configPath, next, "utf8");
  if (hadSchema && next === previous) return { installed: false, message: null };
  return {
    installed: true,
    message: hadSchema
      ? `Set planning schema to ${SCHEMA_NAME}.`
      : `Installed SuperSpec schema under schemas/${SCHEMA_NAME}.`,
  };
}

export const artifactDocumentLabel = (artifactId: string, selector: string): string => {
  if (artifactId === "specs") return selector;
  const labels: Record<string, string> = {
    brainstorm: "Brainstorm",
    proposal: "Proposal",
    design: "Design",
    tasks: "Tasks",
    plan: "Plan",
    apply: "Apply",
    verify: "Verify",
    finalize: "Finalize",
  };
  return labels[artifactId] ?? selector;
};
