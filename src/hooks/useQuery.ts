import { useEffect, useRef, useState } from "react";

type Query<T> = { key: string; version: number; data?: T; error?: string };

// The key identifies the query. Updating the loader alone must not refetch on every render.
export function useQuery<T>(key: string, loader: (signal: AbortSignal) => Promise<T>) {
  const load = useRef(loader);
  load.current = loader;
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<Query<T>>();
  useEffect(() => {
    const controller = new AbortController();
    const run = load.current;
    Promise.resolve().then(() => run(controller.signal)).then(
      data => { if (!controller.signal.aborted) setResult({ key, version, data }); },
      (error: Error) => { if (!controller.signal.aborted) setResult({ key, version, error: error.message }); },
    );
    return () => controller.abort();
  }, [key, version]);
  const current = result?.key === key ? result : undefined;
  return { data: current?.data, error: current?.version === version ? current.error : undefined,
    loading: current?.version !== version, reload: () => setVersion(value => value + 1) };
}
