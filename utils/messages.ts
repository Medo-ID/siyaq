import { defineExtensionMessaging } from '@webext-core/messaging';

interface ProtocolMap {
  isActive(): boolean;
}

const ignore = () => {};

export const { sendMessage, onMessage } = defineExtensionMessaging<ProtocolMap>({
  // The default logger would print whole messages, which may carry selected text.
  logger: { debug: ignore, log: ignore, warn: ignore, error: ignore },
});
