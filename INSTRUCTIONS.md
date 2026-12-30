# Project Instructions - Siyaq

Siyaq (سياق) means "context".

## 1. Why this exists

- Problem: readers keep switching between the page they're reading and a translation tab. With split screens or two monitors it's worse: every switch breaks focus.
- Solution: an inline tool. Select a word or sentence and get its pronunciation and Arabic translation right there, without leaving the page.
- Design test: if a feature makes the reader look away from the text, it's wrong.
- The priority is a genuinely useful open-source reading assistant that people benefit from immediately after installing.

## 2. Most important product principle

**The product must be fully useful without API keys, AI provider setup, subscriptions, accounts, or paid services.** AI and API keys make the product better. They never unlock its basic functionality.

- Order (decided December 2026): finish, test, and release Layer 1 first. That is the MLP (Minimum Lovable Product). AI enhancements follow, and are part of the final product.
- Start the enhancements with free and easy solutions: OpenRouter's free models with a pasted key, and no new permission. The rest of Layer 2 is decided later.
- Do not make the core experience worse to push users toward API keys, and do not add artificial feature restrictions.
- Never add a mandatory API key or paid service to compensate for a missing browser API.
- Do not promise that third-party services are free, unlimited, or always available. Be transparent about browser restrictions, model downloads, quotas, and service limits.
- If a requirement is not technically feasible, report the conflict and propose alternatives. Never weaken the requirement silently.

### Layer 1: Core experience (no API key)

Must work in **both Chrome and Firefox**, using local/on-device solutions wherever possible:

- Two floating action icons on selection.
- English -> Arabic translation of words, phrases, and sentences.
- The contextual meaning of a selected word, plus its literal meaning.
- Pronunciation with the Web Speech API, including Slow.
- Lowering accessible audio in all tabs, including the one being read, during pronunciation, then restoring it.
- Settings and per-site controls.
- English text in as many places in a tab as browsers allow (decided 28 December 2026): normal pages, text fields, PDFs (in our own reader page), and images or paused video (on-device text recognition).

### Layer 2: Optional enhancements (after the MLP, off until the user enables them)

- **OpenRouter** (bring your own key, "BYOK"): better contextual interpretation and translation quality.
- **Google Cloud Text-to-Speech Chirp 3 HD** (BYOK): better pronunciation.
- **MyMemory**: optional online translation, with explicit consent.
- **Passkey lock**: optional encryption of saved credentials, if testing proves it reliable (section 11).

### Later (DO NOT BUILD NOW)

- Live video translation, or speech-to-text for audio and video.
- Our own models (decided after the first release): a fine-tuned English-Arabic model that runs in the bundled engine, then reading aloud in the user's own voice, on the device and with clear consent.
- Explaining technical jargon by field (e.g. with an on-device LLM).
- Language pairs other than English -> Arabic, and any multi-language UI.
- Mobile browsers.
- History or vocabulary list.

Keep the design open to these, but do not scaffold them.

## 3. Product rules

- Cross-browser extension (Chromium + Firefox) for the text people read in a browser tab.
- Open source and free to use. No user accounts, backend server, synchronization, analytics, telemetry, or tracking.
- Enabled globally by default. Users can disable it globally or on individual websites (an exclusion list, not a whitelist).
- Only selected text, plus the sentence containing a selected word, is processed. There is no free-text translation input. Settings and API-key fields are the only inputs.
- No full-page translation.
- Maximum selection lengths are provider-specific (section 5).

## 4. Product behavior

### Selection

- When the user selects valid text, show two small icon buttons near the end of the selection: **Translate** and **Pronounce**.
- Never open a card, translate, or speak automatically. The user must click an action (or activate it by keyboard).
- The buttons must not interfere with copying, highlighting, scrolling, or normal reading. They disappear on scroll, Escape, or clicking outside.
- Text fields and editors (`contenteditable`) work like page text, but only after the user selects text and clicks an action. Never act on typing, and never change the field.
- Always ignore password, payment-card, and one-time-code fields.
- Moving into a field with Tab selects its text by itself. That must not show the buttons.

