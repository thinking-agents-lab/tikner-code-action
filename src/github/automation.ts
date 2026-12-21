import * as core from "@actions/core";
import { mkdir, writeFile } from "fs/promises";
import { githubServer } from "../mcp/install-mcp-server";

export const AUTOMATION_EVENTS = [
  "workflow_run",
  "workflow_dispatch",
  "repository_dispatch",
  "schedule",
];

export function isAutomationEvent(eventName: string | undefined): boolean {
  return AUTOMATION_EVENTS.includes(eventName ?? "");
}

export function automationPrompt(
  prompt: string,
  customInstructions: string,
): string {
  if (!prompt.trim()) {
    throw new Error(
      "this event has no issue nor pull request: give the action a `prompt` that says what to do",
    );
  }
  return [prompt.trim(), customInstructions.trim()]
    .filter((part) => part)
    .join("\n\n");
}

export function automationMcpConfig(
  allowedTools: string,
  githubToken: string,
): string {
  return /(^|[\s,])mcp__github__/.test(allowedTools)
    ? JSON.stringify({ mcpServers: { github: githubServer(githubToken) } })
    : "";
}

export async function prepareAutomation(
  githubToken: string,
  promptDir = "/tmp/tikner-prompts",
): Promise<void> {
  const prompt = automationPrompt(
    process.env.DIRECT_PROMPT ?? "",
    process.env.CUSTOM_INSTRUCTIONS ?? "",
  );
  await mkdir(promptDir, { recursive: true });
  await writeFile(`${promptDir}/tikner-prompt.txt`, prompt);
  core.exportVariable("ALLOWED_TOOLS", process.env.ALLOWED_TOOLS ?? "");
  core.exportVariable("DISALLOWED_TOOLS", process.env.DISALLOWED_TOOLS ?? "");
  core.setOutput(
    "mcp_config",
    automationMcpConfig(process.env.ALLOWED_TOOLS ?? "", githubToken),
  );
  core.setOutput("contains_trigger", "true");
}
