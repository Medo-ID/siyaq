# Siyaq

Siyaq (سياق, "context") is a browser extension for people who read English and think in Arabic. Select a word or sentence on a web page, in a text field, or in a PDF to get its Arabic translation and hear it, without leaving the page.

![The word "bank" translated in its sentence: the riverbank, not the financial bank.](docs/store/images/screenshot-1.png)

## What it does

- **Translate a word:** its meaning in that sentence, its literal meaning, and the full sentence in Arabic.
- **Translate a sentence or phrase:** the original text and its Arabic translation.
- **Listen:** normal speed or slow, with pause and resume. Longer text gets a small player, so you can listen to a whole article. Other audio in your browser gets quieter while it speaks.
- **Read an article aloud:** one click plays the page's main text, without menus, ads, or comments.
- **Read PDFs:** they open in Siyaq's reader in the same tab, so you can select text as usual. You can turn this off.
- **Capture text:** draw a box over an image or a paused video to read and translate the text in it.
- **Control it:** turn it off everywhere or on one site, use only the keyboard, and choose the theme, text size, voice, and speech rate.

| Shortcut | Action |
|---|---|
| `Alt+Q` | Turn Siyaq on or off |
| `Alt+W` | Translate the selected text |
| `Alt+L` | Listen to the selected text, or pause |
| `Alt+R` | Read this article aloud |

You can change them from Siyaq's settings.

Translation runs on your device. There is no account, API key, or payment, and it works offline once installed.

## What's next

Translation is offline: a small model on your device does the work, so it can be wrong or clumsy, mostly with idioms, names, and long sentences. Improving it comes first. These are plans, without dates:

- **Better translation:** our own English-Arabic model that still runs on your device, and an optional AI model through your own OpenRouter key.
- **Your own voice:** listen in a voice that sounds like you, created on your device and only with your consent.
- **More:** optional natural voices, more English accents, and technical terms explained by field.

## Install from source

You need [Node.js](https://nodejs.org) 22.15 or later and [pnpm](https://pnpm.io). `pnpm install` also downloads the translation engine and model, and checks their checksums.

```sh
pnpm install
pnpm build          # Chrome, Brave, and other Chromium browsers
pnpm build:firefox  # Firefox
```

- **Chrome or Brave:** open `chrome://extensions`, turn on Developer mode, click "Load unpacked", and choose `.output/chrome-mv3`.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, click "Load Temporary Add-on", and choose `.output/firefox-mv2/manifest.json`. Firefox removes it when it closes.

Reload tabs that were already open.

## Permissions

| Permission | Why |
|---|---|
| Access to all websites | To notice when you select text, and to lower audio while speaking. This is broad, but selection can't be detected without it. |
| `storage` | To save your settings on your device. |
| `activeTab` | To show the current site's name in the popup, and to open its PDF or capture its text when you click those buttons. |
| `webRequest`, `webRequestBlocking` (Firefox only) | To notice that a page you open is a PDF, and show it in Siyaq's reader. Nothing about your browsing is saved. |
| `offscreen` (Chromium only) | To run the translation and text recognition engines in a hidden extension page. |

## Privacy

Selected text is translated on your device and is never saved. Text leaves your device only if you turn on online voices. See [PRIVACY.md](PRIVACY.md).

## Known limitations

- English to Arabic only, on desktop browsers.
- The on-device model makes mistakes, mostly with idioms and words that have several meanings. Compare with the full sentence.
- Browser pages, such as settings and extension stores, are off limits to extensions.
- PDFs open in Siyaq's reader, not the browser's own viewer. For a PDF on your computer, use "Open a PDF" in the popup. PDFs with a password are not supported.
- Captured text can contain reading mistakes, and protected video may come out black.
- Password, payment-card, and one-time-code fields are always ignored.
- Selections are limited to 5,000 characters.
- Pronunciation uses the English voices on your device. Some systems, often Linux, have none.
- Audio lowering can't reach desktop apps, players that use the Web Audio API, or tabs opened before the extension was installed or updated.

## License

[MIT](LICENSE). The bundled translation engine and model come from Mozilla under MPL-2.0; see [NOTICE.txt](public/translation/NOTICE.txt). PDF.js and the Tesseract text recognition engine are under Apache-2.0; see [NOTICE.txt](public/ocr/NOTICE.txt).
