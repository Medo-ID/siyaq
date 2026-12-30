import { describe, expect, it } from 'vitest';
import { pickVoice, type VoiceLike } from '@/utils/speech/voices';

const voice = (lang: string, localService = true, name = ''): VoiceLike => ({ lang, localService, name });

describe('pickVoice', () => {
  it('prefers on-device US English', () => {
    const us = voice('en-US');
    expect(pickVoice([voice('ar-SA'), voice('en-GB'), voice('en-US', false), us], false)).toEqual({ kind: 'voice', voice: us });
  });

  it('accepts other on-device English and underscore tags', () => {
    const gb = voice('en_GB');
    expect(pickVoice([voice('en-US', false), gb], false)).toEqual({ kind: 'voice', voice: gb });
    const us = voice('en_us');
    expect(pickVoice([voice('en-GB'), us], false)).toEqual({ kind: 'voice', voice: us });
  });

  it('uses online voices only when allowed', () => {
    const online = voice('en-US', false);
    expect(pickVoice([online], false)).toEqual({ kind: 'online-only' });
    expect(pickVoice([online], true)).toEqual({ kind: 'voice', voice: online });
  });

  it('uses the chosen voice, unless it is gone, online, or not English', () => {
    const us = voice('en-US');
    const chosen = voice('en-GB', true, 'Daniel');
    expect(pickVoice([us, chosen], false, 'Daniel')).toEqual({ kind: 'voice', voice: chosen });
    expect(pickVoice([us], false, 'Daniel')).toEqual({ kind: 'voice', voice: us });
    expect(pickVoice([us, voice('en-GB', false, 'Daniel')], false, 'Daniel')).toEqual({ kind: 'voice', voice: us });
    expect(pickVoice([us, voice('fr-FR', true, 'Daniel')], false, 'Daniel')).toEqual({ kind: 'voice', voice: us });
  });

  it('reports when there is no English voice', () => {
    expect(pickVoice([voice('ar-SA'), voice('fr-FR', false)], true)).toEqual({ kind: 'no-voice' });
    expect(pickVoice([], true)).toEqual({ kind: 'no-voice' });
  });

  it('does not mistake other languages for English', () => {
    expect(pickVoice([voice('eng-x'), voice('enx')], false)).toEqual({ kind: 'no-voice' });
  });
});
