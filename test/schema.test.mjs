import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, rm, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  artifactDocumentLabel,
  ensureSuperspecSchema,
  superspecSchemaVendorRoot,
} from "../build/superspec-schema.mjs";

test("artifact labels prefer SuperSpec names except multi-file specs", () => {
  assert.equal(artifactDocumentLabel("plan", "plan.md"), "Plan");
  assert.equal(artifactDocumentLabel("finalize", "finalize.md"), "Finalize");
  assert.equal(artifactDocumentLabel("specs", "specs/auth/spec.md"), "specs/auth/spec.md");
});

test("ensureSuperspecSchema copies vendor schema and sets config schema", async () => {
  const root = await mkdtemp(join(tmpdir(), "superspec-schema-"));
  try {
    const planning = join(root, "openspec");
    await mkdir(planning, { recursive: true });
    await writeFile(join(planning, "config.yaml"), "profile: custom\n", "utf8");
    const vendor = superspecSchemaVendorRoot(process.cwd());
    const result = await ensureSuperspecSchema(planning, vendor);
    assert.equal(result.installed, true);
    const schema = await readFile(join(planning, "schemas", "superspec", "schema.yaml"), "utf8");
    assert.match(schema, /name:\s*SuperSpec/);
    const config = await readFile(join(planning, "config.yaml"), "utf8");
    assert.match(config, /^schema:\s*superspec$/m);
    assert.match(config, /profile:\s*custom/);
    const again = await ensureSuperspecSchema(planning, vendor);
    assert.equal(again.installed, false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
