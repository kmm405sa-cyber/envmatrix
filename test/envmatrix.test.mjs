import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { crossReference, parseEnvKeys } from "../envmatrix.mjs";

test("crossReference finds undeclared and unused env vars across languages", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "envmatrix-"));
  try {
    fs.writeFileSync(path.join(tmp, ".env.example"), "API_URL=\nDEAD_VAR=\nexport PY_DICT='x'\n");
    fs.writeFileSync(
      path.join(tmp, "app.js"),
      "const u = process.env.API_URL;\nconst k = process.env.MISSING_KEY;\nconst m = import.meta.env.VITE_TOKEN;\n"
    );
    fs.writeFileSync(
      path.join(tmp, "worker.py"),
      'x = os.getenv("PY_SECRET")\ny = os.environ["PY_DICT"]\n'
    );
    fs.writeFileSync(path.join(tmp, "main.go"), '_, ok := os.LookupEnv("GO_PORT")\n');
    fs.writeFileSync(path.join(tmp, "run.ps1"), '$v = $env:PS_FLAG\n');
    fs.mkdirSync(path.join(tmp, "node_modules"));
    fs.writeFileSync(path.join(tmp, "node_modules", "dep.js"), "process.env.IGNORED_DEP\n");

    const res = crossReference(tmp, path.join(tmp, ".env.example"));
    assert.deepEqual(res.undeclared, ["GO_PORT", "MISSING_KEY", "PS_FLAG", "PY_SECRET", "VITE_TOKEN"]);
    assert.deepEqual(res.unused, ["DEAD_VAR"]);
    assert.equal(res.envFileExists, true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("parseEnvKeys ignores comments and blank lines", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "envmatrix-keys-"));
  try {
    const f = path.join(tmp, ".env.example");
    fs.writeFileSync(f, "# comment\n\nFOO=bar\nexport BAR=baz\n");
    assert.deepEqual([...parseEnvKeys(f)], ["FOO", "BAR"]);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("CLI --help and --json work cleanly", () => {
  const helpOut = execFileSync(process.execPath, ["cli.mjs", "--help"], { encoding: "utf8" });
  assert.match(helpOut, /Usage:/);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "envmatrix-cli-"));
  try {
    fs.writeFileSync(path.join(tmp, ".env.example"), "OK_VAR=\n");
    fs.writeFileSync(path.join(tmp, "index.mjs"), 'console.log(process.env["OK_VAR"]);\n');
    const out = execFileSync(process.execPath, ["cli.mjs", tmp, "--json"], { encoding: "utf8" });
    const parsed = JSON.parse(out);
    assert.deepEqual(parsed.undeclared, []);
    assert.deepEqual(parsed.unused, []);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