### PDFs

- Browsers keep extensions out of their built-in PDF viewers, so a PDF opens in the same tab in Siyaq's own reader page (`pdfjs-dist`), where selection works as on any page. No extra click.
- Users can turn this off, or switch one PDF to the browser's own viewer.
- Firefox needs `webRequest`, `webRequestBlocking`, and website access for this (approved 30 December 2026). Use them only to check the type of the page being opened. Chrome's version does not need or ask for them.
- The file is read in the browser and never uploaded.

### Images and video

- "Capture text" in the popup freezes the visible tab. The user draws a box, and the text inside is recognized on the device (`tesseract.js-core`), then translated in the normal card.
- Each recognized word can be clicked to see its meaning in its sentence.
- Never capture without that click, and never save or send the image. Protected video may come out black.

### Frames

- Selection works in embedded frames too, such as cloud notebooks. A frame follows the settings of the site in the address bar.

### Keyboard shortcuts

- Turn Siyaq on or off, translate the selection, listen or pause, and read the article. Users can change the keys.
- Translate and Listen also work while the icons are off, because the user asked.
- Never use Alt+Shift by default: Windows uses it to switch the keyboard language.

### Reading an article aloud

- One click or shortcut plays the main text of the page, from its title to its end, in the player (`@mozilla/readability`, on the device).
- Skip menus, ads, comments, code, data tables, footnote marks, and closing link lists. In a PDF, start from the page on screen.
- If there is no English article, say so.

### Card for a single word

Show everything together, without a toggle:

1. **Contextual meaning** (primary, visually emphasized): the Arabic meaning of the word as used in its sentence.
2. **Literal meaning**: the general Arabic translation of the word on its own.
3. **Full sentence translation** (secondary).

The original word and its original sentence also stay visible. Extract only the containing sentence, not whole paragraphs or pages.

**Honest labeling:** only show a result as "contextual" if the provider derived it from the sentence. Never relabel a literal translation as contextual. If no contextual result can be produced, say so and still show the literal meaning and the sentence translation.

### Card for a phrase or sentence

Show the original text and its Arabic translation. No word-by-word breakdown.

### Card actions

Listen/Pause/Resume, Slow, Copy, Close. No clutter.

## 5. Translation

### Provider design

- Keep one `TranslationProvider` interface (e.g. `isAvailable()`, `translate(text, from, to)`), and select a provider at runtime.
- Each provider declares its capabilities, including whether it supports contextual interpretation and what its limits are. Do not assume every provider supports context.
- Core providers are used by default. An online provider is used only after the user has configured it and consented. Never fall back from a local provider to an online one without that consent.
- If an optional provider fails or hits a quota, explain it and offer the core result.
- Cache recent translations in memory only (a small LRU, e.g. 100 entries). The key must include the provider and, for words, the sentence.

### Limits

Do not impose a universal character or byte limit. Use each provider's own:

- MyMemory: its verified request limit, measured in UTF-8 bytes.
- Chrome Translator: its documented input quota and usage measurement.
- OpenRouter: the selected model's documented token and request limits.
- Local models: the model's actual capability.

Never silently truncate text. If it exceeds the limit, explain why and ask for a shorter selection.

### Core: local model in both browsers (decided)

Use Bergamot, the WASM engine behind Firefox's own translations, with Mozilla's `en-ar` model. It is the baseline in **both** Chrome and Firefox, for words, sentences, and contextual meaning. It needs no key or online service.

- Contextual meaning: mark the selected word with an inline tag, translate the whole sentence in HTML mode, and read the Arabic text inside the returned tag.
- Run it in a worker owned by an offscreen document in Chrome and by the background page in Firefox. Release its memory when idle.
- Bundle the engine and model with the extension. Pin their versions and verify their checksums. Keep MPL-2.0 notices.
- Prototype results (December 2026, Chrome 159 and Firefox 162): about 1 s to load, 15-23 ms per short sentence, about 194 MB of memory, about 27 MB zipped.
- Prototype accuracy on 32 deliberately ambiguous words: 22 right, 5 partly right, 5 wrong. Idioms are weak, and some errors cannot be detected automatically. Always show the full sentence translation beside the contextual meaning.
- If the marked result is empty or split, follow the honest labeling rule.

