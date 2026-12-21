import * as core from "@actions/core";

// GitHub's official MCP server (github/github-mcp-server v2.4.1), pinned by digest: public, no login needed to pull.
export const GITHUB_MCP_SERVER_IMAGE =
  "ghcr.io/github/github-mcp-server@sha256:7eae7f2c66ead4304e5695676cdcb17469fbf3eaa557c1fcb664adb934af7bf6";

export function githubServer(githubToken: string) {
  return {
    command: "docker",
    args: [
      "run",
      "-i",
      "--rm",
      "-e",
      "GITHUB_PERSONAL_ACCESS_TOKEN",
      GITHUB_MCP_SERVER_IMAGE,
    ],
    env: {
      GITHUB_PERSONAL_ACCESS_TOKEN: githubToken,
    },
  };
}

export async function prepareMcpConfig(
  githubToken: string,
  owner: string,
  repo: string,
  branch: string,
  commentId: number,
): Promise<string> {
  try {
    const mcpConfig = {
      mcpServers: {
        github: githubServer(githubToken),
        github_file_ops: {
          command: "bun",
          args: [
            "run",
            `${process.env.GITHUB_ACTION_PATH}/src/mcp/github-file-ops-server.ts`,
          ],
          env: {
            GITHUB_TOKEN: githubToken,
            REPO_OWNER: owner,
            REPO_NAME: repo,
            BRANCH_NAME: branch,
          },
        },
        // update_pull_request_comment, which the official server lacks; only the tracking comment
        github_comment: {
          command: "bun",
          args: [
            "run",
            `${process.env.GITHUB_ACTION_PATH}/src/mcp/github-comment-server.ts`,
          ],
          env: {
            GITHUB_TOKEN: githubToken,
            REPO_OWNER: owner,
            REPO_NAME: repo,
            TIKNER_COMMENT_ID: String(commentId),
          },
        },
      },
    };

    return JSON.stringify(mcpConfig, null, 2);
  } catch (error) {
    core.setFailed(`Install MCP server failed with error: ${error}`);
    process.exit(1);
  }
}
