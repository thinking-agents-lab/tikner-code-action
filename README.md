# Tikner Code Action (Research Preview)

A [Tikner Code](https://github.com/thinking-agents-lab/tikner-code) action for infrastructure in GitHub issues and pull requests. Mention `@tikner` in an issue: it writes the Terraform and the CI pipeline, validates them and opens a pull request. It also reviews infrastructure changes, triages issues and answers questions. You need one key, your Tikner key (`thinking_agents_lab_api_key`).

## Features

- 🏗️ **Infrastructure as a pull request**: writes and changes Terraform and CI pipelines from an issue
- ✅ **Validated**: checks the Terraform and runs a security scan (checkov or trivy)
- 🔍 **Infrastructure review**: puts the findings as comments on the lines of a pull request
- 🏷️ **Issue triage**: labels issues and points out duplicates
- 💬 **Answers**: replies to questions about the repository in a comment
- 📋 **Progress tracking**: one comment, updated while Tikner works
- 🏃 **Runs on your GitHub runner**: only the model calls go to Tikner's proxy

## Infrastructure with tikner 0.0.2

Tikner writes and changes Terraform and CI pipelines, validates them, runs a security scan, and delivers the result as a pull request or a review:

| You do                                                                                                    | Tikner does                                                                                                                            |
| --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| mention `@tikner` on an issue (or assign the issue to `tikner`) with an infrastructure request            | writes the Terraform and the CI pipeline, validates them, opens a pull request from `tikner/issue-<n>`                                 |
| mention `@tikner` on a pull request with a question                                                       | answers in a comment                                                                                                                   |
| add the `tikner:review` label to a pull request, or [automatically](#automatic-review-and-triage)         | reviews the infrastructure: validation and security scan findings as comments on the lines                                             |
| comment `@tikner triage`, add the `tikner:triage` label, or [automatically](#automatic-review-and-triage) | labels the issue (`tikner:ready`, `tikner:needs-info`, `tikner:not-infra`, and the repository's own labels) and points out a duplicate |

The deploy workflow Tikner generates posts the Terraform plan on pull requests, when it has access to the cloud.

Some features of this action wait for parts tikner 0.0.2 does not have yet (running commands, application code, the GitHub App token server): they stay, and work once tikner ships them. See the [FAQ](./FAQ.md#what-does-tikner-002-do-and-what-is-still-coming).

## Quick start

```yaml
name: Tikner
on:
  issue_comment:
    types: [created]
  issues:
    types: [opened, assigned]

jobs:
  tikner:
    if: contains(github.event.comment.body || github.event.issue.body, '@tikner') || github.event.assignee.login == 'tikner'
    runs-on: ubuntu-latest
    permissions:
      contents: write # push the branch
      issues: write # the progress comment
      pull-requests: write # open the pull request
      id-token: write # for the GitHub App token, once its server is online
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1
      - uses: thinking-agents-lab/tikner-code-action@main
        with:
          thinking_agents_lab_api_key: ${{ secrets.THINKING_AGENTS_LAB_API_KEY }}
          github_token: ${{ secrets.GITHUB_TOKEN }}
          assignee_trigger: tikner
```

## Examples

- [`examples/tikner.yml`](./examples/tikner.yml): the PR assistant, on `@tikner` in issues and pull requests.
- [`examples/tikner-auto-review.yml`](./examples/tikner-auto-review.yml) and [`examples/tikner-review-from-author.yml`](./examples/tikner-review-from-author.yml): code review on every pull request, or from given authors (application code review is not in tikner 0.0.2 yet).
- [`examples/tikner-infra-review.yml`](./examples/tikner-infra-review.yml): infrastructure review, on the `tikner:review` label or automatically ([Automatic review and triage](#automatic-review-and-triage)), its findings also in code scanning.
- [`examples/tikner-triage.yml`](./examples/tikner-triage.yml): triage, on demand or automatically.
- [`examples/tikner-pr-path-specific.yml`](./examples/tikner-pr-path-specific.yml): a review only when a pull request changes the files you list (Terraform and CI pipelines by default).
- [`examples/tikner-validate.yml`](./examples/tikner-validate.yml): the review's checks without a model nor a key (`tikner validate`), in code scanning.

The infrastructure review and the triage call `tikner run-event` directly, so that issues from outside contributors are triaged too and no comment is posted when a task is manual ([FAQ](./FAQ.md#why-do-the-triage-and-infrastructure-review-examples-not-use-this-action)).

### Automatic review and triage

Review and triage are manual by default. To make them automatic, put this at the very top of the repository's TIKNER.md (`review: on_pr` or `triage: on_open` alone, or lower in the file, is ignored):

```markdown
---
automations:
  review: on_pr # review every pull request
  triage: on_open # triage every new issue
---
```

`examples/tikner.yml` and `examples/tikner-triage.yml` both listen to `issues: opened`: with `triage: on_open`, an issue opened with `@tikner` in its body starts both. To avoid it, drop `opened` from `tikner.yml` and mention or assign Tikner after triage.

## Inputs

| Input                         | Default                             | Description                                                                                                                                                         |
| ----------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `thinking_agents_lab_api_key` |                                     | **Required.** A key from the public Tikner LiteLLM proxy (the key `tikner login` checks). Provider keys such as OpenAI or Gemini keys are not supported             |
| `litellm_api_base`            | `https://api.thinkingagentslab.com` | Optional LiteLLM proxy address. Tikner currently supports the public Tikner proxy; custom proxy addresses are not supported                                         |
| `tikner_model`                |                                     | Every agent on a model offered by the public Tikner proxy (`TIKNER_MODEL`). Empty: Tikner's own choice. The model must exist in the public proxy                    |
| `github_token`                |                                     | The token Tikner comments, pushes and opens pull requests with. **Required for now**: without it the action asks a GitHub App token server, which is not online yet |
| `trigger_phrase`              | `@tikner`                           | The phrase to look for in comments and issues                                                                                                                       |
| `assignee_trigger`            |                                     | The assignee that calls Tikner (e.g. `tikner`)                                                                                                                      |
| `direct_prompt`               |                                     | The workflow's own instruction (bypasses trigger detection), passed to tikner as `TIKNER_DIRECT_PROMPT`                                                             |
| `prompt`                      |                                     | The same as `direct_prompt`, as the original's later versions name it                                                                                               |
| `custom_instructions`         |                                     | Additional instructions for Tikner                                                                                                                                  |
| `allowed_tools`               |                                     | Additional tools for Tikner to use                                                                                                                                  |
| `disallowed_tools`            |                                     | Tools Tikner must not use                                                                                                                                           |
| `tikner_version`              | `beta`                              | The version or npm tag of `@thinking-agents-lab-ai/tikner-code` to install                                                                                          |
| `timeout_minutes`             | `30`                                | Timeout for Tikner's run                                                                                                                                            |

`direct_prompt` reaches tikner out of band, as the `TIKNER_DIRECT_PROMPT` environment variable: tikner then never reads a `<direct_prompt>` tag from the prompt, so an issue's or comment's text cannot pass itself off as the workflow's instruction.

## Outputs

| Output           | Description                                                                       |
| ---------------- | --------------------------------------------------------------------------------- |
| `conclusion`     | `success`, `needs_input` (Tikner asked its questions in its comment) or `failure` |
| `execution_file` | Path to the Tikner Code execution output file                                     |

## How Tikner runs

The action installs `@thinking-agents-lab-ai/tikner-code` (`tikner_version`) and runs `tikner -p --output-format stream-json` on the prompt it prepared. tikner recognizes the action's prompt and does the GitHub work itself with the action's token: the progress comment, the branch and the pull request, or the review. [tikner-code-base-action](https://github.com/thinking-agents-lab/tikner-code-base-action) is a mirror; this action does not depend on it.

## Workflow files

GitHub does not let the workflow's `GITHUB_TOKEN` write files under `.github/workflows/`. When the change includes a deploy workflow, Tikner commits it to `docs/tikner/` and says so in the pull request; move it yourself. With a GitHub App token that has the `workflows: write` permission as `github_token`, it is committed in place.

## 📚 FAQ

Having issues or questions? Check out our [Frequently Asked Questions](./FAQ.md) for solutions to common problems and detailed explanations of Tikner's capabilities and limitations.

## License

This project is licensed under the MIT License—see the LICENSE file for details.
