import './style.css';
import {
  createShadowRootUi,
  defineContentScript,
  type ContentScriptContext,
  type ShadowRootContentScriptUi,
} from '#imports';
import { sendMessage } from '@/utils/messages';
import { getSelectionEnd, placeNearSelection } from '@/utils/position';
import { getReadableSelection } from '@/utils/selection';
import { createToolbar } from './toolbar';

const SELECTION_SETTLE_MS = 150;

export default defineContentScript({
  matches: ['*://*/*'],
  // Listen before the page does, so it cannot block our Escape key handling.
  runAt: 'document_start',
  cssInjectionMode: 'ui',

  main(ctx) {
    let ui: ShadowRootContentScriptUi<HTMLElement> | undefined;
    let isSelecting = false;
    let latestUpdate = 0;
    let timer: number | undefined;

    const isOurs = (event: Event) => event.target === ui?.shadowHost;

    function hide() {
      latestUpdate++;
      clearTimeout(timer);
      if (ui?.mounted) ui.remove();
    }

    async function update() {
      hide();
      const thisUpdate = latestUpdate;
      if (!getReadableSelection(document)) return;
      if (!(await sendMessage('isActive'))) return;

      ui ??= await createUi(ctx);
      const selection = getReadableSelection(document);
      if (thisUpdate !== latestUpdate || !selection) return;

      ui.mount();
      if (ui.mounted) moveToSelection(ui.mounted, selection.range);
    }

    function scheduleUpdate() {
      clearTimeout(timer);
      if (!isSelecting) timer = ctx.setTimeout(update, SELECTION_SETTLE_MS);
    }

    // Capture listeners still run when the page stops event propagation.
    const options = { capture: true, passive: true };

    ctx.addEventListener(document, 'selectionchange', scheduleUpdate);
    ctx.addEventListener(window, 'scroll', hide, options);
    ctx.addEventListener(window, 'resize', hide, options);
    ctx.addEventListener(
      window,
      'keydown',
      (event) => {
        if (event.key === 'Escape') hide();
      },
      options,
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

function createUi(ctx: ContentScriptContext) {
  return createShadowRootUi(ctx, {
    name: 'reader-toolbar',
    position: 'inline',
    anchor: 'html',
    onMount(container) {
      const toolbar = createToolbar();
      container.append(toolbar);
      return toolbar;
    },
  });
}

function moveToSelection(toolbar: HTMLElement, range: Range) {
  const { left, top } = placeNearSelection(getSelectionEnd(range), toolbar.getBoundingClientRect(), {
    width: document.documentElement.clientWidth,
    height: window.innerHeight,
  });
  toolbar.style.left = `${left}px`;
  toolbar.style.top = `${top}px`;
}
