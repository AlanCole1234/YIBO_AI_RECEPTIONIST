import { describe, it, expect, vi } from 'vitest';
import { startIsolatedAriWatchdog } from '../../scripts/isolated-ari-watchdog.mjs';
describe('isolated ARI watchdog', () => {
 it('does not disturb a registered application', async () => {
  const reconnect=vi.fn();const w=startIsolatedAriWatchdog({registered:async()=>true,reconnect,report:vi.fn()});
  await w.check();w.stop();expect(reconnect).not.toHaveBeenCalled();
 });
 it('reconnects a missing subscription and verifies restoration', async()=>{
  const registered=vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);const reconnect=vi.fn();const report=vi.fn();
  const w=startIsolatedAriWatchdog({registered,reconnect,report});await w.check();w.stop();
  expect(reconnect).toHaveBeenCalledOnce();expect(report).toHaveBeenLastCalledWith('isolated.ari.subscription_restored');
 });
 it('does not reconnect on an inconclusive network failure',async()=>{
  const reconnect=vi.fn();const w=startIsolatedAriWatchdog({registered:async()=>{throw Error('offline');},reconnect,report:vi.fn()});
  await w.check();w.stop();expect(reconnect).not.toHaveBeenCalled();
 });
 it('does not overlap checks or reconnect after shutdown',async()=>{
  let resolve!:(v:boolean)=>void;const registered=vi.fn(()=>new Promise<boolean>(r=>resolve=r));const reconnect=vi.fn();
  const w=startIsolatedAriWatchdog({registered,reconnect,report:vi.fn()});const first=w.check();await w.check();w.stop();resolve(false);await first;
  expect(registered).toHaveBeenCalledOnce();expect(reconnect).not.toHaveBeenCalled();
 });
});
