import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const actionPath = join(import.meta.dir, "..", "action.yml");
const action = readFileSync(actionPath, "utf8");

describe("Tikner 0.0.2 action compatibility", () => {
  test("installs the configured Tikner package", () => {
    expect(action).toContain(
      "@thinking-agents-lab-ai/tikner-code@${{ inputs.tikner_version }}",
    );
  });

  test("uses the 0.0.2 stream-json invocation", () => {
    expect(action).toContain("-p --verbose --output-format stream-json");
  });

  test("passes tool and MCP compatibility arguments", () => {
    expect(action).toContain("--allowedTools");
    expect(action).toContain("--disallowedTools");
    expect(action).toContain("--mcp-config");
  });

  test("passes permission, turn, trust, and SARIF options", () => {
    expect(action).toContain("--permission-mode");
    expect(action).toContain("--max-turns");
    expect(action).toContain("--trust-project-mcp");
    expect(action).toContain("--sarif");
  });

  test("configures the 0.0.2 action and proxy environment", () => {
    expect(action).toContain('TIKNER_CODE_ACTION: "1"');
    expect(action).toContain("TIKNER_DIRECT_PROMPT:");
    expect(action).toContain("THINKING_AGENTS_LAB_API_KEY:");
  });

  test("uses the public LiteLLM proxy by default", () => {
    expect(action).toContain("litellm_api_base:");
    expect(action).toContain("https://api.thinkingagentslab.com");
    expect(action).toContain("LITELLM_API_BASE:");
    expect(action).toContain("LITELLM_API_KEY:");
  });

  test("maps Tikner exit codes used by 0.0.2", () => {
    expect(action).toContain('0) echo "conclusion=success"');
    expect(action).toContain('2) echo "conclusion=needs_input"');
  });

  test("rejects custom proxy addresses", () => {
    expect(action).toContain("Only the public Tikner proxy is accepted");
  });
});
