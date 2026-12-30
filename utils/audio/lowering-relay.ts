import { LOWERING_LEASE_MS } from './media-lowering';

/**
 * Runs in the background. Lowers media in every tab while any tab is speaking,
 * and restores it once none is. Tabs that stopped renewing are treated as silent.
 */
export function createLoweringRelay(broadcast: (action: 'lower' | 'restore') => void, now = Date.now) {
  const lastHeartbeat = new Map<number, number>();

  function isSpeaking() {
    for (const [id, time] of lastHeartbeat) {
      if (now() - time >= LOWERING_LEASE_MS) lastHeartbeat.delete(id);
    }
    return lastHeartbeat.size > 0;
  }

  return {
    isSpeaking,
    speaking(tabId: number) {
      lastHeartbeat.set(tabId, now());
      broadcast('lower');
    },
    ended(tabId: number) {
      lastHeartbeat.delete(tabId);
      if (!isSpeaking()) broadcast('restore');
    },
  };
}
