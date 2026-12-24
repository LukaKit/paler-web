// Rebuild on publish: the public site is prerendered, so saved content shows only after a new
// build. The staff app calls `publishSite` after a save and this starts deploy.yml with
// target=content (the code that is already live, with the current content). Deploys run one at
// a time and GitHub keeps only the newest one waiting, so a burst of saves ends in at most two
// more builds and the last one always sees everything.

const WORKFLOW_URL =
  "https://api.github.com/repos/LukaKit/paler-web/actions/workflows/deploy.yml/dispatches";

/** Asks GitHub to publish the content; throws when GitHub refuses. */
export async function startPublish(token: string, send: typeof fetch = fetch): Promise<void> {
  const response = await send(WORKFLOW_URL, {
    method: "POST",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token.trim()}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "rebuild-on-publish",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ref: "main", inputs: { target: "content" } }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    throw new Error(`GitHub ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }
}