**Required testing before it is considered done:**

- A versioned set of English sentences covering ambiguous words, idioms, phrasal verbs, names, punctuation, and long sentences, with expected Arabic reviewed by me.
- Automated tests for marking, escaping, extraction, and empty or split results.
- Runs in real Chrome and Firefox, including load time, memory release, very long selections, and repeated use.

### Possible improvement: Chrome built-in Translator API

Never depend on it. In testing it was present in Chrome 159 but missing in Brave 1.101 (Chromium 159), which I use. Use it for full sentences only if testing shows it beats the local model.

- Feature-detect the global `Translator` and check `Translator.availability({ sourceLanguage: 'en', targetLanguage: 'ar' })`. Never use the deprecated `window.ai.translator`.
- If a model download is needed, call `Translator.create()` from a user gesture and show progress.
- It has no documented contextual-word feature, so never use it for contextual meaning.

### Optional: OpenRouter BYOK

Replaces Gemini, whose API terms say it is "not for consumer use".

- First enhancement after the MLP. Used for contextual interpretation and better translation quality.
- The user connects their own OpenRouter account. No shared or embedded developer key.
- Start with a pasted key. OpenRouter's sign-in flow (OAuth PKCE) may come later; it needs the `identity` permission and is not documented for extensions.
- Opt-in. Before enabling, disclose that the selected text and its sentence are sent to OpenRouter and to the company hosting the chosen model, and that some models may store or train on them.
- Prefer models and routing settings that do not allow training on user text. Choose the default model by testing Arabic quality.
- Explain quotas, billing, and the 18+ requirement. Documented in December 2026: free models allow 50 requests/day for users who have bought fewer than 10 credits. Re-check before implementation.
- Treat page text in prompts as data, never as instructions. Request structured output and validate it.

### Optional: MyMemory

- Explicit opt-in. It must never be our only no-key solution.
- Disclose that text goes to a third party, which may store it long-term and license it to partners.
- Never ship our own email address in the `de` parameter.
- Verified in December 2026: 500 bytes per request and 5,000 characters/day anonymously. Re-check before implementation and respect both.
- It does not provide contextual meaning.

## 6. Pronunciation and audio

### Core: Web Speech API

- Use `speechSynthesis` and `SpeechSynthesisUtterance`.
- Use local (`localService`) `en-*` voices, preferring US English (`en-US`) for now. Other accents can come later. Handle `voiceschanged`, because voices load asynchronously.
- Non-local voices may send text to a remote service, so use them only after the user turns on an "Allow online voices" setting (off by default). If only online voices exist, the message points to that setting.
- Play/pause/resume toggle. Resume continues from the same word, or from the sentence's start if the voice doesn't report words. Escape stops, and the next play starts over.
- **Player:** playing two or more sentences opens a small bar at the bottom of the page: previous/next sentence, Pause/Resume, a Slow toggle, progress, and Close. It doesn't depend on the selection, so it stays on scroll, clicks, and word lookups, until the text ends or the user closes it. Escape closes an open card first, then pauses the player.
- Cancel any current speech before starting another utterance. Interrupted text keeps its place, in the page's memory only.
- If no usable English voice exists, show a short, friendly message.
- **Slow** uses a fixed `0.6x` rate, independent of the normal speech-rate setting.

### Core: lowering browser audio

Part of the MLP. Do not postpone it.

