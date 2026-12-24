/** Codes that say the server answered: asking again would give the same answer. */
const FINAL =
  /permission-denied|unauthenticated|unauthorized|not-found|invalid-argument|failed-precondition/;

/**
 * Runs a read that may get stuck (a device waking up, a change of network): when there is no
 * answer in time, or the connection fails, it is tried once more. Only for reads, because a
 * write could be done twice.
 */
export async function patient<T>(read: () => Promise<T>, timeout = 10_000): Promise<T> {
  try {
    return await inTime(read(), timeout);
  } catch (error) {
    if (FINAL.test(String((error as { code?: unknown } | null)?.code))) throw error;
    console.warn("Reading again after:", error);
    return inTime(read(), timeout);
  }
}

function inTime<T>(answer: Promise<T>, timeout: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`No answer in ${timeout} ms`)), timeout);
  });
  return Promise.race([answer, late]).finally(() => clearTimeout(timer));
}
