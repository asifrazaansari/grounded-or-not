import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("CLI reads two files and returns machine-readable JSON", () => {
  const dir = mkdtempSync(join(tmpdir(), "grounded-"));
  try {
    const ref = join(dir, "ref.txt"), answer = join(dir, "answer.txt");
    writeFileSync(ref, "Members can cancel online.");
    writeFileSync(answer, "Members can cancel online. Members receive a free gift.");
    const run = spawnSync(process.execPath, ["src/cli.ts", ref, answer], { encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(JSON.parse(run.stdout).verdict, "partially_supported");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test("CLI reports bad arguments and exits nonzero", () => {
  const run = spawnSync(process.execPath, ["src/cli.ts"], { encoding: "utf8" });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /Usage/);
});
