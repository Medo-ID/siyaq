# Manual test plan

One end-to-end pass, done after all milestones. Each finished milestone adds its section here.
Run every step in Chrome, Firefox, and Brave unless it says otherwise. Mark `[x]` for pass, or write what happened.

Results so far (30 December 2026):

- `[x]` passed, `[~]` partly tested, `[ ]` not recorded yet. The note says what was tested.
- **Zen:** tested by hand by the maintainer in Zen, a Firefox-based browser.
- **Auto:** tested by a script in Firefox 157 or Chromium, without a screen or real voices.
- Not tested in Brave with this version.

## Setup

1. Run `pnpm install`, `pnpm build`, and `pnpm build:firefox`.
2. Chrome and Brave: open `chrome://extensions`, turn on Developer mode, click "Load unpacked", and choose `.output/chrome-mv3`.
3. Firefox: open `about:debugging#/runtime/this-firefox`, click "Load Temporary Add-on", and choose `.output/firefox-mv2/manifest.json`.
4. Reload every tab that was already open.
5. Open a long English article (e.g. Wikipedia) and, in a second tab, a playing YouTube video.

## Milestone 1: loads

- [ ] 1.1 The extension loads with no error on the browser's extensions page.

## Milestone 3: settings and popup

- [ ] 3.1 On first install, both toggles are on and speech rate is 1.0×. On the settings page, online voices are off.
- [ ] 3.2 Turn off "Enabled on this site". Selecting text there shows no icons; another site still shows them.
- [ ] 3.3 Turn off "Enabled everywhere". No site shows icons, and the site toggle is disabled.
- [ ] 3.4 Turn both on again. Icons return on the next selection, without a page reload.
- [ ] 3.5 Open the popup on the browser's extensions page. It says "Not available on this page".
- [ ] 3.6 Change every setting, restart the browser, and check they were kept. (A temporary Firefox add-on is removed on restart, so skip this there.)

## Milestone 4: selection and icons

- [ ] 4.1 Select a word, then a sentence. Two icons appear near the end of the selection; nothing is translated or spoken.
- [ ] 4.2 Icons disappear on scroll, on Escape, and on a click elsewhere.
- [ ] 4.3 With icons visible, Ctrl+C still copies the selected page text.
- [x] 4.4 Select text in a search box, a textarea, and a rich editor (e.g. an email draft). The icons appear, and a word shows its meaning in its sentence. (Auto: Firefox and Chromium.)
- [x] 4.4a Select text in a password field and a payment-card field. No icons appear. (Auto: Firefox and Chromium.)
- [x] 4.4b Move through a form with Tab. No icons appear, although the browser selects each field's text. (Auto: Firefox.)
- [x] 4.4c In JupyterLab, look up a word in a text cell, a code cell, and an output, with the mouse and with Tab then Enter. (Auto: Firefox.)
- [ ] 4.5 Select only numbers, or only Arabic text. No icons appear.
- [ ] 4.6 Select text at the right and bottom edges of the window. The icons stay fully visible.
- [ ] 4.7 Reach the icons with Tab and activate one with Enter. The focus ring is visible.

## Milestone 5: translation and card

- [x] 5.1 Turn off the network, select one word, and click Translate. A translation still appears.
- [ ] 5.2 Word card: the original sentence with the word in bold, then "In this sentence", "Literal meaning", and "Full sentence".
- [x] 5.3 Try "bank" in "We sat on the bank of the river." The contextual meaning is about a river, not money. If it is wrong, note it: some errors are expected from the local model. (Auto: Chromium gives "على ضفة".)
- [ ] 5.4 Sentence card: only the original text and its Arabic translation.
- [ ] 5.5 Arabic reads right to left, with punctuation on the correct side.
- [ ] 5.6 Copy shows "Copied", and pasting gives the main Arabic text.
- [ ] 5.7 An open card moves with its text on scroll. Close, Escape, and a click outside each close it.
- [x] 5.8 Select more than 5,000 characters. The card asks for a shorter selection and shows no partial translation.
- [ ] 5.9 Translate about 20 different selections in a row. It stays fast and never gets stuck.
- [x] 5.10 Note the extension's memory in the browser's task manager, wait two minutes, and check that it dropped by about 200 MB. (Measured in Firefox 157: 658 MB with the model loaded, 395 MB after about 70 seconds idle.)
- [ ] 5.11 Test a site with a strict security policy (e.g. github.com). The card works and looks right.
- [~] 5.12 Check the card in both light and dark mode. (Zen: dark card is easy to read. Auto: both themes in Chromium.)

## Milestone 6: pronunciation and audio

