// Bound auth and database requests so an unavailable upstream cannot stall SSR.
export const fetchWithTimeout: typeof fetch = (input, init) => {
  const timeout = AbortSignal.timeout(5_000);
  const signal = init?.signal ?? (input instanceof Request ? input.signal : null);
  return fetch(input, {
    ...init,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
};
