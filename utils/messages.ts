import { defineExtensionMessaging } from '@webext-core/messaging';
import type { TranslationRequest, TranslationResult } from './translation/translate-selection';

interface ProtocolMap {
  isActive(): boolean;
  translate(request: TranslationRequest): TranslationResult;
  /** Sent only by the background to Chrome's offscreen page. */
  runLocalModel(input: { text: string; html: boolean }): string;
}

const ignore = () => {};

export const { sendMessage, onMessage } = defineExtensionMessaging<ProtocolMap>({
  // The default logger would print whole messages, which may carry selected text.
  logger: { debug: ignore, log: ignore, warn: ignore, error: ignore },
});