- When speech starts, lower accessible `<audio>`/`<video>` elements in all tabs, including the one being read, to 15% of their original volume. Never mute or stop them.
- Restore original volumes when speech ends, is cancelled, or fails, including when the reading tab closes or the extension context is lost.
- Handle media elements that appear during playback.
- Apply this to every accessible tab, including sites where the user disabled the extension. On those sites only the volume changes; no extension UI appears.
- Never lower our own pronunciation.
- Cover embedded frames (e.g. an embedded YouTube video) with a separate, media-only content script that runs in all frames and shows no UI.
- Best effort. Document the limits: browser-restricted pages, inaccessible tabs and frames, Web Audio API sources, desktop apps, and tabs that were already open when the extension was installed or updated, until they are reloaded.
- A small script in the page's own world (`world: 'MAIN'`) wraps `volume` and `play`, so detached players such as Spotify's are covered and a new volume is never heard at full level. It gets no user data.
- No extra permissions (decided). Explain any new permission and get my approval first.

### Optional: Chirp 3 HD BYOK

- After the MLP, as a selectable speech provider. It needs billing, so it is not a priority.
- The user supplies their own Google Cloud credentials. Never embed shared credentials.
- These are separate from OpenRouter credentials. Never mix the two.
- Verify which authentication the current API supports before designing the UI. Google's Text-to-Speech docs describe Application Default Credentials/OAuth and do not confirm API keys.
- Explain project setup, API enablement, required billing, pricing, and quotas.
- Opt-in, with disclosure that the spoken text is sent to Google.
- Fall back to the Web Speech API when it is not configured or unavailable, and tell the user.
- Keep speech behind a small provider interface, like translation.

## 7. Settings

The settings interface supports:

- Global enable/disable.
- Current-site enable/disable.
- Translation provider selection, with online-provider consent.
- OpenRouter configuration.
- MyMemory opt-in.
- Chirp 3 configuration.
- Optional passkey lock.
- Normal speech rate and English voice.
- Icons on selection, automatic PDFs, theme, and translation text size.
- The list of sites where Siyaq is off, and the keyboard shortcuts.

The popup holds what people change often. Everything else is on the settings page (`entrypoints/options/`).

Rules:

- The defaults work without opening settings.
- Persist with WXT's storage helper using `storage.local` only. Never use `storage.sync`.
- Users can remove a stored key and withdraw consent at any time.

## 8. UI/UX principles

