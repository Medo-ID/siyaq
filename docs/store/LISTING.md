# Store listing

Text and answers to paste into the Chrome Web Store and Firefox Add-ons (AMO). Images are in `images/`, and the demo video is `site/siyaq-demo.webm`. The PDF shown in them is Fact Sheet 2019-3023 by the U.S. Geological Survey, which is in the public domain. Its logo is kept out of the picture, because only USGS may use it.

## Both stores

**Name:** Siyaq

**Summary:**

> Select English text to read it in Arabic and hear it spoken, without leaving the page. Free, open source, and on your device.

**Description:**

> Siyaq (سياق, "context") is for people who read English and think in Arabic. Select a word or a sentence and get its Arabic translation and pronunciation right there.
>
> TRANSLATE
> • A word: its meaning in that sentence, its literal meaning, and the full sentence in Arabic.
> • A sentence or phrase: the original text and its Arabic translation.
> • Works on web pages, in text fields, and in PDFs, which open in Siyaq's own reader. You can turn that off.
> • Capture text: draw a box over a picture or a paused video to read and translate the text in it.
>
> LISTEN
> • Hear a word, a sentence, or a whole article, at normal or slow speed.
> • "Read this article aloud" skips menus, ads, and comments.
> • Other audio in your browser gets quieter while Siyaq speaks.
>
> YOUR WAY
> • Use the two small icons, or only the keyboard.
> • Choose the theme, text size, voice, and speech rate.
> • Turn it off everywhere, or on one site.
>
> PRIVATE AND FREE
> • Translation and text recognition run on your device, also offline.
> • No account, API key, payment, ads, or tracking.
>
> GOOD TO KNOW
> • English to Arabic only.
> • Offline translation is done by a small model on your device. It can be wrong or clumsy, mostly with idioms, names, and long sentences. Compare with the full sentence. Better translation comes first in the next versions.
> • Pronunciation uses the English voices on your device. Some systems, often Linux, have none.
> • Selections are limited to 5,000 characters.
> • Extensions can't run on browser settings pages or in extension stores.
>
> Source code and help: https://github.com/Medo-ID/siyaq

**Website:** https://github.com/Medo-ID/siyaq (change it to https://siyaq.medo-id.com/ once the landing page is public)
**Support:** https://github.com/Medo-ID/siyaq/issues
**Privacy policy:** https://github.com/Medo-ID/siyaq/blob/main/PRIVACY.md

## Chrome Web Store

**Package:** `.output/siyaq-1.0.0-chrome.zip` (from `pnpm zip`)
**Language:** English
**Images:** `screenshot-1.png` to `screenshot-5.png` (1280×800), `promo-small.png` (440×280), `promo-marquee.png` (1400×560, optional), and `icon-128.png`. The video must be a YouTube link.

**Single purpose:**

> Help people read English by translating the text they select into Arabic and pronouncing it, in place.

**Permission reasons:**

| Permission | Reason |
|---|---|
| Access to all sites (content scripts) | Users can select text to translate on any page. The script notices a selection and shows two icons. It also lowers other audio while text is spoken. Text is processed only after the user asks. |
| `storage` | Saves the user's settings on their device. |
| `activeTab` | After a click in the popup, shows the current site's name for its on/off switch, reads its PDF, or takes the one picture used by "Capture text". |
| `offscreen` | Runs the bundled translation and text recognition engines (WebAssembly) in a hidden extension page, since a service worker can't run them reliably. |

**Remote code:** No. All code, WebAssembly, and models are in the package.

**Data use:** Siyaq's developer receives no data. Select "Website content" to be safe: if the user turns on "Allow online voices" (off by default), the browser may send the spoken text to the voice's provider. Data is not sold, not used for unrelated purposes, and not used for credit decisions.

## Firefox Add-ons

**Package:** `.output/siyaq-1.0.0-firefox.zip` (from `pnpm zip:firefox`)
**Source code:** `.output/siyaq-1.0.0-sources.zip`. It is required, because the code is bundled.
**License:** MIT
**Images:** the same five screenshots, and `icon-128.png` as the icon.

**Notes for reviewers:**

> Build: Node.js 22.15 or later and pnpm. Run `pnpm install`, then `pnpm zip:firefox`. The result is `.output/siyaq-1.0.0-firefox.zip`.
>
> `pnpm install` runs scripts/download-translation-engine.mjs. It downloads the Bergamot engine and English-Arabic model that Firefox itself uses (from mozilla-firefox on GitHub and firefox-settings-attachments.cdn.mozilla.net), and Tesseract's English data from the npm package @tesseract.js-data/eng. Versions are pinned and SHA-256 checksums are verified. The files are also included in the source package. Nothing is downloaded when the extension runs.
>
> webRequest and webRequestBlocking: used only to check the content type of the page being opened, so a PDF can open in our reader page, where text can be selected and translated. Users can turn this off. Requests are not logged, stored, or sent anywhere.
>
> Access to all websites: needed to notice text selection on any page, to lower audio during speech, and to read a PDF from its address.
>
> Validator warnings: the innerHTML, Function, and dynamic import warnings come from two unmodified Mozilla libraries, Readability (`@mozilla/readability`) and PDF.js (`pdfjs-dist`). Our own code never uses innerHTML or eval.
>
> To test: select a word on any English page and click the first icon. No account is needed.
