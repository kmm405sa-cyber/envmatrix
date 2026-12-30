# envmatrix (Node.js)

Cross-references env vars **used in source code** (`process.env`, `import.meta.env`, `Deno.env.get`, `os.getenv`/`os.environ`, `os.Getenv`/`os.LookupEnv`, `Environment.GetEnvironmentVariable`, `$env:`) against keys **declared in `.env.example`** — catching undeclared runtime vars and dead config entries.

![envmatrix live demo](docs/demo.png)

## Tutorial

### 1. Audit a repository against `.env.example`
```bash
node cli.mjs path/to/repo path/to/repo/.env.example
```

### 2. Fail on unused keys too (`--strict`) & output JSON
```bash
node cli.mjs path/to/repo --strict --json
```

### Exit Codes
- `0`: No undeclared keys (and no unused keys with `--strict`)
- `1`: Undeclared (or `--strict` unused) keys detected
- `2`: Target directory does not exist

## Tests
```bash
npm test
```

License: MIT (2026).
