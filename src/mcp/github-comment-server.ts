#!/usr/bin/env node
// GitHub comment MCP server: updates the action's tracking comment when it is a pull request review comment
// (the official GitHub MCP server can update issue comments, not these).
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import fetch from "node-fetch";
import { updatePullRequestComment } from "./pull-request-comment";

const REPO_OWNER = process.env.REPO_OWNER;
const REPO_NAME = process.env.REPO_NAME;
const COMMENT_ID = Number(process.env.TIKNER_COMMENT_ID);
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

if (
  !REPO_OWNER ||
  !REPO_NAME ||
  !Number.isInteger(COMMENT_ID) ||
  !GITHUB_TOKEN
) {
  console.error(
    "Error: REPO_OWNER, REPO_NAME, TIKNER_COMMENT_ID and GITHUB_TOKEN environment variables are required",
  );
  process.exit(1);
}

const server = new McpServer({
  name: "GitHub Comment Server",
  version: "0.0.1",
});

server.tool(
  "update_pull_request_comment",
  "Update the action's own comment on the pull request's code (its tracking comment) with a new body",
  {
    commentId: z
      .number()
      .describe("The id of the comment to update: the tracking comment"),
    body: z.string().describe("The comment's new body (Markdown)"),
  },
  async ({ commentId, body }) => {
    try {
      const text = await updatePullRequestComment(
        {
          owner: REPO_OWNER,
          repo: REPO_NAME,
          commentId: COMMENT_ID,
          token: GITHUB_TOKEN,
        },
        commentId,
        body,
        fetch,
      );
      return { content: [{ type: "text", text }] };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Error: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  },
);

async function runServer() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.on("exit", () => {
    server.close();
  });
}

runServer().catch(console.error);
