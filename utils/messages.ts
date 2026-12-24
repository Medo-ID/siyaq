import { defineExtensionMessaging } from '@webext-core/messaging';
import type { SpeechSettings } from './speech/provider';
import type { TranslationRequest, TranslationResult } from './translation/translate-selection';

interface ProtocolMap {
  isActive(): boolean;
  translate(request: TranslationRequest): TranslationResult;
  speechSettings(): SpeechSettings;
  /** Sent by a tab while it speaks, to keep other audio lowered. */
  speaking(): void;
  speechEnded(): void;
  /** Asked by each media script as its page loads, so audio that starts during speech is lowered at once. */
  isSpeaking(): boolean;
  /** Sent only by the background to every tab's media script. */
  lowerMedia(): void;
  restoreMedia(): void;
  /** Sent only by the background to Chrome's offscreen page. */
  runLocalModel(input: { text: string; html: boolean }): string;
}

const ignore = () => {};

export const { sendMessage, onMessage } = defineExtensionMessaging<ProtocolMap>({
  // The default logger would print whole messages, which may carry selected text.
  logger: { debug: ignore, log: ignore, warn: ignore, error: ignore },
});
