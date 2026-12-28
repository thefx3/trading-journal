// PostToolUse: formats the edited file only.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, relative } from "node:path";

let raw = "";
for await (const chunk of process.stdin) raw += chunk;
const file = JSON.parse(raw).tool_input?.file_path;
const root = join(import.meta.dirname, "..", "..");
const prettier = join(root, "node_modules/prettier/bin/prettier.cjs");

if (
  file &&
  /\.(ts|tsx|mjs|css|json|md)$/.test(file) &&
  !relative(root, file).startsWith("..") &&
  existsSync(file) &&
  existsSync(prettier)
)
  try {
    execFileSync(process.execPath, [prettier, "--write", file], {
      cwd: root,
      stdio: ["ignore", "ignore", "pipe"],
    });
  } catch (error) {
    console.error(`Prettier failed: ${String(error.stderr).slice(0, 500)}`);
    process.exit(2);
  }
