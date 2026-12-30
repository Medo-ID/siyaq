import type { ShadowRootContentScriptUi } from '#imports';
import { getSpokenSentences } from '@/utils/text/sentence';
import type { SpeechSession, SpeechView } from '@/utils/speech/session';
import { createGroup, createIconButton, el, setIconButton } from './dom';

/** From this many sentences, text gets a player that stays when the selection is gone. */
const MIN_SENTENCES = 2;

export function createPlayer(speech: SpeechSession, createUi: () => Promise<ShadowRootContentScriptUi<void>>) {
  let ui: ShadowRootContentScriptUi<void> | undefined;
  let shown: { text: string; render: (view: SpeechView) => void } | undefined;

  async function show(text: string) {
    const bar = createBar(speech, text);
    shown = { text, render: bar.render };
    ui ??= await createUi();
    // It may have ended or been replaced while the UI loaded.
    if (shown?.text !== text) return;
    bar.render(speech.getView(text));
    if (!ui.shadowHost.isConnected) ui.mount();
    ui.uiContainer.replaceChildren(bar.element);
  }

  function hide() {
    shown = undefined;
    if (ui?.shadowHost.isConnected) ui.remove();
  }

  speech.subscribe((text) => {
    const view = speech.getView(text);
    if (text === shown?.text) {
      if (view.state === 'idle') hide();
      else shown.render(view);
    } else if (view.hasStarted && getSpokenSentences(text).length >= MIN_SENTENCES) {
      void show(text);
    }
  });

  return {
    /** What the player shows, playing or paused. */
    text: () => shown?.text,
    isPlaying: () => shown !== undefined && speech.getState(shown.text) === 'playing',
    isTarget: (event: Event) => ui !== undefined && event.target === ui.shadowHost,
  };
}

function createBar(speech: SpeechSession, text: string) {
  const back = createIconButton('Previous sentence', 'back');
  back.addEventListener('click', () => speech.skipSentence(text, 'back'));

  const toggle = createIconButton('Pause', 'pause');
  toggle.addEventListener('click', () => {
    if (speech.getState(text) === 'playing') speech.pause();
    else void speech.resume(text);
  });

  const forward = createIconButton('Next sentence', 'forward');
  forward.addEventListener('click', () => speech.skipSentence(text, 'forward'));

  const slow = createIconButton('Slow', 'slow');
  slow.classList.add('aria-pressed:bg-hover', 'aria-pressed:text-accent');
  slow.addEventListener('click', () => speech.setSlow(text, !speech.getView(text).slow));

  const close = createIconButton('Close player', 'close');
  close.addEventListener('click', () => speech.forget(text));

  const fill = el('div', 'h-full rounded-full bg-accent');
  const progress = el('div', 'mx-2 h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-line', fill);
  progress.role = 'progressbar';
  progress.ariaLabel = 'Progress';

  const element = createGroup(
    'Audio player',
    'acrylic appear fixed bottom-4 left-1/2 z-[2147483646] flex w-80 max-w-[calc(100vw-16px)] -translate-x-1/2 items-center gap-0.5 rounded-full px-2 py-1.5 font-sans text-ink',
    back,
    toggle,
    forward,
    progress,
    slow,
    close,
  );

  let shownState: SpeechView['state'] | undefined;
  return {
    element,
    render({ state, offset, slow: isSlow }: SpeechView) {
      if (state !== shownState) {
        shownState = state;
        if (state === 'playing') setIconButton(toggle, 'Pause', 'pause');
        else setIconButton(toggle, 'Resume', 'resume');
      }
      slow.ariaPressed = String(isSlow);
      const percent = Math.round((offset / text.length) * 100);
      fill.style.width = `${percent}%`;
      progress.ariaValueNow = String(percent);
    },
  };
}
