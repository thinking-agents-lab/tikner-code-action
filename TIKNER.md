---
automations:
  review: on_pr # review every pull request, when it is opened and when it is pushed to
---

# TIKNER.md

This file provides guidance to Tikner Code when working with code in this repository.

## Development Tools

- Runtime: Bun 1.2.11

## Common Development Tasks

### Available npm/bun scripts from package.json:

```bash
# Test
bun test

# Formatting
bun run format          # Format code with prettier
bun run format:check    # Check code formatting
```

## Architecture Overview

This is a GitHub Action that enables Tikner to interact with GitHub PRs and issues. The action:

1. **Trigger Detection**: Uses `check-trigger.ts` to determine if Tikner should respond based on comment/issue content
2. **Context Gathering**: Fetches GitHub data (PRs, issues, comments) via `github-data-fetcher.ts` and formats it using `github-data-formatter.ts`
3. **AI Integration**: Tikner reaches its models through Tikner's proxy, with the Tikner key (`thinking_agents_lab_api_key`); the tikner binary knows the proxy's address
4. **Prompt Creation**: Generates context-rich prompts using `create-prompt.ts`
5. **MCP Server Integration**: Installs and configures GitHub MCP server for extended functionality

### Key Components

- **Trigger System**: Responds to `/tikner` comments or issue assignments
- **Authentication**: OIDC-based token exchange for secure GitHub interactions
- **GitHub Operations**: Creates branches, posts comments, and manages PRs/issues

### Project Structure

```
src/
├── check-trigger.ts        # Determines if Tikner should respond
├── create-prompt.ts        # Generates contextual prompts
├── github-data-fetcher.ts  # Retrieves GitHub data
├── github-data-formatter.ts # Formats GitHub data for prompts
├── install-mcp-server.ts  # Sets up GitHub MCP server
├── update-comment-with-link.ts # Updates comments with job links
└── types/
    └── github.ts          # TypeScript types for GitHub data
```

## Important Notes

- Actions are triggered by `@tikner` comments or issue assignment unless a different trigger_phrase is specified
- The action creates branches for issues and pushes to PR branches directly
- All actions create OIDC tokens for secure authentication
- Progress is tracked through dynamic comment updates with checkboxes

## Base action and tikner 0.0.2

- `action.yml` installs `@thinking-agents-lab-ai/tikner-code@<tikner_version>` and runs `tikner -p --output-format stream-json` on the prompt `prepare.ts` wrote (`/tmp/tikner-prompts/tikner-prompt.txt`), with `--allowedTools`, `--disallowedTools` and `--mcp-config` from `prepare.ts`. The output goes to `/tmp/tikner-execution-output.json`; exit 0 is `success`, 2 `needs_input`, anything else `failure`. tikner-code-base-action is a mirror: this action does not depend on it.
- tikner 0.0.2 recognizes this action's prompt (`<formatted_context>`) and does the GitHub work itself with the action's token (action mode): the progress comment, the branch and pull request, or a review. The run's subject comes from the workflow's event; the workflow's instruction comes from `TIKNER_DIRECT_PROMPT`.
- The model is reached through Tikner's proxy (`https://api.thinkingagentslab.com`, known to the binary) with `THINKING_AGENTS_LAB_API_KEY`; `TIKNER_MODEL` picks one of the proxy's models.