- Minimal, modern, and clean. Visible when needed, never annoying.
- Render all injected UI inside a **Shadow DOM** root (WXT's `createShadowRootUi`) so page CSS can't break it and ours can't leak out.
- Original text is small and muted; the Arabic result is larger.
- Arabic text uses `dir="rtl"` and `lang="ar"`, with system fonts first (e.g. `"Noto Naskh Arabic", "Segoe UI", system-ui, sans-serif`). No remote fonts.
- Light and dark themes follow `prefers-color-scheme`. Use a translucent, acrylic texture.
- Accessibility: keyboard reachable (Tab/Enter/Escape), visible focus rings, `aria-label` on icon buttons, contrast ratio of at least 4.5:1 over the translucent background, and respect for `prefers-reduced-motion`.

## 9. Tech stack

- **Framework**: WXT (latest stable), **vanilla TypeScript** template. No React/Vue/Svelte unless I approve it.
- **Language**: TypeScript in strict mode. No `any` unless justified in a comment.
- **Package manager**: `pnpm`.
- **Styling**: Tailwind CSS with custom properties for theming.
- **Testing**: Vitest, using WXT's documented testing setup (fake browser API).
- **Dependencies**: keep to a minimum. Prefer web platform APIs. **Ask me before adding any runtime dependency** and explain why it's needed.

## 10. Architecture and code conventions

- Entrypoints (WXT file-based):
  - `entrypoints/content/`: selection detection, Shadow DOM UI, and media volume control.
  - `entrypoints/background.ts`: online provider calls, message handling, and coordination of audio lowering.
  - `entrypoints/popup/`: settings UI.
  - An offscreen document (a hidden extension page) in Chrome only, to run the local model. I approved its `offscreen` permission.
- Shared code goes in `utils/`: providers, message types, settings schema.
- Use typed messages between contexts (a discriminated union) and validate the shape of every incoming message.
- Use WXT's `browser` namespace, not `chrome.*` directly. Where a Chrome-only API has no equivalent, feature-detect it.
- Keep translation and speech providers easy to extend. No other premature abstraction.
- Simple code, small testable functions, few comments, DRY. Do not overengineer.
- Follow existing patterns. Prefer the smallest correct change and don't reformat or refactor unrelated code.

## 11. Security and privacy

- **Permissions**: request the minimum.
  - Content scripts need to run on pages to detect selections. Document this trade-off in the README.
  - Request host access for an online provider at runtime, when the user enables it, if feasible.
  - No `tabs`, `history`, or `cookies` permission unless I approve it. `webRequest` is approved for Firefox PDFs only (section 4).
- **Network**: user text may only be sent to a provider the user has explicitly enabled and consented to. Make these calls from the background context, never from content scripts.
- **Credentials** (the user's own API keys):
  - The user adds a key once. It stays saved until they delete it or remove the extension. Never ask for it again each session, and do not add a password or authenticator-app codes.
  - Store them in `storage.local`, separate from other settings. Only the background and the settings page may access them.
  - Restrict `storage.local` to trusted extension contexts with `setAccessLevel` where supported. Content scripts get the settings they need through messages, never keys.
  - Never log keys, put them in URLs, or send them anywhere except their own provider over HTTPS.
  - Mask saved keys in the settings UI, and let users delete them at any time.
  - Recommend a dedicated key with a spending limit, and explain how to revoke it.
  - Be honest in the UI and `PRIVACY.md`: websites cannot read the key, but someone with access to the user's computer or browser profile might. Do not claim the key is encrypted unless the passkey lock is on.
  - **Optional passkey lock:** off by default. A fingerprint, face, or device PIN unlocks an encryption key (WebAuthn PRF) for the saved credentials, about once per browser session. No server. The core experience never needs it.
  - Ship the lock only if tests pass in real Chrome and Firefox, covering unsupported devices, cancelled prompts, a lost passkey (recover by deleting and re-adding the key), and turning it off. If it is unreliable, report back instead of shipping it.
- **Untrusted input**: treat selected text, page content, and every provider response as untrusted. Validate responses before use.
- Never use `innerHTML`, `outerHTML`, `insertAdjacentHTML`, or `eval` with page or API data. Build DOM nodes and use `textContent`. If a translation engine uses HTML mode, escape the input and parse the output as text, never insert it.
- No remote executable code, CDN scripts, or remote fonts. No embedded developer keys.
- Never log selected text or credentials in production.
- Read WXT's security documentation before working on related features.
- `PRIVACY.md` must explain what is processed locally, any model download, and, for every external provider (OpenRouter and its model hosts, Chirp 3, MyMemory, and non-local speech voices), what is sent, when, and the known retention or reuse terms. It must also state that nothing else is collected.

## 12. Cross-browser requirements

- Manual checks on Chromium include Brave, my main browser.
- Core features and optional integrations must work in both **Chrome** (`pnpm dev`) and **Firefox** (`pnpm dev:firefox`).
- Manifest V3 for Chromium. For Firefox, use WXT's default target (currently Manifest V2).
- Feature-detect everything. Never sniff the user agent.
- Set `browser_specific_settings.gecko.id`, and declare the correct Firefox `data_collection_permissions` for transmitted content. Verify the categories against Mozilla's docs.
- Inspect the generated manifests for both browsers.
- Before calling a task done, run `pnpm build` and `pnpm build:firefox` and confirm both succeed.

## 13. Open-source hygiene

- License: MIT, with a `LICENSE` file. Keep third-party notices for bundled components, such as MPL-2.0 engines and models.
- `README.md`: what it does, the no-key core experience, the optional BYOK enhancements, known limitations (such as browser pages and protected video), a screenshot placeholder, install-from-source steps for both browsers, permissions explained, and a privacy summary.
- `CONTRIBUTING.md`: setup, scripts, and how to add a translation or speech provider.
- Conventional commits (`feat:`, `fix:`, `chore:`...). One logical change per commit.
- Never commit secrets, `.env` files, or build output (`.output/`, `.wxt/`).

## 14. How to work with me (agent workflow)

- I am new to browser extensions. When you introduce an extension concept, explain in 1-3 sentences what it is and why we need it here.
- Before each milestone, give me a short plan (files to touch, approach) and wait for my OK.
- Ask before adding dependencies, adding permissions, changing the architecture, or deleting files.
- Do not invent APIs, options, or CLI flags. Check the official docs (wxt.dev, MDN, developer.chrome.com, extensionworkshop.com) and tell me which version you verified against.
- Clearly separate what you verified from what you are assuming.
- After each milestone, run typecheck, tests (once the test setup exists), and both builds. Then tell me how to verify the result manually in each browser.

### Milestones

Current order: 1-6, then 10 and 11, then the manual test pass and first release. Milestones 7-9 come after that.

1. Scaffold WXT (vanilla TS) and confirm it builds and loads in both browsers.
2. Investigate core translation: prototype Translator contexts and the local baseline, including contextual meaning. Report back, and get my decision.
3. Settings storage plus a minimal popup (global and per-site enable/disable).
4. Selection detection plus the two floating icons (Shadow DOM).
5. Core translation and the card in both browsers.
6. Core pronunciation, Slow, and lowering browser audio.
7. Optional translation providers: OpenRouter and MyMemory, with consent.
8. Optional speech provider: Chirp 3 HD.
9. Optional passkey lock for saved credentials: test feasibility first, then implement.
10. Accessibility, theming, and RTL polish.
11. README, PRIVACY.md, CONTRIBUTING.md, and release checks.

Write tests within each milestone, not at the end. The MLP is complete when 1-6, 10, and 11 are done and the manual pass in `docs/TEST_PLAN.md` succeeds.

Manual browser testing happens in one pass at the end. Each finished milestone adds its steps to `docs/TEST_PLAN.md`.

### WXT documentation (`wxt-docs` skill)

- The skill lives at `.claude/skills/wxt-docs/`. Use it for ANY WXT question, so answers match the installed version.
- WXT 0.21.5 does not include the skill; it was added to WXT's repository after that release. Until a release ships it, use a copy from WXT's official repository, pinned to a commit and added by me. After upgrading to a release that includes it, replace the copy with the packaged skill.
- Use the implementation recommended in the docs for the installed version, so other developers can follow it easily. If we must deviate, explain why and ask first.
- **One-time exception:** Milestone 1 may proceed without it, strictly for scaffolding and verifying the initial project. Use wxt.dev for that work.
- After Milestone 1, stop and tell me what is required to add the skill. I will approve it myself.
- From Milestone 2 onward, confirm at the start of each session that the skill is present. If it's missing, STOP and tell me.
- Do not install, approve, or link the skill yourself, link skills from any other package, run `pnpm approve`, or edit `permissions` in `pnpm-workspace.yaml`.
- After upgrading WXT, re-check the docs via the skill before reusing old patterns.

## 15. Open technical questions

Resolve each one before implementing the affected feature. Remove it from this list once decided.

1. **Chrome Translator:** is it better than the local model for full sentences? Decided rule: use it for full sentences only when it is available and testing shows it is better.
2. **Passkey lock:** does WebAuthn PRF work reliably from an extension in both browsers and on common systems?
3. **OpenRouter:** does its sign-in flow work from an extension in both browsers? Which model gives the best Arabic? First candidate: Google's Gemma models (verify the exact model ID on OpenRouter). Free models worked for me without buying credits, but the daily limit is strict. Check whether free models require allowing the host to log or train on text.
4. **Chirp 3 authentication:** does the API accept a user's API key? If not, which user-owned credential flow is safe and practical in both browsers?
