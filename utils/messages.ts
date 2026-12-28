import { defineExtensionMessaging } from '@webext-core/messaging';
import type { SpeechSettings } from './speech/provider';
import type { LocalModelInput } from './translation/local-model';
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
  /** Sent by the popup to the tab it captured, with the picture as a PNG data URL. */
  startCapture(image: string): void;
  /** Reads the English text in a picture, or returns an empty string. */
  readImage(image: string): string;
  /** Sent only by the background to Chrome's offscreen page. */
  runLocalModel(input: LocalModelInput): string;
  runOcr(image: string): string;
}

const ignore = () => {};

export const { sendMessage, onMessage } = defineExtensionMessaging<ProtocolMap>({
  // The default logger would print whole messages, which may carry selected text.
  logger: { debug: ignore, log: ignore, warn: ignore, error: ignore },
});
