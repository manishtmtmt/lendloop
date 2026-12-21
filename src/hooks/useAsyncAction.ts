import { useCallback, useState } from "react";
import { getErrorMessage } from "@/lib/errors";

const FALLBACK_ERROR = "Something went wrong. Please try again.";

// Runs a save or delete and tracks whether it is running and what went wrong.
// `run` resolves to true when the action succeeded.
export function useAsyncAction<Args extends unknown[]>(
  action: (...args: Args) => Promise<unknown>,
) {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (...args: Args): Promise<boolean> => {
      setIsPending(true);
      setError(null);
      try {
        await action(...args);
        return true;
      } catch (cause) {
        setError(getErrorMessage(cause, FALLBACK_ERROR));
        return false;
      } finally {
        setIsPending(false);
      }
    },
    [action],
  );

  return { run, isPending, error };
}
