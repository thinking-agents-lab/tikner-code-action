import * as core from "@actions/core";
import { exec } from "child_process";
import { promisify } from "util";
import { unlink, writeFile, stat } from "fs/promises";
import { createWriteStream } from "fs";
import { spawn } from "child_process";

const execAsync = promisify(exec);

const PIPE_PATH = "/tmp/tikner_prompt_pipe";
const EXECUTION_FILE = "/tmp/tikner-execution-output.json";
const OUTPUT_FILE = "/tmp/tikner-output.txt"; // the raw stream-json lines, outside the repository
const BASE_ARGS = ["-p", "--verbose", "--output-format", "stream-json"];
const NEEDS_INPUT = 2; // tikner's exit code when it asks questions before writing anything

export type TiknerOptions = {
  allowedTools?: string;
  disallowedTools?: string;
  maxTurns?: string;
  mcpConfig?: string;
  permissionMode?: string;
  sarifFile?: string;
};

type PreparedConfig = {
  tiknerArgs: string[];
  promptPath: string;
};

export function prepareRunConfig(
  promptPath: string,
  options: TiknerOptions,
): PreparedConfig {
  const tiknerArgs = [...BASE_ARGS];

  if (options.allowedTools) {
    tiknerArgs.push("--allowedTools", options.allowedTools);
  }
  if (options.disallowedTools) {
    tiknerArgs.push("--disallowedTools", options.disallowedTools);
  }
  if (options.maxTurns) {
    tiknerArgs.push("--max-turns", options.maxTurns);
  }
  if (options.mcpConfig) {
    tiknerArgs.push("--mcp-config", options.mcpConfig);
  }
  if (options.permissionMode) {
    tiknerArgs.push("--permission-mode", options.permissionMode);
  }
  if (options.sarifFile) {
    tiknerArgs.push("--sarif", options.sarifFile);
  }

  return {
    tiknerArgs,
    promptPath,
  };
}

export async function runTikner(promptPath: string, options: TiknerOptions) {
  const config = prepareRunConfig(promptPath, options);

  // Create a named pipe
  try {
    await unlink(PIPE_PATH);
  } catch (e) {
    // Ignore if file doesn't exist
  }

  // Create the named pipe
  await execAsync(`mkfifo "${PIPE_PATH}"`);

  // Log prompt file size
  let promptSize = "unknown";
  try {
    const stats = await stat(config.promptPath);
    promptSize = stats.size.toString();
  } catch (e) {
    // Ignore error
  }

  console.log(`Prompt file size: ${promptSize} bytes`);

  // Output to console
  console.log(`Running Tikner with prompt from file: ${config.promptPath}`);

  // Start sending prompt to pipe in background
  const catProcess = spawn("cat", [config.promptPath], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  const pipeStream = createWriteStream(PIPE_PATH);
  catProcess.stdout.pipe(pipeStream);

  catProcess.on("error", (error) => {
    console.error("Error reading prompt file:", error);
    pipeStream.destroy();
  });

  const tiknerProcess = spawn("tikner", config.tiknerArgs, {
    stdio: ["pipe", "pipe", "inherit"],
  });

  // Handle Tikner process errors
  tiknerProcess.on("error", (error) => {
    console.error("Error spawning Tikner process:", error);
    pipeStream.destroy();
  });

  // Capture output for parsing execution metrics
  let output = "";
  tiknerProcess.stdout.on("data", (data) => {
    const text = data.toString();

    // Try to parse as JSON and pretty print if it's on a single line
    const lines = text.split("\n");
    lines.forEach((line: string, index: number) => {
      if (line.trim() === "") return;

      try {
        // Check if this line is a JSON object
        const parsed = JSON.parse(line);
        const prettyJson = JSON.stringify(parsed, null, 2);
        process.stdout.write(prettyJson);
        if (index < lines.length - 1 || text.endsWith("\n")) {
          process.stdout.write("\n");
        }
      } catch (e) {
        // Not a JSON object, print as is
        process.stdout.write(line);
        if (index < lines.length - 1 || text.endsWith("\n")) {
          process.stdout.write("\n");
        }
      }
    });

    output += text;
  });

  // Handle stdout errors
  tiknerProcess.stdout.on("error", (error) => {
    console.error("Error reading Tikner stdout:", error);
  });

  // Pipe from named pipe to Tikner
  const pipeProcess = spawn("cat", [PIPE_PATH]);
  pipeProcess.stdout.pipe(tiknerProcess.stdin);

  // Handle pipe process errors
  pipeProcess.on("error", (error) => {
    console.error("Error reading from named pipe:", error);
    tiknerProcess.kill("SIGTERM");
  });

  // Wait for Tikner to finish with timeout
  const timeoutMs =
    parseInt(process.env.INPUT_TIMEOUT_MINUTES || "30") * 60 * 1000;
  const exitCode = await new Promise<number>((resolve) => {
    let resolved = false;

    // Set a timeout for the process
    const timeoutId = setTimeout(() => {
      if (!resolved) {
        console.error(
          `Tikner process timed out after ${timeoutMs / 1000} seconds`,
        );
        tiknerProcess.kill("SIGTERM");
        // Give it 5 seconds to terminate gracefully, then force kill
        setTimeout(() => {
          try {
            tiknerProcess.kill("SIGKILL");
          } catch (e) {
            // Process may already be dead
          }
        }, 5000);
        resolved = true;
        resolve(124); // Standard timeout exit code
      }
    }, timeoutMs);

    tiknerProcess.on("close", (code) => {
      if (!resolved) {
        clearTimeout(timeoutId);
        resolved = true;
        resolve(code || 0);
      }
    });

    tiknerProcess.on("error", (error) => {
      if (!resolved) {
        console.error("Tikner process error:", error);
        clearTimeout(timeoutId);
        resolved = true;
        resolve(1);
      }
    });
  });

  // Clean up processes
  try {
    catProcess.kill("SIGTERM");
  } catch (e) {
    // Process may already be dead
  }
  try {
    pipeProcess.kill("SIGTERM");
  } catch (e) {
    // Process may already be dead
  }

  // Clean up pipe file
  try {
    await unlink(PIPE_PATH);
  } catch (e) {
    // Ignore errors during cleanup
  }

  // Set conclusion based on exit code: 0 done, 2 tikner asks questions (not a failure), anything else failed
  if (exitCode === 0 || exitCode === NEEDS_INPUT) {
    // Try to process the output and save execution metrics
    try {
      await writeFile(OUTPUT_FILE, output);

      // Process the output into JSON and save to execution file
      const { stdout: jsonOutput } = await execAsync(
        `jq -s '.' ${OUTPUT_FILE}`,
      );
      await writeFile(EXECUTION_FILE, jsonOutput);

      console.log(`Log saved to ${EXECUTION_FILE}`);
    } catch (e) {
      core.warning(`Failed to process output for execution metrics: ${e}`);
    }

    core.setOutput(
      "conclusion",
      exitCode === NEEDS_INPUT ? "needs_input" : "success",
    );
    core.setOutput("execution_file", EXECUTION_FILE);
  } else {
    core.setOutput("conclusion", "failure");

    // Still try to save execution file if we have output
    if (output) {
      try {
        await writeFile(OUTPUT_FILE, output);
        const { stdout: jsonOutput } = await execAsync(
          `jq -s '.' ${OUTPUT_FILE}`,
        );
        await writeFile(EXECUTION_FILE, jsonOutput);
        core.setOutput("execution_file", EXECUTION_FILE);
      } catch (e) {
        // Ignore errors when processing output during failure
      }
    }

    process.exit(exitCode);
  }
}
