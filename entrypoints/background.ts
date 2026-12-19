import { defineBackground } from '#imports';
import { onMessage } from '@/utils/messages';
import { isActiveOn } from '@/utils/settings';
import { getSiteHostname } from '@/utils/sites';

export default defineBackground(() => {
  onMessage('isActive', async ({ sender }) => {
    const hostname = getSiteHostname(sender.url);
    return hostname !== null && (await isActiveOn(hostname));
  });
});
