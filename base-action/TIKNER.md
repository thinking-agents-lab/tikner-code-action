# TIKNER.md

## Common Commands

### Development Commands

- Build/Type check: `bun run typecheck`
- Format code: `bun run format`
- Check formatting: `bun run format:check`
- Run tests: `bun test`
- Install dependencies: `bun install`

### Action Testing

- Test action locally: `./test-local.sh`
- Test specific file: `bun test test/prepare-prompt.test.ts`

## Architecture Overview

This is a GitHub Action that allows running Tikner Code within GitHub workflows. The action consists of:

### Core Components

1. **Action Definition** (`action.yml`): Defines inputs, outputs, and the composite action steps
2. **Prompt Preparation** (`src/index.ts`): Runs Tikner Code with specified arguments

### Key Design Patterns

- Uses Bun runtime for development and execution
- Named pipes for IPC between prompt input and Tikner process
- JSON streaming output format for execution logs
- Composite action pattern to orchestrate multiple steps
- One provider: Tikner's proxy (`https://api.thinkingagentslab.com`, known to the tikner binary)

## Provider Authentication

The Tikner key, `thinking_agents_lab_api_key` (required). tikner sends its model calls to Tikner's proxy, whose
address is built into the binary; a provider's own key (OpenAI, Gemini...) is refused. Bedrock and Vertex AI are not
supported.

## Testing Strategy

### Local Testing

- Use `act` tool to run GitHub Actions workflows locally
- `test-local.sh` script automates local testing setup
- Requires `THINKING_AGENTS_LAB_API_KEY` environment variable

### Test Structure

- Unit tests for configuration logic
- Integration tests for prompt preparation
- Full workflow tests in `.github/workflows/test-action.yml`

## Important Technical Details

- Uses `mkfifo` to create named pipes for prompt input
- Outputs execution logs as JSON to `/tmp/tikner-execution-output.json`
- Timeout enforcement via `timeout` command wrapper
- Strict TypeScript configuration with Bun-specific settings
