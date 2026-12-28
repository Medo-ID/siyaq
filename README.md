# Siyaq

Siyaq (سياق, "context") is a browser extension for people who read English and think in Arabic. Select a word or sentence on a web page, in a text field, or in a PDF to get its Arabic translation and hear it, without leaving the page.

<!-- TODO: add a screenshot -->

## What it does

- **Translate a word:** its meaning in that sentence, its literal meaning, and the full sentence in Arabic.
- **Translate a sentence or phrase:** the original text and its Arabic translation.
- **Listen:** normal speed or slow, with pause and resume. Longer text gets a small player, so you can listen to a whole article. Other audio in your browser gets quieter while it speaks.
- **Read PDFs:** open one in Siyaq's reader from the popup, and select text as usual.
- **Capture text:** draw a box over an image or a paused video to read and translate the text in it.
- **Control it:** turn it off everywhere or on one site, and set the speech rate.

Translation runs on your device. There is no account, API key, or payment, and it works offline once installed.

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
| `offscreen` (Chromium only) | To run the translation and text recognition engines in a hidden extension page. |

## Privacy

Selected text is translated on your device and is never saved. Text leaves your device only if you turn on online voices. See [PRIVACY.md](PRIVACY.md).

## Known limitations

- English to Arabic only, on desktop browsers.
- The on-device model makes mistakes, mostly with idioms and words that have several meanings. Compare with the full sentence.
- Browser pages, such as settings and extension stores, are off limits to extensions.
- PDFs open in Siyaq's reader, not the browser's own viewer. Firefox can't open them from their web address: download the file, then drop it in the reader. PDFs with a password are not supported.
- Captured text can contain reading mistakes, and protected video may come out black.
- Password, payment-card, and one-time-code fields are always ignored.
- Selections are limited to 5,000 characters.
- Pronunciation uses the English voices on your device. Some systems, often Linux, have none.
- Audio lowering can't reach desktop apps, players that use the Web Audio API, or tabs opened before the extension was installed or updated.

## License

[MIT](LICENSE). The bundled translation engine and model come from Mozilla under MPL-2.0; see [NOTICE.txt](public/translation/NOTICE.txt). PDF.js and the Tesseract text recognition engine are under Apache-2.0; see [NOTICE.txt](public/ocr/NOTICE.txt).
