import { describe, expect, it, vi } from 'vitest';
import { createLoweringRelay } from '@/utils/audio/lowering-relay';

describe('createLoweringRelay', () => {
  it('lowers while speaking and restores when the tab ends', () => {
    const broadcast = vi.fn();
    const relay = createLoweringRelay(broadcast, () => 0);
    relay.speaking(1);
    relay.speaking(1);
    relay.ended(1);
    expect(broadcast.mock.calls).toEqual([['lower'], ['lower'], ['restore']]);
  });

  it('waits for every speaking tab to end', () => {
    const broadcast = vi.fn();
    const relay = createLoweringRelay(broadcast, () => 0);
    relay.speaking(1);
    relay.speaking(2);
    relay.ended(1);
    expect(broadcast).not.toHaveBeenCalledWith('restore');
    relay.ended(2);
    expect(broadcast).toHaveBeenLastCalledWith('restore');
  });

  it('tells a new page whether any tab is speaking', () => {
    let now = 0;
    const relay = createLoweringRelay(vi.fn(), () => now);
    expect(relay.isSpeaking()).toBe(false);
    relay.speaking(1);
    expect(relay.isSpeaking()).toBe(true);
    now = 5000;
    expect(relay.isSpeaking()).toBe(false);
  });

  it('ignores a tab that stopped renewing, such as a closed one', () => {
    let now = 0;
    const broadcast = vi.fn();
    const relay = createLoweringRelay(broadcast, () => now);
    relay.speaking(1);
    now = 3000;
    relay.speaking(2);
    now = 6000;
    relay.ended(2);
    expect(broadcast).toHaveBeenLastCalledWith('restore');
  });
});
