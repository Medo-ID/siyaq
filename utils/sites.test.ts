import { describe, expect, it } from 'vitest';
import { getSiteHostname, withSiteEnabled } from './sites';

describe('getSiteHostname', () => {
  it.each([
    ['https://example.com/a?b=c#d', 'example.com'],
    ['http://news.example.com:8080/', 'news.example.com'],
    ['https://EXAMPLE.com/', 'example.com'],
    ['http://localhost:3000/', 'localhost'],
    ['http://[::1]/', '[::1]'],
    ['https://موقع.example/', 'xn--4gbrim.example'],
  ])('reads %s', (url, hostname) => {
    expect(getSiteHostname(url)).toBe(hostname);
  });

  it.each([
    undefined,
    '',
    'not a url',
    'chrome://extensions',
    'about:blank',
    'moz-extension://id/popup.html',
    'file:///home/user/page.html',
  ])('rejects %s', (url) => {
    expect(getSiteHostname(url)).toBeNull();
  });
});

describe('withSiteEnabled', () => {
  it('adds a disabled site once', () => {
    expect(withSiteEnabled(['a.com'], 'b.com', false)).toEqual(['a.com', 'b.com']);
    expect(withSiteEnabled(['a.com'], 'a.com', false)).toEqual(['a.com']);
  });

  it('removes only the enabled site', () => {
    expect(withSiteEnabled(['a.com', 'news.a.com'], 'a.com', true)).toEqual(['news.a.com']);
  });

  it('does not change the original list', () => {
    const sites = ['a.com'];
    withSiteEnabled(sites, 'a.com', true);
    expect(sites).toEqual(['a.com']);
  });
});
