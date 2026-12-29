// VS Code can open terminals in "c:\" while Node.js resolves files in "C:\".
// Vitest then loads itself twice and every test file fails: start it from the
// real path.
import { realpathSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

process.chdir(realpathSync.native(process.cwd()));
await import(pathToFileURL(resolve("node_modules/vitest/vitest.mjs")).href);
