import { useEffect, useState } from "react";

import { patient } from "./patient";
import type { Cursor, Results } from "./workshop-store";

/** Results for a search text (`find` must be stable; a new one loads again): waits until typing stops and ignores answers that come late. */
export function useSearch<Row>(
  text: string,
  find: (text: string, after?: Cursor) => Promise<Results<Row>>,
) {
  const [found, setFound] = useState<{
    text: string;
    find: typeof find;
    results: Results<Row>;
  } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(
      () => {
        patient(() => find(text)).then(
          (results) => {
            if (cancelled) return;
            setFound({ text, find, results });
            setFailed(null);
          },
          (error: unknown) => {
            console.error(error);
            if (!cancelled) setFailed(text);
          },
        );
      },
      text ? 300 : 0,
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [text, find]);

  async function more() {
    const next = found?.results.next;
    if (!next || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await patient(() => find(found.text, next));
      setFound((current) =>
        current?.text === found.text && current.find === found.find
          ? {
              ...current,
              results: { rows: [...current.results.rows, ...page.rows], next: page.next },
            }
          : current,
      );
    } catch (error) {
      console.error(error);
      setFailed(found.text);
    }
    setLoadingMore(false);
  }

  return {
    rows: found?.results.rows ?? [],
    hasMore: Boolean(found?.results.next),
    state:
      failed === text
        ? ("error" as const)
        : found?.text !== text || found.find !== find || loadingMore
          ? ("loading" as const)
          : ("ready" as const),
    more,
  };
}
