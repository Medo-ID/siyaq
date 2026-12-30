import type { SpeechError } from '@/utils/speech/provider';
import type { SpeechListener, SpeechSession, SpeechState } from '@/utils/speech/session';
import { createIconButton, el, setIconButton } from './dom';

export const SPEECH_ERRORS: Record<SpeechError, string> = {
  'no-voice': 'No English voice is available on this device.',
  'online-only':
    'Only online voices are available on this device. To use them, turn on "Allow online voices" in Siyaq\'s settings.',
  blocked: 'The browser needs one click on the page before it plays sound. Click anywhere, then try again.',
  failed: 'Pronunciation did not work. Please try again.',
};

/** A Listen/Pause/Resume toggle, an optional Slow button, and a message shown when speech can't play. */
export function createSpeechControls(session: SpeechSession, text: string, { label, withSlow }: { label: string; withSlow: boolean }) {
  const listen = createIconButton(label, 'pronounce');
  const message = el('p', 'w-full px-1 pb-1 text-xs');
  message.role = 'status';
  message.hidden = true;

  function showState(state: SpeechState) {
    if (state === 'playing') setIconButton(listen, 'Pause', 'pause');
    else if (state === 'paused') setIconButton(listen, 'Resume', 'resume');
    else setIconButton(listen, label, 'pronounce');
  }

  const listener: SpeechListener = (state, error) => {
    showState(state);
    message.textContent = error ? SPEECH_ERRORS[error] : '';
    message.hidden = !error;
  };

  showState(session.attach(text, listener));

  listen.addEventListener('click', () => {
    if (session.getState(text) === 'playing') session.pause();
    else void session.resume(text);
  });

  const buttons = [listen];
  if (withSlow) {
    const slow = createIconButton('Listen slowly', 'slow');
    slow.addEventListener('click', () => void session.play(text, true));
    buttons.push(slow);
  }
  return { buttons, message };
}
