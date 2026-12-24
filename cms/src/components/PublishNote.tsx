/**
 * The website is built from the saved content. Until saving starts a rebuild by itself
 * (KICKOFF step 9), a change shows only after the next deploy.
 */
export function PublishNote() {
  return (
    <p className="mb-5 rounded-lg border-l-4 border-accent bg-card p-4">
      Shranjene spremembe bodo na spletni strani vidne po naslednji objavi strani.
    </p>
  );
}
