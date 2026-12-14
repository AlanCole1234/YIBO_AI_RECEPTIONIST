/** Test-only watchdog: a healthy HTTP API does not prove a live Stasis subscription. */
export function startIsolatedAriWatchdog(options: {
  registered: () => Promise<boolean>;
  reconnect: () => Promise<void>;
  report: (event: string) => void;
  intervalMs?: number;
}) {
  let stopped = false;
  let busy = false;
  async function check() {
    if (stopped || busy) return;
    busy = true;
    try {
      const registered = await options.registered();
      if (stopped) return;
      if (!registered) {
        options.report('isolated.ari.subscription_missing');
        await options.reconnect();
        if (!stopped) options.report(await options.registered()
          ? 'isolated.ari.subscription_restored' : 'isolated.ari.subscription_unavailable');
      }
    } catch {
      if (!stopped) options.report('isolated.ari.watchdog_check_failed');
    } finally { busy = false; }
  }
  const timer = setInterval(() => { void check(); }, options.intervalMs ?? 10000);
  timer.unref();
  return { check, stop() { stopped = true; clearInterval(timer); } };
}
