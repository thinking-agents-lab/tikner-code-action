# Frequently Asked Questions (FAQ)

This FAQ addresses common questions and gotchas when using the Tikner Code GitHub Action.

## What does tikner 0.0.2 do, and what is still coming?

tikner 0.0.2 covers infrastructure: it writes and changes Terraform and CI pipelines, validates them (terraform, checkov or trivy, gitleaks), opens pull requests, reviews them, triages issues and answers questions.

Some of this action's features need parts tikner 0.0.2 does not have yet. They stay in the action and work once tikner ships them:

| Feature                                                      | In tikner 0.0.2                                                  |
| ------------------------------------------------------------ | ---------------------------------------------------------------- |
| `allowed_tools: "Bash(…)"` (running commands, tests)         | Not yet: `Bash(…)` is ignored                                    |
| Code review or changes in application code                   | Not yet: Tikner 0.0.2 works on infrastructure files only         |
| The GitHub App token (OIDC exchange, without `github_token`) | Not yet: its server is not online, so `github_token` is required |

These work in tikner 0.0.2:

- MCP tools that act: MCP tools supplied through `allowed_tools` (including GitHub MCP tools) are available to Tikner and can perform their actions.
- Command files: `.tikner/commands/*.md`, and invoking a command with `prompt: "/name …"`.
- `--permission-prompt-tool`: an MCP tool that allows or refuses each action can be supplied for permission prompts.
- Images in issues: Tikner reads diagrams and screenshots attached to the issue itself. The action keeps its existing image-download step for compatibility, but Tikner 0.0.2 does not need it to read issue images.

## Which proxy, key, and model does the action use?

Tikner 0.0.2 is supported only with the public Tikner proxy. `litellm_api_base` is optional and defaults to `https://api.thinkingagentslab.com`; custom proxy or provider addresses are not supported by the released binary.

`thinking_agents_lab_api_key` is a key issued by that public proxy, the one `tikner login` accepts. It is not an OpenAI, Gemini, Azure, AWS, or Bedrock key, and provider keys are refused.

`tikner_model` selects only a model that the public proxy serves. An arbitrary model name or a model from another provider will not work. Leave `tikner_model` empty to let Tikner choose a proxy model.

## Why did my automatic infrastructure review not run?

Reviews are manual by default: tikner skips `pull_request: opened` unless the repository's TIKNER.md turns them on. Put this at the very top of TIKNER.md; `review: on_pr` alone, or lower in the file, is ignored:

```markdown
---
automations:
  review: on_pr
---
```

Without it, add the `tikner:review` label to the pull request. [`examples/tikner-infra-review.yml`](./examples/tikner-infra-review.yml) calls `tikner run-event`, which stops before any model call or comment when the review is manual.

## Why does the review not show the Terraform plan?

The review holds the validation and security scan findings. The plan is posted on pull requests by the deploy workflow Tikner generates in your repository, when that workflow has access to the cloud.

## Why do the triage and infrastructure review examples not use this action?

The action stops when the actor has no write access to the repository, so issues opened by outside contributors would never be triaged; and with a `direct_prompt` it posts a "working" comment on every pull request, even when tikner then skips a manual review. [`examples/tikner-triage.yml`](./examples/tikner-triage.yml) and [`examples/tikner-infra-review.yml`](./examples/tikner-infra-review.yml) call `tikner run-event` directly: it reads the event itself, does not check the author's rights for an automatic task, and stops before any model call when the task is manual.

## Why is the deploy workflow in `docs/tikner/` and not in `.github/workflows/`?

GitHub does not let the workflow's `GITHUB_TOKEN` write `.github/workflows/`, so Tikner commits the file to `docs/tikner/` and says so in the pull request. Move it yourself, or pass a GitHub App token that has `workflows: write` as `github_token`.

## Why don't the pull requests Tikner opens run my CI?

Events caused by `GITHUB_TOKEN` do not start other workflows. Use a GitHub App token as `github_token` if Tikner's pull requests must trigger CI.

## Which permissions does the job need?

`contents: write`, `issues: write` and `pull-requests: write`, to push the branch, comment and open the pull request. Pass `github_token`: it is required for now, as the GitHub App token server is not online yet. `id-token: write` is only for that exchange, once it is online.

## Can a comment inject instructions through `direct_prompt`?

No. The action passes the workflow's `direct_prompt` (or `prompt`) to tikner as the `TIKNER_DIRECT_PROMPT` environment variable. When that variable is set, tikner never reads a `<direct_prompt>` block from the prompt, so an issue or comment that imitates one is ignored. On comment events (`issue_comment`, `pull_request_review_comment`, `pull_request_review`) the comment is the request and no direct prompt is used at all.
