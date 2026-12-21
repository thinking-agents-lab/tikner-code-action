import { describe, expect, test } from "bun:test";
import { mkdtemp, readFile } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";
import {
  automationMcpConfig,
  automationPrompt,
  isAutomationEvent,
  prepareAutomation,
} from "../src/github/automation";
import { GITHUB_MCP_SERVER_IMAGE } from "../src/mcp/install-mcp-server";

describe("automatic runs", () => {
  test("are those without an issue nor a pull request", () => {
    expect(isAutomationEvent("workflow_run")).toBe(true);
    expect(isAutomationEvent("workflow_dispatch")).toBe(true);
    expect(isAutomationEvent("repository_dispatch")).toBe(true);
    expect(isAutomationEvent("schedule")).toBe(true);
    expect(isAutomationEvent("issue_comment")).toBe(false);
    expect(isAutomationEvent("pull_request")).toBe(false);
    expect(isAutomationEvent(undefined)).toBe(false);
  });

  test("need a prompt", () => {
    expect(() => automationPrompt("  ", "Be short.")).toThrow("`prompt`");
  });

  test("write the workflow's prompt and instructions for tikner", async () => {
    const dir = await mkdtemp(join(tmpdir(), "tikner-"));
    process.env.DIRECT_PROMPT = "Explain the failure.";
    process.env.CUSTOM_INSTRUCTIONS = "In French.";
    try {
      await prepareAutomation("token-1", dir);
    } finally {
      delete process.env.DIRECT_PROMPT;
      delete process.env.CUSTOM_INSTRUCTIONS;
    }
    expect(await readFile(join(dir, "tikner-prompt.txt"), "utf-8")).toBe(
      "Explain the failure.\n\nIn French.",
    );
  });

  test("get the GitHub server only when one of its tools is allowed", () => {
    const given = automationMcpConfig(
      "Bash(git log:*),mcp__github__add_issue_comment",
      "token-1",
    );
    const { mcpServers } = JSON.parse(given);
    expect(Object.keys(mcpServers)).toEqual(["github"]);
    expect(mcpServers.github.args).toContain(GITHUB_MCP_SERVER_IMAGE);
    expect(mcpServers.github.env.GITHUB_PERSONAL_ACCESS_TOKEN).toBe("token-1");
    expect(automationMcpConfig("mcp__jira__add_comment", "token-1")).toBe("");
    expect(automationMcpConfig("", "token-1")).toBe("");
  });
});
