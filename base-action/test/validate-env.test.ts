#!/usr/bin/env bun

import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { validateEnvironmentVariables } from "../src/validate-env";

describe("validateEnvironmentVariables", () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    originalEnv = { ...process.env };
    delete process.env.THINKING_AGENTS_LAB_API_KEY;
    delete process.env.LITELLM_API_BASE;
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  test("passes with the Tikner key", () => {
    process.env.THINKING_AGENTS_LAB_API_KEY = "test-api-key";
    expect(() => validateEnvironmentVariables()).not.toThrow();
  });

  test("fails without the Tikner key", () => {
    expect(() => validateEnvironmentVariables()).toThrow(
      "THINKING_AGENTS_LAB_API_KEY is required: your Tikner key.",
    );
  });

  test("fails for a custom LiteLLM proxy", () => {
    process.env.THINKING_AGENTS_LAB_API_KEY = "test-api-key";
    process.env.LITELLM_API_BASE = "https://proxy.example.com";
    expect(() => validateEnvironmentVariables()).toThrow(
      "Only the public Tikner proxy is accepted",
    );
  });
});
