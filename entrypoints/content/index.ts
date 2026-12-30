import './style.css';
import {
  createShadowRootUi,
  defineContentScript,
  type ContentScriptContext,
  type ShadowRootContentScriptUi,
} from '#imports';
import { pdfPage, readArticle } from '@/utils/text/article';
import { applyLook } from '@/utils/settings/appearance';
import { onMessage, sendMessage, type ReaderSettings, type SelectionCommand } from '@/utils/messages';
import { placeNearSelection, type Point } from '@/utils/selection/position';
import { DEFAULT_SPEECH_SETTINGS } from '@/utils/speech/provider';
import { createSpeechSession } from '@/utils/speech/session';
import { createWebSpeechProvider } from '@/utils/speech/web-speech';
import { getReadableSelection, isSingleWord, type ReadableSelection } from '@/utils/selection/readable-selection';
import { findSentence } from '@/utils/text/sentence';
import type { WordInSentence } from '@/utils/translation/marking';
import type { TranslationRequest, TranslationResult } from '@/utils/translation/translate-selection';
import { createCaptureOverlay } from './capture';
import { createCard } from './ui/card';
import { createNotice } from './ui/notice';
import { openPdfInReader } from './pdf';
import { createPlayer } from './ui/player';
import { SPEECH_ERRORS } from './ui/speech-controls';
import { createToolbar } from './ui/toolbar';

const SELECTION_SETTLE_MS = 150;
const NOTICE_MS = 5000;

