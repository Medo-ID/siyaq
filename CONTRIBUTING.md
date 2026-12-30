# Contributing

## Setup

Install Node.js 22.15 or later and pnpm, then run `pnpm install`. It downloads the translation engine and prepares WXT.

| Command | What it does |
|---|---|
| `pnpm dev` / `pnpm dev:firefox` | Runs the extension in a browser and reloads it on changes |
| `pnpm typecheck` | Checks types |
| `pnpm test` | Runs the tests |
| `pnpm build` / `pnpm build:firefox` | Builds into `.output/` |
| `pnpm zip` / `pnpm zip:firefox` | Creates release archives |

Before a pull request, run the typecheck, the tests, and both builds. Then try your change in both browsers, in light and dark mode, and with only the keyboard.

## Layout

```
entrypoints/                       What the browser loads (WXT builds one file from each)
  background.ts                    Answers messages and coordinates tabs
  content/                         Runs in web pages: selection, capture, and PDF links
    ui/                            Icons, card, player, and notices
  media-lowering.content.ts        Lowers audio, from inside the page
  media-lowering-bridge.content.ts Passes it messages from the background
  reader/                          The PDF reader
  popup/  options/                 Quick controls, and the settings page
  offscreen/                       Hidden page that runs the engines in Chrome
  translation-worker.ts  ocr-worker.ts
utils/                             Shared code, by feature
  translation/  speech/  ocr/      Translating, speaking, and reading text in pictures
  engines/                         Starting and stopping the workers
  audio/                           Lowering other audio during speech
  selection/  text/                Selected text, sentences, and finding an article
  settings/                        Saved settings, disabled sites, theme, and text size
  messages.ts                      Every message between parts of the extension
  pdf-tabs.ts  shortcuts.ts        Opening PDFs, and keyboard shortcuts
tests/                             Same folders as utils/, plus background/
  translation/real-model/          Checks real translations with the bundled model
assets/  public/                   Styles and icon source, and files copied as they are
scripts/                           Downloads the engines during install
site/                              The landing page
```

Add a test in `tests/`, in the folder that matches the code.

## Adding a provider

- **Translation:** implement `TranslationProvider` from `utils/translation/provider.ts`. Add `translateInContext` only if the provider really uses the sentence to find the word's meaning.
- **Speech:** implement `SpeechProvider` from `utils/speech/provider.ts`.

An online provider must be off by default, ask for consent, and be described in `PRIVACY.md`. Its network calls belong in the background, never in a content script.

## Rules

- Never insert page text or provider responses as HTML.
- Ask in an issue before adding a dependency or a permission.
- Use conventional commits (`feat:`, `fix:`, `docs:`), with one logical change each.
