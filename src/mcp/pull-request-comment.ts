// Updating the action's own comment on a pull request's code (a review comment). The official GitHub MCP server has
// no tool for it, so the action's github_comment server provides it.
import { GITHUB_API_URL } from "../github/api/config";

export type FetchLike = (
  url: string,
  init: { method: string; headers: Record<string, string>; body: string },
) => Promise<{ ok: boolean; status: number; text(): Promise<string> }>;

export type CommentTarget = {
  owner: string;
  repo: string;
  // The only comment this run may change: the tracking comment the action created.
  commentId: number;
  token: string;
  apiUrl?: string;
};

export async function updatePullRequestComment(
  target: CommentTarget,
  commentId: number,
  body: string,
  fetchImpl: FetchLike,
): Promise<string> {
  if (commentId !== target.commentId) {
    throw new Error(
      `Only the action's own comment (${target.commentId}) can be updated, not ${commentId}`,
    );
  }
  if (!body.trim()) {
    throw new Error("The comment's body is empty");
  }
  const url = `${target.apiUrl ?? GITHUB_API_URL}/repos/${target.owner}/${target.repo}/pulls/comments/${commentId}`;
  const response = await fetchImpl(url, {
    method: "PATCH",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${target.token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ body }),
  });
  if (!response.ok) {
    throw new Error(
      `GitHub refused the update: ${response.status} ${(await response.text()).slice(0, 200)}`,
    );
  }
  return `Updated pull request comment ${commentId}`;
}
