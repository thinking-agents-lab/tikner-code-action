import { describe, expect, test } from "bun:test";
import {
  GITHUB_MCP_SERVER_IMAGE,
  prepareMcpConfig,
} from "../src/mcp/install-mcp-server";
import {
  updatePullRequestComment,
  type FetchLike,
} from "../src/mcp/pull-request-comment";

describe("MCP configuration", () => {
  test("starts GitHub's official MCP server, pinned by digest", async () => {
    const config = JSON.parse(
      await prepareMcpConfig("token", "acme", "infra", "tikner/issue-1", 42),
    );
    const args: string[] = config.mcpServers.github.args;

    expect(GITHUB_MCP_SERVER_IMAGE).toMatch(
      /^ghcr\.io\/github\/github-mcp-server@sha256:[0-9a-f]{64}$/,
    );
    expect(args).toContain(GITHUB_MCP_SERVER_IMAGE);
    expect(JSON.stringify(config)).not.toContain("pcpcloudai");
  });

  test("gives the comment server only the tracking comment", async () => {
    const config = JSON.parse(
      await prepareMcpConfig("token", "acme", "infra", "tikner/issue-1", 42),
    );
    const comment = config.mcpServers.github_comment;

    expect(comment.args.join(" ")).toContain(
      "src/mcp/github-comment-server.ts",
    );
    expect(comment.env).toEqual({
      GITHUB_TOKEN: "token",
      REPO_OWNER: "acme",
      REPO_NAME: "infra",
      TIKNER_COMMENT_ID: "42",
    });
  });
});

describe("update_pull_request_comment", () => {
  const target = {
    owner: "acme",
    repo: "infra",
    commentId: 42,
    token: "t0ken",
    apiUrl: "https://api.github.test",
  };

  function recorder(status = 200) {
    const calls: { url: string; init: Parameters<FetchLike>[1] }[] = [];
    const fetchImpl: FetchLike = async (url, init) => {
      calls.push({ url, init });
      return { ok: status < 300, status, text: async () => "denied" };
    };
    return { calls, fetchImpl };
  }

  test("patches the tracking comment", async () => {
    const { calls, fetchImpl } = recorder();

    const text = await updatePullRequestComment(
      target,
      42,
      "- [x] done",
      fetchImpl,
    );

    expect(text).toBe("Updated pull request comment 42");
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe(
      "https://api.github.test/repos/acme/infra/pulls/comments/42",
    );
    expect(calls[0]!.init.method).toBe("PATCH");
    expect(calls[0]!.init.headers.Authorization).toBe("Bearer t0ken");
    expect(JSON.parse(calls[0]!.init.body)).toEqual({ body: "- [x] done" });
  });

  test("refuses any other comment, without calling GitHub", async () => {
    const { calls, fetchImpl } = recorder();

    await expect(
      updatePullRequestComment(target, 7, "hijack", fetchImpl),
    ).rejects.toThrow("Only the action's own comment (42)");
    expect(calls).toHaveLength(0);
  });

  test("refuses an empty body", async () => {
    const { calls, fetchImpl } = recorder();

    await expect(
      updatePullRequestComment(target, 42, "  ", fetchImpl),
    ).rejects.toThrow("empty");
    expect(calls).toHaveLength(0);
  });

  test("reports GitHub's refusal", async () => {
    const { fetchImpl } = recorder(403);

    await expect(
      updatePullRequestComment(target, 42, "body", fetchImpl),
    ).rejects.toThrow("GitHub refused the update: 403 denied");
  });
});