- [ ] 6.1 Click Pronounce on a word. It is spoken in English, and the icon changes to Pause.
- [ ] 6.2 Pronounce several paragraphs and click Pause midway. Speech ends at once and other audio returns to normal. Click Resume: it continues from the same word.
- [ ] 6.2a A player appears at the bottom for two or more sentences, and not for one word or sentence. It stays when you scroll or click elsewhere, and disappears when the text ends or you close it.
- [ ] 6.2b In the player: Previous and Next move by sentence. Slow turns on (repeats the sentence) and off (continues), also while paused.
- [ ] 6.2c During a long text, look up and pronounce a word. The player pauses, and Resume continues the long text.
- [ ] 6.2d During a long text with a card open, Escape closes the card. A second Escape pauses the player.
- [ ] 6.3 In the card, Listen works, and Slow is clearly slower.
- [ ] 6.4 Set the speech rate to 1.5×. Listen is faster; Slow is unchanged.
- [ ] 6.5 Play a video in another tab and pronounce a long sentence. The video gets quieter (not silent), then returns to its volume.
- [ ] 6.6 Repeat 6.5 with a video in the same tab, and with an embedded YouTube video.
- [ ] 6.7 Start the video while speech is already playing. It is lowered too.
- [ ] 6.7a During speech, refresh a tab that plays by itself, and let a playlist move to its next track. Both are lowered without restarting speech.
- [x] 6.7b Repeat 6.5 and 6.7a with YouTube, YouTube Music, and Spotify's web player. Drag their volume during speech: there is no loud jump.
- [ ] 6.8 Stop speech midway. The volume returns.
- [x] 6.9 Close the reading tab midway. The other tab's volume returns within about 5 seconds. (Volume returned after about 2 seconds.)
- [ ] 6.10 Change the video's volume during speech. It stays lowered, and your new volume applies when speech ends.
- [x] 6.11 Disable the extension on the video's site. Its audio is still lowered, but no icons appear there.
- [ ] 6.12 If the device has only online voices, the message points to "Allow online voices", and turning it on makes speech work.

## Milestone 10: look and accessibility

- [ ] 10.1 The Siyaq icon shows in the browser toolbar and on the extensions page, and is clear at small size.
- [ ] 10.2 Look at the icons, card, and popup in light and dark mode. All text is easy to read, including over a photo or a page with the opposite theme.
- [x] 10.3 Keyboard only: select text with Shift+arrows (turn on caret browsing with F7), press Tab, then Enter. Focus goes straight to our icons, then to the card. Escape closes it. (Auto: Firefox, after a fix. Not retried by hand since.)
- [ ] 10.4 With no icons showing, Tab moves through the page's links as usual.
- [ ] 10.5 Turn on "reduce motion" in the system settings. The card appears without movement.
- [ ] 10.6 Translate a long paragraph. The Arabic is visible without scrolling, the original text scrolls in its own small area with a visible scrollbar that can be dragged, and the buttons stay at the top. The scrollbar looks the same in every browser.
- [ ] 10.7 Zoom the page to 200%. The card still fits and is usable.

## PDFs and capture

- [x] 12.1 Click a link to a PDF. It opens in Siyaq's reader in the same tab, and Back returns to the page before. (Zen. Auto: Firefox and Chromium.)
- [~] 12.2 "Browser's viewer" shows the same PDF in the browser's own viewer. With "Open PDFs in Siyaq" off in the settings, PDFs always open there. (Auto: the button works in Chromium. The setting is not tested.)
- [x] 12.2b PDF text and pictures are as sharp as in the browser's own viewer, also after zooming. Links have no colored frames. The toolbar slides away on scrolling down, and returns on scrolling up or pointing at the top. (Zen. Auto: sharpness in Firefox and Chromium; frames and toolbar in Firefox.)
- [~] 12.3 In the reader, look up a word and a sentence that continues on the next line, listen, zoom, and scroll through a long PDF. (Zen: looking up a word. Auto: selecting across lines and zooming in Firefox. Listening is not recorded.)
- [x] 12.4 Choose "Capture text" on a page with an image that contains English. Draw a box: the text and its translation appear. (Zen. Auto: Firefox and Chromium.)
- [ ] 12.5 In that card, click a word. Its meaning in the sentence appears.
- [ ] 12.6 Repeat 12.4 on a paused video with subtitles, and on a scanned PDF in the reader.
- [ ] 12.7 In the capture view, Escape cancels, Enter reads everything, and an empty area says that no English text was found.

## Frames, shortcuts, articles, and settings

- [x] 13.1 In a cloud notebook, select a word. The icons and card appear. (Zen, in a cloud notebook. Auto: embedded frames in Firefox and Chromium.)
- [x] 13.2 `Alt+W` translates and `Alt+L` listens to the selection, then pauses. `Alt+Q` turns the icons off and shows "OFF" on Siyaq's toolbar icon; `Alt+W` still works. (Zen. Auto: toggle and translate in Firefox.)
- [x] 13.3 On a news or Wikipedia article, press `Alt+R` or choose "Read this article aloud". It starts at the title and skips menus, ads, and comments. `Alt+R` again pauses and continues. (Zen, with a real voice. Auto: content and pause in Chromium, with a fake voice.)
- [ ] 13.4 `Alt+R` on a page without an article, or in Arabic, says that no English article was found.
- [ ] 13.5 In a PDF, "Read aloud" starts from the page on screen.
- [~] 13.6 In the settings, change the theme, text size, and voice. The next card and pronunciation use them. (Zen: dark theme. Text size and voice are not recorded.)
- [x] 13.7 Turn off "Show icons when I select text". Only the shortcuts work. (Auto: Firefox.)
- [ ] 13.8 Turn Siyaq off for a site, then turn it on again from the list in the settings.

## Milestone 11: docs and release

- [ ] 11.1 Follow the README's install steps exactly, on a fresh copy. They work with no extra step.
- [ ] 11.2 Read PRIVACY.md. Every statement matches what you saw.
- [x] 11.3 Run `pnpm zip` and `pnpm zip:firefox`. Both succeed. (Auto: version 1.0.0, about 32 MB each.)
