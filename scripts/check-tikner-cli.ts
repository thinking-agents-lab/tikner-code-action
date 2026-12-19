#!/usr/bin/env bun
// Runs the action's own "Run Tikner Code" step (taken from action.yml, not copied) against the installed `tikner`,
// with every input set and no Tikner key: the binary must parse every flag and stop at the login, never at the
// command line. No model is called.
//
// A flag the binary no longer knows exits 2, which the action would read as needs_input ("Tikner asked
// questions"): this check fails instead.
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ACTION = join(import.meta.dir, "..", "action.yml");
const PROMPT = "/tmp/tikner-prompts/tikner-prompt.txt";
const PERMISSION_MODES = ["acceptEdits", "auto", "bypassPermissions", "plan"];

/** The `run: |` script of the step with `id: tikner-code`. */
export function runScript(actionYaml: string): string {
  const lines = actionYaml.split("\n");
  const id = lines.findIndex((line) => line.trim() === "id: tikner-code");
  if (id < 0) throw new Error("action.yml has no step with id: tikner-code");
  const run = lines.findIndex(
    (line, index) => index > id && line.trim() === "run: |",
  );
  if (run < 0) throw new Error("the tikner-code step has no `run: |` script");
  const indent = lines[run]!.search(/\S/) + 2;
  const body: string[] = [];
  for (const line of lines.slice(run + 1)) {
    if (line.trim() && line.search(/\S/) < indent) break;
    body.push(line.slice(indent));
  }
  return body.join("\n");
}

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

async function check(script: string, mode: string): Promise<void> {
  const dir = mkdtempSync(join(tmpdir(), "tikner-cli-"));
  const home = join(dir, "home"); // no saved key
  mkdirSync(home);
  const githubOutput = join(dir, "github-output");
  writeFileSync(githubOutput, "");

  const env: Record<string, string> = {
    PATH: process.env.PATH ?? "",
    HOME: home,
    GITHUB_OUTPUT: githubOutput,
    TIMEOUT_MINUTES: "2",
    MAX_TURNS: "5",
    PERMISSION_MODE: mode,
    MCP_CONFIG: JSON.stringify({ mcpServers: {} }),
    SARIF_FILE: join(dir, "findings.sarif"),
    TIKNER_CODE_ACTION: "1",
    TIKNER_DIRECT_PROMPT: "",
    // prepare.ts exports these; the same forms as the action builds (src/create-prompt)
    ALLOWED_TOOLS:
      "Edit,Glob,Grep,LS,Read,Write,mcp__github_file_ops__commit_files,mcp__github_file_ops__delete_files,mcp__github_comment__update_pull_request_comment,Bash(git log:*)",
    DISALLOWED_TOOLS: "WebSearch,WebFetch,Bash(rm:*)",
  };

  const run = Bun.spawn(["bash", "-e", "-c", script], {
    env,
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, code] = await Promise.all([
    new Response(run.stdout).text(),
    new Response(run.stderr).text(),
    run.exited,
  ]);
  const both = `${stdout}\n${stderr}`;

  if (/No such option|Usage: tikner|Invalid value/.test(both)) {
    fail(`[${mode}] tikner refused the action's command line:\n${both}`);
  }
  const result = stdout
    .split("\n")
    .filter((line) => line.trim().startsWith("{"))
    .map((line) => JSON.parse(line))
    .findLast((message) => message.type === "result");
  if (!result) fail(`[${mode}] no JSON result from tikner:\n${both}`);
  if (!/not logged in/i.test(String(result.result))) {
    fail(
      `[${mode}] expected tikner to stop at the login, got: ${result.result}`,
    );
  }
  const outputs = readFileSync(githubOutput, "utf8");
  if (code !== 1 || !outputs.includes("conclusion=failure")) {
    fail(
      `[${mode}] expected exit 1 and conclusion=failure, got exit ${code} and:\n${outputs}`,
    );
  }
  if (!outputs.includes("execution_file=")) {
    fail(`[${mode}] the step wrote no execution_file`);
  }
  console.log(
    `✓ ${mode}: every flag accepted, stopped at the login (exit 1, failure)`,
  );
}

if (import.meta.main) {
  const script = runScript(readFileSync(ACTION, "utf8"));
  mkdirSync("/tmp/tikner-prompts", { recursive: true });
  writeFileSync(PROMPT, "Say hello.\n");
  for (const mode of PERMISSION_MODES) await check(script, mode);
}