export default defineContentScript({
  matches: ['*://*/*'],
  // Also frames, such as notebooks and lessons that a site embeds from another address.
  allFrames: true,
  matchAboutBlank: true,
  matchOriginAsFallback: true,
  // Listen before the page does, so it cannot block our Escape key handling.
  runAt: 'document_start',
  cssInjectionMode: 'ui',

  main(ctx) {
    const isMainFrame = window === window.top;
    if (isMainFrame && document.contentType === 'application/pdf') void openPdfInReader().catch(() => {});
    let ui: ShadowRootContentScriptUi<void> | undefined;
    let cardSelection: ReadableSelection | undefined;
    let cardTextTop = 0;
    let isSelecting = false;
    let lastPointer: Point | undefined;
    let lastKey = '';
    let latestUpdate = 0;
    let timer: number | undefined;

    const speech = createSpeech();
    const player = createPlayer(speech, async () => {
      const playerUi = await createUi(ctx, 'reader-player');
      applyLook(playerUi.uiContainer, await loadSettings());
      return playerUi;
    });
    const isOurs = (event: Event) => event.target === ui?.shadowHost || player.isTarget(event);
    ctx.onInvalidated(speech.stop);

    function hide() {
      latestUpdate++;
      clearTimeout(timer);
      cardSelection = undefined;
      if (ui?.shadowHost.isConnected) ui.remove();
    }

    function show(element: HTMLElement, selection: ReadableSelection) {
      if (!ui) return;
      if (!ui.shadowHost.isConnected) ui.mount();
      ui.uiContainer.replaceChildren(element);
      moveToSelection(element, selection);
    }

    async function prepareUi(settings: ReaderSettings) {
      ui ??= await createUi(ctx, 'reader-ui');
      applyLook(ui.uiContainer, settings);
      return ui;
    }

    async function update() {
      hide();
      const thisUpdate = latestUpdate;
      if (!getReadableSelection(document, lastPointer)) return;
      const settings = await loadSettings();
      if (!settings.showIcons) return;

      await prepareUi(settings);
      const selection = getReadableSelection(document, lastPointer);
      if (thisUpdate !== latestUpdate || !selection) return;
      show(createToolbar(selection.text, speech, ({ detail }) => openCard(selection, detail === 0)), selection);
    }

    async function openCard(selection: ReadableSelection, isByKeyboard: boolean) {
      const request = createRequest(selection);
      const card = createCard(request, speech, () => {
        if (!player.isPlaying()) speech.pause();
        hide();
      }, selection.isFromImage ? openWord : undefined);
      function openWord(word: WordInSentence, { detail }: MouseEvent) {
        void openCard({ text: word.word, getEnd: selection.getEnd, readSurroundings: () => word }, detail === 0);
      }
      const thisUpdate = ++latestUpdate;
      cardSelection = selection;
      cardTextTop = selection.getEnd().top;
      show(card.element, selection);
      if (isByKeyboard) card.focus();

      const result = await requestTranslation(request);
      if (thisUpdate !== latestUpdate) return;
      card.show(result);
      moveToSelection(card.element, selection);
    }

    /** Shows the captured tab as a still picture, and translates the text in the part the user picks. */
    async function startCapture(image: string) {
      hide();
      const thisUpdate = latestUpdate;
      const { uiContainer } = await prepareUi(await loadSettings());
      const overlay = await createCaptureOverlay(image, (text, box, event) => {
        void openCard({ text, getEnd: () => box, isFromImage: true }, event.type === 'keydown');
      });
      if (thisUpdate !== latestUpdate) return;
      if (!ui!.shadowHost.isConnected) ui!.mount();
      uiContainer.replaceChildren(overlay);
      overlay.focus();
    }

    async function notify(text: string) {
      hide();
      const thisUpdate = latestUpdate;
      const { uiContainer } = await prepareUi(await loadSettings());
      if (thisUpdate !== latestUpdate) return;
      const notice = createNotice(text);
      if (!ui!.shadowHost.isConnected) ui!.mount();
      uiContainer.replaceChildren(notice);
      ctx.setTimeout(() => {
        if (notice.isConnected) hide();
      }, NOTICE_MS);
    }

    /** Plays or continues text without any button on screen, so problems need a message of their own. */
    function playAloud(text: string) {
      speech.attach(text, (_state, error) => {
        if (error) void notify(SPEECH_ERRORS[error]);
      });
      void speech.resume(text);
    }

    async function runCommand(command: SelectionCommand) {
      if (command === 'refresh') return void update();
      if (!isFocusedFrame()) return;
      if (command === 'listen' && speech.isPlaying()) return speech.pause();
      const selection = getReadableSelection(document, lastPointer);
      if (selection && command === 'listen') return playAloud(selection.text);
      if (command === 'listen' && player.text()) return playAloud(player.text()!);
      if (!selection) return void notify('Select some English text first.');
      await prepareUi(await loadSettings());
      void openCard(selection, true);
    }
    ctx.onInvalidated(onMessage('runCommand', ({ data }) => void runCommand(data)));

    let article: { url: string; text: string } | undefined;

    /** Reads the whole article. While it is open in the player, this pauses and continues it. */
    async function playArticle(): Promise<boolean> {
      if (article?.url === location.href && speech.getState(article.text) !== 'idle') {
        if (speech.getState(article.text) === 'playing') speech.pause();
        else playAloud(article.text);
        return true;
      }
      const text = pdfPage.siyaqReadPdf ? await pdfPage.siyaqReadPdf() : readArticle(document);
      if (!text) {
        void notify('No English article was found here. Select the text you want to hear instead.');
        return false;
      }
      article = { url: location.href, text };
      hide();
      playAloud(text);
      return true;
    }

    if (isMainFrame) {
      if (pdfPage.siyaqReadPdf) pdfPage.siyaqPlay = playArticle;
      ctx.onInvalidated(onMessage('startCapture', ({ data }) => void startCapture(data)));
      ctx.onInvalidated(onMessage('readArticle', playArticle));
      ctx.onInvalidated(onMessage('pageHostname', () => location.hostname));
    }

    function scheduleUpdate() {
      clearTimeout(timer);
      if (!isSelecting && !cardSelection) timer = ctx.setTimeout(update, SELECTION_SETTLE_MS);
    }

    /** The icons disappear on scroll, but an open card moves with its text. */
    function onScroll() {
      const card = ui?.uiContainer.firstElementChild;
      if (!cardSelection || !(card instanceof HTMLElement)) return hide();
      const textTop = cardSelection.getEnd().top;
      card.style.top = `${parseFloat(card.style.top) + textTop - cardTextTop}px`;
      cardTextTop = textTop;
    }

    // Capture listeners still run when the page stops event propagation.
    const options = { capture: true, passive: true };

    ctx.addEventListener(document, 'selectionchange', () => {
      // With caret browsing on, Firefox clears the selection when focus moves to our UI.
      if (document.activeElement === ui?.shadowHost) return;
      // Tab selects all the text of the field it reaches, which nobody asked to translate.
      if (lastKey !== 'Tab') scheduleUpdate();
    });
    ctx.addEventListener(window, 'scroll', onScroll, options);
    ctx.addEventListener(window, 'resize', hide, options);
    // A click in another frame never reaches this one, so its icons would stay.
    ctx.addEventListener(window, 'blur', () => {
      if (!isMainFrame || document.activeElement instanceof HTMLIFrameElement) hide();
    });
    ctx.addEventListener(
      window,
      'keydown',
      (event) => {
        lastKey = event.key;
        lastPointer = undefined;
        if (event.key === 'Tab') clearTimeout(timer);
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
        // Apps such as Jupyter handle Tab themselves, and would take the focus back.
        event.stopImmediatePropagation();
        firstButton.focus();
      },
      { capture: true },
    );
    // Keys pressed on our buttons are not shortcuts for the page. The browser still activates the button.
    for (const type of ['keydown', 'keypress', 'keyup'] as const) {
      ctx.addEventListener(
        window,
        type,
        (event) => {
          if (isOurs(event) && event.composedPath()[0] instanceof HTMLButtonElement) event.stopImmediatePropagation();
        },
        options,
      );
    }
    ctx.addEventListener(
      window,
      'pointerdown',
      (event) => {
        if (isOurs(event)) return;
        lastKey = '';
        isSelecting = true;
        hide();
      },
      options,
    );
    for (const type of ['pointerup', 'pointercancel'] as const) {
      ctx.addEventListener(
        window,
        type,
        (event) => {
          if (!isSelecting) return;
          isSelecting = false;
          lastPointer = { x: event.clientX, y: event.clientY };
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

function loadSettings(): Promise<ReaderSettings> {
  return sendMessage('readerSettings');
}

/** A shortcut reaches every frame of the tab, but only the one the user is in should act. */
function isFocusedFrame(): boolean {
  return document.hasFocus() && !(document.activeElement instanceof HTMLIFrameElement);
}

function createSpeech() {
  const ignore = () => {};
  return createSpeechSession(createWebSpeechProvider(window.speechSynthesis), {
    getSettings: () => sendMessage('speechSettings').catch(() => DEFAULT_SPEECH_SETTINGS),
    notifySpeaking: () => void sendMessage('speaking').catch(ignore),
    notifyEnded: () => void sendMessage('speechEnded').catch(ignore),
  });
}

function createRequest({ text, readSurroundings }: ReadableSelection): TranslationRequest {
  if (!isSingleWord(text) || !readSurroundings) return { kind: 'phrase', text };
  return { kind: 'word', ...findSentence(readSurroundings()) };
}

async function requestTranslation(request: TranslationRequest): Promise<TranslationResult> {
  try {
    return await sendMessage('translate', request);
  } catch {
    return { kind: 'error', reason: 'failed' };
  }
}

function moveToSelection(element: HTMLElement, selection: ReadableSelection) {
  const { left, top } = placeNearSelection(selection.getEnd(), element.getBoundingClientRect(), {
    width: document.documentElement.clientWidth,
    height: window.innerHeight,
  });
  element.style.left = `${left}px`;
  element.style.top = `${top}px`;
}
