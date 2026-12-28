import './style.css';
import {
  createShadowRootUi,
  defineContentScript,
  type ContentScriptContext,
  type ShadowRootContentScriptUi,
} from '#imports';
import { sendMessage } from '@/utils/messages';
import { getSelectionEnd, placeNearSelection } from '@/utils/position';
import { DEFAULT_SPEECH_SETTINGS } from '@/utils/speech/provider';
import { createSpeechSession } from '@/utils/speech/session';
import { createWebSpeechProvider } from '@/utils/speech/web-speech';
import { getReadableSelection, isSingleWord, type ReadableSelection } from '@/utils/selection';
import { findSentence, readSurroundingText } from '@/utils/sentence';
import type { TranslationRequest, TranslationResult } from '@/utils/translation/translate-selection';
import { createCard } from './card';
import { createPlayer } from './player';
import { createToolbar } from './toolbar';

const SELECTION_SETTLE_MS = 150;

export default defineContentScript({
  matches: ['*://*/*'],
  // Listen before the page does, so it cannot block our Escape key handling.
  runAt: 'document_start',
  cssInjectionMode: 'ui',

  main(ctx) {
    let ui: ShadowRootContentScriptUi<void> | undefined;
    let cardRange: Range | undefined;
    let cardTextTop = 0;
    let isSelecting = false;
    let latestUpdate = 0;
    let timer: number | undefined;

    const speech = createSpeech();
    const player = createPlayer(speech, () => createUi(ctx, 'reader-player'));
    const isOurs = (event: Event) => event.target === ui?.shadowHost || player.isTarget(event);
    ctx.onInvalidated(speech.stop);

    function hide() {
      latestUpdate++;
      clearTimeout(timer);
      cardRange = undefined;
      if (ui?.shadowHost.isConnected) ui.remove();
    }

    function show(element: HTMLElement, range: Range) {
      if (!ui) return;
      if (!ui.shadowHost.isConnected) ui.mount();
      ui.uiContainer.replaceChildren(element);
      moveToSelection(element, range);
    }

    async function update() {
      hide();
      const thisUpdate = latestUpdate;
      if (!getReadableSelection(document)) return;
      if (!(await sendMessage('isActive'))) return;

      ui ??= await createUi(ctx, 'reader-ui');
      const selection = getReadableSelection(document);
      if (thisUpdate !== latestUpdate || !selection) return;
      show(createToolbar(selection.text, speech, (event) => openCard(selection, event)), selection.range);
    }

    async function openCard(selection: ReadableSelection, event: MouseEvent) {
      const { range } = selection;
      const request = createRequest(selection);
      const card = createCard(request, speech, () => {
        if (!player.isPlaying()) speech.pause();
        hide();
      });
      const thisUpdate = ++latestUpdate;
      cardRange = range;
      cardTextTop = getSelectionEnd(range).top;
      show(card.element, range);
      const isKeyboardClick = event.detail === 0;
      if (isKeyboardClick) card.focus();

      const result = await requestTranslation(request);
      if (thisUpdate !== latestUpdate) return;
      card.show(result);
      moveToSelection(card.element, range);
    }

    function scheduleUpdate() {
      clearTimeout(timer);
      if (!isSelecting && !cardRange) timer = ctx.setTimeout(update, SELECTION_SETTLE_MS);
    }

    /** The icons disappear on scroll, but an open card moves with its text. */
    function onScroll() {
      const card = ui?.uiContainer.firstElementChild;
      if (!cardRange || !(card instanceof HTMLElement)) return hide();
      const textTop = getSelectionEnd(cardRange).top;
      card.style.top = `${parseFloat(card.style.top) + textTop - cardTextTop}px`;
      cardTextTop = textTop;
    }

    // Capture listeners still run when the page stops event propagation.
    const options = { capture: true, passive: true };

    ctx.addEventListener(document, 'selectionchange', () => {
      // With caret browsing on, Firefox clears the selection when focus moves to our UI.
      if (document.activeElement !== ui?.shadowHost) scheduleUpdate();
    });
    ctx.addEventListener(window, 'scroll', onScroll, options);
    ctx.addEventListener(window, 'resize', hide, options);
    ctx.addEventListener(
      window,
      'keydown',
      (event) => {
        if (event.key !== 'Escape') return;
        // A long text only pauses, once nothing else is open, so its place is never lost.
        if (!player.isPlaying()) speech.stop();
        else if (!ui?.shadowHost.isConnected) speech.pause();
        hide();
      },
      options,
    );
    // Our UI is last in the page, so Tab would otherwise pass every link before reaching it.
    ctx.addEventListener(
      window,
      'keydown',
      (event) => {
        if (event.key !== 'Tab' || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
        if (isOurs(event) || !ui?.shadowHost.isConnected) return;
        const firstButton = ui.uiContainer.querySelector('button');
        if (!firstButton) return;
        event.preventDefault();
        firstButton.focus();
      },
      { capture: true },
    );
    ctx.addEventListener(
      window,
      'pointerdown',
      (event) => {
        if (isOurs(event)) return;
        isSelecting = true;
        hide();
      },
      options,
    );
    for (const type of ['pointerup', 'pointercancel'] as const) {
      ctx.addEventListener(
        window,
        type,
        () => {
          if (!isSelecting) return;
          isSelecting = false;
          scheduleUpdate();
        },
        options,
      );
    }
  },
});

function createUi(ctx: ContentScriptContext, name: string) {
  return createShadowRootUi(ctx, {
    name,
    position: 'inline',
    anchor: 'html',
    isolateEvents: true,
    onMount(container) {
      // Clicking our UI must not clear the page's selection.
      container.onmousedown = (event) => event.preventDefault();
    },
  });
}

function createSpeech() {
  const ignore = () => {};
  return createSpeechSession(createWebSpeechProvider(window.speechSynthesis), {
    getSettings: () => sendMessage('speechSettings').catch(() => DEFAULT_SPEECH_SETTINGS),
    notifySpeaking: () => void sendMessage('speaking').catch(ignore),
    notifyEnded: () => void sendMessage('speechEnded').catch(ignore),
  });
}

function createRequest({ text, range }: ReadableSelection): TranslationRequest {
  if (!isSingleWord(text)) return { kind: 'phrase', text };
  return { kind: 'word', ...findSentence(readSurroundingText(range)) };
}

async function requestTranslation(request: TranslationRequest): Promise<TranslationResult> {
  try {
    return await sendMessage('translate', request);
  } catch {
    return { kind: 'error', reason: 'failed' };
  }
}

function moveToSelection(element: HTMLElement, range: Range) {
  const { left, top } = placeNearSelection(getSelectionEnd(range), element.getBoundingClientRect(), {
    width: document.documentElement.clientWidth,
    height: window.innerHeight,
  });
  element.style.left = `${left}px`;
  element.style.top = `${top}px`;
}
