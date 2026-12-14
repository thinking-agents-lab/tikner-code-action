# Tikner Code Base Action

This GitHub Action runs [Tikner Code](https://github.com/thinking-agents-lab/tikner-code) (the `tikner` CLI) on a prompt in your workflows: `tikner -p --output-format stream-json`. Use it to build your own workflow on top of Tikner.

For `@tikner` in issues and pull requests out of the box (progress comment, branch, pull request, review), use [tikner-code-action](https://github.com/thinking-agents-lab/tikner-code-action) instead.

## Usage

```yaml
- uses: thinking-agents-lab/tikner-code-base-action@main
  with:
    prompt: "A private storage account on Azure for invoices, in West Europe, for dev"
    permission_mode: acceptEdits # write the files
    thinking_agents_lab_api_key: ${{ secrets.THINKING_AGENTS_LAB_API_KEY }}
```

`thinking_agents_lab_api_key` is a key from the public Tikner LiteLLM proxy, the one `tikner login` accepts. `litellm_api_base` is optional and defaults to `https://api.thinkingagentslab.com`. Tikner 0.0.2 is supported only with this public proxy: custom proxy addresses and provider keys (OpenAI, Gemini, Bedrock, Vertex AI, and others) are refused.

## Inputs

| Input                         | Default                             | Description                                                                                                |
| ----------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `thinking_agents_lab_api_key` |                                     | **Required.** Public-proxy Tikner key (`tikner login` key); provider keys are not supported                |
| `prompt`                      |                                     | The request (or `prompt_file`)                                                                             |
| `prompt_file`                 |                                     | A file holding the request (or `prompt`)                                                                   |
| `permission_mode`             | `acceptEdits`                       | `acceptEdits`, `auto` or `bypassPermissions` write the files; `default`, `dontAsk` or `plan` write nothing |
| `sarif_file`                  |                                     | Write the validation's findings to this file as SARIF, for GitHub code scanning                            |
| `allowed_tools`               |                                     | Tools Tikner may use, e.g. `mcp__github__update_issue`                                                     |
| `disallowed_tools`            |                                     | Tools Tikner must not use                                                                                  |
| `max_turns`                   |                                     | Maximum number of turns                                                                                    |
| `mcp_config`                  |                                     | MCP servers, as JSON or a JSON file's path                                                                 |
| `tikner_model`                |                                     | A model offered by the public Tikner proxy. Empty: Tikner chooses a proxy model                            |
| `tikner_version`              | `beta`                              | The version or npm tag of `@thinking-agents-lab-ai/tikner-code` to install                                 |
| `timeout_minutes`             | `30`                                | Timeout for Tikner's run                                                                                   |
| `use_node_cache`              | `false`                             | Cache Node.js dependencies (only for Node.js projects with lock files)                                     |
| `litellm_api_base`            | `https://api.thinkingagentslab.com` | Optional, but only the public Tikner proxy is accepted. Custom proxy addresses are rejected.               |

## Outputs

| Output           | Description                                                                               |
| ---------------- | ----------------------------------------------------------------------------------------- |
| `conclusion`     | `success`, `needs_input` (Tikner asks questions before writing: exit code 2) or `failure` |
| `execution_file` | The run's messages as a JSON array                                                        |

## Examples

- [`examples/infra-issue-to-pr.yml`](./examples/infra-issue-to-pr.yml): an issue labeled `tikner:infra` becomes a pull request with the Terraform and the CI pipeline Tikner wrote, its findings in code scanning.
- [`examples/issue-triage.yml`](./examples/issue-triage.yml): labels new issues with the GitHub MCP server. Its first step runs `gh label list`, which needs Bash in tikner (coming): until then Tikner labels without the list.

## What tikner 0.0.2 does not do yet

- `Bash(…)` in `allowed_tools`: commands and tests are not run.
- Application code: Tikner writes and reviews infrastructure files only.
- The GitHub App token server: pass `github_token` explicitly; OIDC exchange without it is not available yet.

## What tikner 0.0.2 now supports

- MCP tools that act, command files, `--permission-prompt-tool`, and issue images.
- Tikner reads diagrams and screenshots attached to issues itself. Any action-side image download is kept for compatibility but is not required.

## License

This project is licensed under the MIT License—see the LICENSE file for details.
