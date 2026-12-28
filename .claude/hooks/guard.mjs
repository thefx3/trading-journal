// PreToolUse: asks for confirmation before sensitive operations.
import { existsSync } from "node:fs";

let raw = "";
for await (const chunk of process.stdin) raw += chunk;
const { tool_input: input = {} } = JSON.parse(raw);

function decide(permissionDecision, permissionDecisionReason) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision,
        permissionDecisionReason,
      },
    }),
  );
  process.exit(0);
}

if (input.file_path) {
  const path = input.file_path.replaceAll("\\", "/");
  if (/\/\.env(?!\.example$)[^/]*$/.test(path))
    decide("ask", "Environment files need the user's approval.");
  if (/\/supabase\/migrations\/[^/]+\.sql$/.test(path) && existsSync(path))
    decide("ask", "Existing migrations are immutable; add a new file instead.");
}

if (input.command) {
  const command = input.command.replace(/\s+/g, " ");
  if (
    /\bgit push\b[^;&|]*( --force\b| --force-with-lease\b| -f\b| \+)/.test(
      command,
    )
  )
    decide("deny", "Force pushes are not allowed in this project.");
  const sensitive = [
    [
      /\bgit (reset\b[^;&|]*--hard|clean\b|stash (drop|clear)\b|restore\b)/,
      "This can discard local changes.",
    ],
    [/\bgit checkout\b[^;&|]* (--|\.)( |$)/, "This can discard local changes."],
    [
      /\bsupabase\b[^;&|]*\b(db (push|reset)|migration (up|down|repair))\b/,
      "This changes a Supabase database.",
    ],
    [
      /\bvercel\b[^;&|]*(--prod|\bdeploy\b|\bpromote\b)/,
      "This deploys the application.",
    ],
    [
      /\b(rm|Remove-Item)\b[^;&|]*(\bsrc\b|\bsupabase\b|\bdocs\b|\.git\b|\.env)/i,
      "This deletes project files.",
    ],
  ].find(([pattern]) => pattern.test(command));
  if (sensitive) decide("ask", sensitive[1]);
}
