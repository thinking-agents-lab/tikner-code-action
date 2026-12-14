#!/usr/bin/env bun

import { describe, test, expect } from "bun:test";
import { prepareRunConfig, type TiknerOptions } from "../src/run-tikner";

describe("prepareRunConfig", () => {
  test("should prepare config with basic arguments", () => {
    const options: TiknerOptions = {};
    const prepared = prepareRunConfig("/tmp/test-prompt.txt", options);

    expect(prepared.tiknerArgs.slice(0, 4)).toEqual([
      "-p",
      "--verbose",
      "--output-format",
      "stream-json",
    ]);
  });

  test("should include promptPath", () => {
    const options: TiknerOptions = {};
    const prepared = prepareRunConfig("/tmp/test-prompt.txt", options);

    expect(prepared.promptPath).toBe("/tmp/test-prompt.txt");
  });

  test("should include allowed tools in command arguments", () => {
    const options: TiknerOptions = {
      allowedTools: "Bash,Read",
    };
    const prepared = prepareRunConfig("/tmp/test-prompt.txt", options);

    expect(prepared.tiknerArgs).toContain("--allowedTools");
    expect(prepared.tiknerArgs).toContain("Bash,Read");
  });

  test("should include disallowed tools in command arguments", () => {
    const options: TiknerOptions = {
      disallowedTools: "Bash,Read",
    };
    const prepared = prepareRunConfig("/tmp/test-prompt.txt", options);

    expect(prepared.tiknerArgs).toContain("--disallowedTools");
    expect(prepared.tiknerArgs).toContain("Bash,Read");
  });

  test("should include max turns in command arguments", () => {
    const options: TiknerOptions = {
      maxTurns: "5",
    };
    const prepared = prepareRunConfig("/tmp/test-prompt.txt", options);

    expect(prepared.tiknerArgs).toContain("--max-turns");
    expect(prepared.tiknerArgs).toContain("5");
  });

  test("should include mcp config in command arguments", () => {
    const options: TiknerOptions = {
      mcpConfig: "/path/to/mcp-config.json",
    };
    const prepared = prepareRunConfig("/tmp/test-prompt.txt", options);

    expect(prepared.tiknerArgs).toContain("--mcp-config");
    expect(prepared.tiknerArgs).toContain("/path/to/mcp-config.json");
  });

  test("should use provided prompt path", () => {
    const options: TiknerOptions = {};
    const prepared = prepareRunConfig("/custom/prompt/path.txt", options);

    expect(prepared.promptPath).toBe("/custom/prompt/path.txt");
  });

  test("should not include optional arguments when not set", () => {
    const options: TiknerOptions = {};
    const prepared = prepareRunConfig("/tmp/test-prompt.txt", options);

    expect(prepared.tiknerArgs).not.toContain("--allowedTools");
    expect(prepared.tiknerArgs).not.toContain("--disallowedTools");
    expect(prepared.tiknerArgs).not.toContain("--max-turns");
    expect(prepared.tiknerArgs).not.toContain("--mcp-config");
  });

  test("should preserve order of tikner arguments", () => {
    const options: TiknerOptions = {
      allowedTools: "Bash,Read",
      maxTurns: "3",
    };
    const prepared = prepareRunConfig("/tmp/test-prompt.txt", options);

    expect(prepared.tiknerArgs).toEqual([
      "-p",
      "--verbose",
      "--output-format",
      "stream-json",
      "--allowedTools",
      "Bash,Read",
      "--max-turns",
      "3",
    ]);
  });

  test("should include the permission mode in command arguments", () => {
    const prepared = prepareRunConfig("/tmp/test-prompt.txt", {
      permissionMode: "acceptEdits",
    });

    expect(prepared.tiknerArgs).toContain("--permission-mode");
    expect(prepared.tiknerArgs).toContain("acceptEdits");
  });

  test("should include the SARIF file in command arguments", () => {
    const prepared = prepareRunConfig("/tmp/test-prompt.txt", {
      sarifFile: "tikner.sarif",
    });

    expect(prepared.tiknerArgs).toContain("--sarif");
    expect(prepared.tiknerArgs).toContain("tikner.sarif");
  });
});
