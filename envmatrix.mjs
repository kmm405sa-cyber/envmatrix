import fs from "node:fs";
import path from "node:path";

const CODE_REF_PATTERNS = [
  /process\.env\.([A-Z][A-Z0-9_]*)\b/g,
  /process\.env\[["']([A-Z][A-Z0-9_]*)["']\]/g,
  /import\.meta\.env\.([A-Z][A-Z0-9_]*)\b/g,
  /Deno\.env\.get\(\s*["']([A-Z][A-Z0-9_]*)["']\s*\)/g,
  /os\.(?:getenv|environ\.get)\(\s*["']([A-Z][A-Z0-9_]*)["']/g,
  /os\.environ\[["']([A-Z][A-Z0-9_]*)["']\]/g,
  /os\.(?:Getenv|LookupEnv)\(\s*"([A-Z][A-Z0-9_]*)"\s*\)/g,
  /Environment\.GetEnvironmentVariable\(\s*"([A-Z][A-Z0-9_]*)"\s*\)/g,
  /\$env:([A-Z][A-Z0-9_]*)\b/gi,
];

const SKIP = new Set([
  ".git",
  "node_modules",
  "__pycache__",
  ".venv",
  "venv",
  "bin",
  "obj",
  "dist",
  "build",
  "target",
  ".next",
  "vendor",
]);

const CODE_EXT = new Set([".js", ".mjs", ".cjs", ".ts", ".tsx", ".py", ".go", ".cs", ".ps1"]);

function walk(dir, files = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, files);
    else if (CODE_EXT.has(path.extname(e.name).toLowerCase())) files.push(p);
  }
  return files;
}

export function parseEnvKeys(envFile) {
  const keys = new Set();
  if (!fs.existsSync(envFile)) return keys;
  for (const raw of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const m = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/);
    if (m) keys.add(m[1]);
  }
  return keys;
}

export function crossReference(rootDir, envFile) {
  const used = new Set();
  for (const f of walk(rootDir)) {
    const text = fs.readFileSync(f, "utf8");
    for (const pat of CODE_REF_PATTERNS) {
      pat.lastIndex = 0;
      let m;
      while ((m = pat.exec(text)) !== null) used.add(m[1].toUpperCase());
    }
  }
  const envFileExists = fs.existsSync(envFile);
  const declared = parseEnvKeys(envFile);
  const undeclared = [...used].filter((k) => !declared.has(k)).sort();
  const unused = [...declared].filter((k) => !used.has(k)).sort();
  return {
    envFileExists,
    used: [...used].sort(),
    declared: [...declared].sort(),
    undeclared,
    unused,
  };
}
