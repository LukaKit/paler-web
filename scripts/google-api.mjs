// Calls to Google APIs for the scripts the owner runs in Cloud Shell. No packages: only Node
// and gcloud, so a clone of the repository is enough. The login is the owner's own, from
// gcloud, and is never printed. With an emulator host set, the emulator is used instead.
import { execFileSync } from "node:child_process";

/** First argument: the project ID, written out so nothing runs on the wrong project. */
export function projectArgument(usage) {
  const project = process.argv[2];
  if (!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project ?? "")) {
    console.error(`Uporaba: ${usage}`);
    process.exit(1);
  }
  return project;
}

export function googleApi(project, host, emulatorHost) {
  if (!emulatorHost && project.startsWith("demo-")) {
    throw new Error("A demo project needs an emulator host");
  }
  const base = emulatorHost
    ? `http://${[emulatorHost, host].filter(Boolean).join("/")}`
    : `https://${host}`;
  const token = emulatorHost
    ? "owner"
    : execFileSync("gcloud", ["auth", "print-access-token"], { encoding: "utf8" }).trim();
  return async (path, body) => {
    const response = await fetch(`${base}/${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "x-goog-user-project": project,
      },
      body: JSON.stringify(body),
    });
    return { status: response.status, data: await response.json() };
  };
}
