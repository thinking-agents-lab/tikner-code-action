import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runScript } from "../scripts/check-tikner-cli";

describe("check-tikner-cli", () => {
  test("takes the action's real tikner step from action.yml", () => {
    const script = runScript(
      readFileSync(join(import.meta.dir, "..", "action.yml"), "utf8"),
    );

    expect(script.startsWith("# tikner on the prompt")).toBe(true);
    expect(script).toContain("args=(-p --verbose --output-format stream-json");
    expect(script).toContain('2) echo "conclusion=needs_input"');
    expect(script).not.toContain("env:");
    expect(script).not.toContain("TIMEOUT_MINUTES: ${{");
  });

  test("fails loudly when the step is gone", () => {
    expect(() => runScript("runs:\n  steps: []\n")).toThrow("id: tikner-code");
  });
});
