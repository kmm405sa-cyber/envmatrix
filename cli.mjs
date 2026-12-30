#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { crossReference } from "./envmatrix.mjs";

const args = process.argv.slice(2);
if (args.includes("-h") || args.includes("--help")) {
  console.log(`envmatrix - cross-reference env vars used in code vs .env.example

Usage:
  node cli.mjs [rootDir] [envFile] [--strict] [--json]

Options:
  --strict   Also exit 1 when unused keys exist in envFile
  --json     Output structured JSON report
  -h, --help Show this help`);
  process.exit(0);
}

const flags = new Set(args.filter((a) => a.startsWith("--")));
const pos = args.filter((a) => !a.startsWith("-"));
const root = pos[0] || ".";
const envFile = pos[1] || path.join(root, ".env.example");

if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
  console.error(`envmatrix: directory not found: ${root}`);
  process.exit(2);
}

const res = crossReference(root, envFile);
const failed = res.undeclared.length > 0 || (flags.has("--strict") && res.unused.length > 0);

if (flags.has("--json")) {
  console.log(JSON.stringify(res, null, 2));
  process.exit(failed ? 1 : 0);
}

if (!res.envFileExists) {
  console.error(`[WARN] env file not found: ${envFile} (treating declared keys as empty)`);
}
for (const k of res.undeclared) console.log(`[UNDECLARED] ${k} (referenced in code, missing in ${envFile})`);
for (const k of res.unused) console.log(`[UNUSED]     ${k} (declared in ${envFile}, never referenced)`);
if (!res.undeclared.length && !res.unused.length && res.envFileExists) {
  console.log("envmatrix: OK — code and env file match.");
}
process.exit(failed ? 1 : 0);
