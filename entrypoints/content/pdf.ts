import { sendMessage } from '@/utils/messages';
import { getReaderUrl } from '@/utils/pdf-tabs';

/** Chrome limits a message between parts of an extension to 64 MB, and base64 adds a third. */
const LARGEST_PDF = 45 * 1024 * 1024;

/**
 * Chrome runs this script around its PDF viewer, but hides the text from it. This hands the file to our reader page.
 * Firefox never runs it for PDFs; `utils/pdf-tabs.ts` handles them there.
 */
export async function openPdfInReader() {
  const url = location.href;
  if (!(await sendMessage('shouldOpenPdf', url))) return;
  const file = await (await fetch(url)).blob();
  if (file.size > LARGEST_PDF) return;
  await sendMessage('keepPdf', { url, data: await toBase64(file) });
  // Replacing keeps the Back button working.
  location.replace(getReaderUrl(url));
}

function toBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
