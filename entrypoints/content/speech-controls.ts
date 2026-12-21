import type { SpeechError } from '@/utils/speech/provider';
import type { SpeechListener, SpeechSession } from '@/utils/speech/session';
import { createIconButton, el, setIconButton } from './dom';

const SPEECH_ERRORS: Record<SpeechError, string> = {
  'no-voice': 'No English voice is available on this device.',
  'online-only':
    'Only online voices are available on this device. To use them, turn on "Allow online voices" in the extension settings (its icon in the browser toolbar).',
  failed: 'Pronunciation did not work. Please try again.',
};

/** A Listen/Stop toggle, an optional Slow button, and a message shown when speech can't play. */
export function createSpeechControls(session: SpeechSession, text: string, { label, withSlow }: { label: string; withSlow: boolean }) {
  const listen = createIconButton(label, 'pronounce');
  const message = el('p', 'w-full px-1 pb-1 text-xs');
  message.role = 'status';
  message.hidden = true;

  const listener: SpeechListener = (state, error) => {
    setIconButton(listen, state === 'playing' ? 'Stop' : label, state === 'playing' ? 'stop' : 'pronounce');
    message.textContent = error ? SPEECH_ERRORS[error] : '';
    message.hidden = !error;
  };

  listen.addEventListener('click', () => {
    if (session.isPlaying(listener)) session.stop();
    else void session.play(text, false, listener);
  });

  const buttons = [listen];
  if (withSlow) {
    const slow = createIconButton('Listen slowly', 'slow');
    slow.addEventListener('click', () => void session.play(text, true, listener));
    buttons.push(slow);
  }
  return { buttons, message };
}
