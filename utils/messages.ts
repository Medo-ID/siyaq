import { defineExtensionMessaging } from '@webext-core/messaging';
import type { KeptPdf } from './pdf-tabs';
import type { Look } from '@/utils/settings/settings';
import type { SpeechSettings } from '@/utils/speech/provider';
import type { LocalModelInput } from '@/utils/translation/local-model';
import type { TranslationRequest, TranslationResult } from '@/utils/translation/translate-selection';

export interface ReaderSettings extends Look {
  showIcons: boolean;
}

/** `refresh` shows or hides the icons after Siyaq is turned on or off. */
export type SelectionCommand = 'translate' | 'listen' | 'refresh';

interface ProtocolMap {
  readerSettings(): ReaderSettings;
  /** Asked by the background, so a frame follows the settings of the page around it. */
  pageHostname(): string;
  /** Sent by the background when the user presses a keyboard shortcut. */
  runCommand(command: SelectionCommand): void;
  /** Sent to the page's main frame. Tells whether there was something to read. */
  readArticle(): boolean;
  shouldOpenPdf(url: string): boolean;
  /** Hands a PDF, as base64, to the reader page that is about to open. */
  keepPdf(pdf: KeptPdf): void;
  takePdf(url: string): string | null;
  /** Opens a PDF in the browser's own viewer. */
  openOriginalPdf(url: string): void;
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
