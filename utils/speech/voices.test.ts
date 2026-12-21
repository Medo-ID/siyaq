import { describe, expect, it } from 'vitest';
import { pickVoice, type VoiceLike } from './voices';

const voice = (lang: string, localService = true): VoiceLike => ({ lang, localService });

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

  it('reports when there is no English voice', () => {
    expect(pickVoice([voice('ar-SA'), voice('fr-FR', false)], true)).toEqual({ kind: 'no-voice' });
    expect(pickVoice([], true)).toEqual({ kind: 'no-voice' });
  });

  it('does not mistake other languages for English', () => {
    expect(pickVoice([voice('eng-x'), voice('enx')], false)).toEqual({ kind: 'no-voice' });
  });
});
