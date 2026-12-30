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

Before a pull request, run the typecheck, the tests, and both builds. Manual checks are in [docs/TEST_PLAN.md](docs/TEST_PLAN.md).

## Layout

- `entrypoints/content/`: selection, icons, card, and the capture overlay
- `entrypoints/reader/`: the PDF reader, which loads the content script itself
- `entrypoints/media-lowering.content.ts`: lowers audio in every frame, from the page's own world
- `entrypoints/media.content.ts`: passes it the background's messages
- `entrypoints/background.ts`: translation and coordination between tabs
- `entrypoints/offscreen/`, `entrypoints/translation-worker.ts`, `entrypoints/ocr-worker.ts`: run the translation and text recognition engines
- `site/`: the landing page. `docs/store/`: store texts and images
- `entrypoints/popup/`, `entrypoints/options/`: quick controls and the settings page
- `utils/pdf-tabs.ts`, `utils/shortcuts.ts`, `utils/article.ts`: automatic PDFs, keyboard shortcuts, and finding a page's main text
- `utils/`: shared code and tests
- `assets/icon.svg`: source of the PNG icons in `public/icon/`

## Adding a provider

- **Translation:** implement `TranslationProvider` from `utils/translation/provider.ts`. Add `translateInContext` only if the provider really uses the sentence to find the word's meaning.
- **Speech:** implement `SpeechProvider` from `utils/speech/provider.ts`.

An online provider must be off by default, ask for consent, and be described in `PRIVACY.md`. Its network calls belong in the background, never in a content script.

## Rules

- Never insert page text or provider responses as HTML.
- Ask in an issue before adding a dependency or a permission.
- Use conventional commits (`feat:`, `fix:`, `docs:`), with one logical change each.
