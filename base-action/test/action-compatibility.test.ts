import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const action = readFileSync(join(import.meta.dir, "..", "action.yml"), "utf8");

describe("Tikner 0.0.2 base action compatibility", () => {
  test("uses the public LiteLLM proxy by default", () => {
    expect(action).toContain("litellm_api_base:");
    expect(action).toContain("https://api.thinkingagentslab.com");
    expect(action).toContain("LITELLM_API_BASE:");
    expect(action).toContain("LITELLM_API_KEY:");
  });

  test("configures proxy key and public-proxy model inputs", () => {
    expect(action).toContain("Your Tikner key from the public LiteLLM proxy");
    expect(action).toContain(
      "A model available on the Tikner public LiteLLM proxy",
    );
  });

  test("only accepts the public Tikner proxy", () => {
    expect(action).toContain("Only the public Tikner proxy is accepted");
  });
});
