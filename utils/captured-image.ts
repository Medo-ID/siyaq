const PNG_DATA_URL = 'data:image/png;base64,';

export function isCapturedImage(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith(PNG_DATA_URL);
}

/** Decodes the picture without a request, which the page's security policy could block. */
export function decodeCapturedImage(image: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(image.slice(PNG_DATA_URL.length)), (character) => character.charCodeAt(0));
}
