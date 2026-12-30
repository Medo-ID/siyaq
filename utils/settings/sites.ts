/** Returns the hostname of a normal web page, or null for pages we can't run on. */
export function getSiteHostname(url: string | undefined): string | null {
  if (!url || !URL.canParse(url)) return null;
  const { protocol, hostname } = new URL(url);
  return protocol === 'http:' || protocol === 'https:' ? hostname : null;
}

/** Guesses from the address, because reading the page's type needs another permission. */
export function isPdfUrl(url: string | undefined): boolean {
  if (!url || getSiteHostname(url) === null) return false;
  const { pathname } = new URL(url);
  return /\.pdf$/i.test(pathname) || /\/pdf\/[^/]+$/i.test(pathname);
}

export function isPdfResponse(contentType: string, disposition: string): boolean {
  return /^application\/(?:x-)?pdf\b/i.test(contentType) && !/^attachment\b/i.test(disposition);
}

export function withSiteEnabled(
  disabledSites: string[],
  hostname: string,
  enabled: boolean,
): string[] {
  const others = disabledSites.filter((site) => site !== hostname);
  return enabled ? others : [...others, hostname];
}
