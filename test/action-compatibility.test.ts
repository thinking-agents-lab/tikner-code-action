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

  test("configures the 0.0.2 action and key environment", () => {
    expect(action).toContain('TIKNER_CODE_ACTION: "1"');
    expect(action).toContain("TIKNER_DIRECT_PROMPT:");
    expect(action).toContain("THINKING_AGENTS_LAB_API_KEY:");
  });

  test("passes only the Tikner key, no model address", () => {
    expect(action).not.toMatch(/litellm|proxy/i);
  });

  test("maps Tikner exit codes used by 0.0.2", () => {
    expect(action).toContain('0) echo "conclusion=success"');
    expect(action).toContain('2) echo "conclusion=needs_input"');
  });

  test("gives tikner the workflow's token for its runs and logs", () => {
    expect(action).toContain("TIKNER_WORKFLOW_TOKEN: ${{ github.token }}");
  });

  test("installs plugins and merges settings before Tikner runs", () => {
    expect(action).toContain("plugins:");
    expect(action).toContain("plugin_marketplaces:");
    expect(action).toContain("settings:");
    expect(action).toContain(
      'tikner plugin install "${source[@]}" -s user --yes',
    );
    expect(action).toContain("'$a * $b'");
    expect(action.indexOf("Install plugins and settings")).toBeGreaterThan(
      action.indexOf("Install Tikner Code"),
    );
    expect(action.indexOf("Install plugins and settings")).toBeLessThan(
      action.indexOf("Run Tikner Code"),
    );
  });

  test("splits tikner_args as a shell would, without running a shell", () => {
    expect(action).toContain("TIKNER_ARGS: ${{ inputs.tikner_args }}");
    expect(action).toContain("shlex.split");
    expect(action).not.toMatch(/eval .*TIKNER_ARGS/);
  });

  test("falls back to the workflow's token and revokes only the App's", () => {
    expect(action).toContain("WORKFLOW_GITHUB_TOKEN: ${{ github.token }}");
    expect(action).toContain(
      "if: always() && steps.prepare.outputs.app_token == 'true'",
    );
  });
});
