import { browser } from '#imports';
import { applyLook } from '@/utils/settings/appearance';
import {
  allowOnlineVoices,
  disabledSites,
  getLook,
  openPdfs,
  setSiteEnabled,
  showIcons,
  textSize,
  TEXT_SIZES,
  theme,
  THEMES,
  voiceName,
  type TextSize,
} from '@/utils/settings/settings';
import { isEnglish, loadVoices } from '@/utils/speech/voices';

const find = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;

interface Setting<T> {
  getValue(): Promise<T>;
  setValue(value: T): Promise<void>;
}

async function bindToggle(id: string, setting: Setting<boolean>, onChange = () => {}) {
  const toggle = find<HTMLInputElement>(id);
  toggle.checked = await setting.getValue();
  toggle.addEventListener('change', async () => {
    await setting.setValue(toggle.checked);
    onChange();
  });
}

async function bindChoice<T extends string>(id: string, setting: Setting<T>, choices: readonly T[]) {
  const select = find<HTMLSelectElement>(id);
  select.value = await setting.getValue();
  select.addEventListener('change', async () => {
    const choice = choices.find((value) => value === select.value);
    if (choice === undefined) return;
    await setting.setValue(choice);
    await showLook();
  });
}

async function showLook() {
  const look = await getLook();
  applyLook(document.documentElement, look);
  find('sample').style.zoom = String(TEXT_SIZES[look.textSize]);
}

async function showVoices() {
  const select = find<HTMLSelectElement>('voice');
  const allowOnline = await allowOnlineVoices.getValue();
  const voices = (await loadVoices(speechSynthesis)).filter((voice) => isEnglish(voice) && (voice.localService || allowOnline));
  const automatic = new Option(voices.length ? 'Best match' : 'No English voice on this device', '');
  select.replaceChildren(automatic, ...voices.map(({ name, lang }) => new Option(`${name} (${lang})`, name)));
  const chosen = await voiceName.getValue();
  select.value = voices.some(({ name }) => name === chosen) ? chosen : '';
}

async function showShortcuts() {
  const commands = await browser.commands.getAll();
  const rows = commands
    .filter(({ description }) => description)
    .flatMap(({ description, shortcut }) => {
      const term = document.createElement('dt');
      term.textContent = description!;
      const keys = document.createElement('dd');
      keys.className = 'text-muted';
      keys.textContent = shortcut || 'Not set';
      return [term, keys];
    });
  find('shortcuts').replaceChildren(...rows);
}

async function openShortcutSettings() {
  try {
    // Firefox 137 and later.
    if ('openShortcutSettings' in browser.commands) await (browser.commands.openShortcutSettings as () => Promise<void>)();
    else await browser.tabs.create({ url: 'chrome://extensions/shortcuts' });
  } catch {
    const help = find('shortcuts-help');
    help.textContent = 'Open about:addons, click the gear, then "Manage Extension Shortcuts".';
    help.hidden = false;
  }
}

async function showSites() {
  const sites = await disabledSites.getValue();
  const rows = sites.map((site) => {
    const row = document.createElement('li');
    row.className = 'flex items-center justify-between gap-4';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'action';
    button.textContent = 'Turn on';
    button.ariaLabel = `Turn on for ${site}`;
    button.addEventListener('click', async () => {
      await setSiteEnabled(site, true);
      await showSites();
    });
    row.append(site, button);
    return row;
  });
  if (rows.length) return find('sites').replaceChildren(...rows);
  const empty = document.createElement('li');
  empty.className = 'text-muted';
  empty.textContent = 'None. You can turn Siyaq off for a site from its icon in the toolbar.';
  find('sites').replaceChildren(empty);
}

await showLook();
await Promise.all([
  bindToggle('show-icons', showIcons),
  bindToggle('open-pdfs', openPdfs),
  bindToggle('online-voices', allowOnlineVoices, () => void showVoices()),
  bindChoice('theme', theme, THEMES),
  bindChoice('text-size', textSize, Object.keys(TEXT_SIZES) as TextSize[]),
  showShortcuts(),
  showSites(),
  showVoices(),
]);
find<HTMLSelectElement>('voice').addEventListener('change', ({ target }) => void voiceName.setValue((target as HTMLSelectElement).value));
find('change-shortcuts').addEventListener('click', openShortcutSettings);
// Shortcuts are changed on the browser's own page, so they are read again on return.
window.addEventListener('focus', () => void showShortcuts());
