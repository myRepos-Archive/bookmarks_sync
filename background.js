// Synchronizace stromu z bookmarks.ferbar.net do lišty oblíbených.
// Přihlášení = cookie ferbar_session z gatekeeperu (stačí být v prohlížeči přihlášený na *.ferbar.net).
const DEFAULTS = { endpoint: 'https://bookmarks.ferbar.net/api.php?action=tree', profile: '', interval: 15 };
const ALARM = 'sync-links';
const DEFAULT_TITLE = 'Bookmarks sync – nastavení';

async function getSettings() {
  return { ...DEFAULTS, ...(await chrome.storage.sync.get(null)) };
}

// Lišta oblíbených = první potomek kořene (Edge i Chrome)
async function barId() {
  const [root] = await chrome.bookmarks.getTree();
  return root.children[0].id;
}

// Položka bez "profiles" se zobrazí všude, jinak jen v uvedených profilech.
// iconOnly → prázdný název (Edge i Chrome pak na liště ukážou jen ikonu)
function filterTree(nodes, profile) {
  return (nodes || [])
    .filter(n => !n.profiles?.length || (profile && n.profiles.includes(profile)))
    .map(n => n.items
      ? { title: n.iconOnly ? '' : (n.title || 'Složka'), items: filterTree(n.items, profile) }
      : { title: n.iconOnly ? '' : (n.title || n.url), url: n.url })
    .filter(n => n.url || n.items);
}

async function createNode(parentId, node, index) {
  const base = { parentId, title: node.title };
  if (index !== undefined) base.index = index;
  if (node.url) return chrome.bookmarks.create({ ...base, url: node.url });
  const folder = await chrome.bookmarks.create(base);
  for (const child of node.items) await createNode(folder.id, child);
  return folder;
}

// error: text chyby; auth: true = nepřihlášen (klik na ikonu otevře přihlášení)
async function setStatus(error, auth = false) {
  await chrome.storage.local.set({ lastRun: Date.now(), lastError: error || '', authError: auth });
  await chrome.action.setBadgeText({ text: error ? '!' : '' });
  await chrome.action.setBadgeBackgroundColor({ color: '#c0392b' });
  await chrome.action.setTitle({ title: auth ? 'Nepřihlášen na ferbar.net' : error ? 'Chyba: ' + error : DEFAULT_TITLE });
}

async function sync() {
  const s = await getSettings();
  if (!s.endpoint) return;
  try {
    // Accept: JSON → gatekeeper při chybějícím přihlášení vrátí 401 JSON místo přesměrování
    const res = await fetch(s.endpoint, {
      cache: 'no-store',
      credentials: 'include',
      headers: { Accept: 'application/json' }
    });
    if (res.status === 401) return setStatus('Nepřihlášen na ferbar.net', true);
    if (res.status === 403) return setStatus('Účet nemá přístup k bookmarks.ferbar.net');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const tree = filterTree(Array.isArray(data) ? data : data.items, s.profile);
    const hash = JSON.stringify(tree);

    const { managed = [], lastHash } = await chrome.storage.local.get(['managed', 'lastHash']);
    const existing = [];
    for (const id of managed) {
      try { const [n] = await chrome.bookmarks.get(id); existing.push(n); } catch { /* smazáno ručně */ }
    }
    if (hash === lastHash && existing.length === managed.length) return setStatus();

    // zachovat pozici na liště, kam si to uživatel přetáhl
    const bar = await barId();
    const start = existing.length ? Math.min(...existing.map(n => n.index)) : undefined;
    for (const n of existing) await chrome.bookmarks.removeTree(n.id);

    const count = (await chrome.bookmarks.getChildren(bar)).length;
    const ids = [];
    for (let i = 0; i < tree.length; i++) {
      const idx = start === undefined ? undefined : Math.min(start + i, count + i);
      ids.push((await createNode(bar, tree[i], idx)).id);
    }
    await chrome.storage.local.set({ managed: ids, lastHash: hash });
    await setStatus();
  } catch (e) {
    console.warn('Synchronizace selhala:', e);
    await setStatus(String(e.message || e));
  }
}

async function schedule() {
  const { interval } = await getSettings();
  await chrome.alarms.clear(ALARM);
  chrome.alarms.create(ALARM, { periodInMinutes: Math.max(1, +interval || 15), delayInMinutes: 0.1 });
}

// Zpráva z nastavení „Synchronizovat teď“ → odpověď až po dokončení
chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg?.type !== 'sync') return;
  sync().then(() => reply(true));
  return true;
});

chrome.runtime.onInstalled.addListener(async d => {
  await schedule();
  if (d.reason === 'install') chrome.runtime.openOptionsPage();
});
chrome.runtime.onStartup.addListener(schedule);
chrome.alarms.onAlarm.addListener(a => { if (a.name === ALARM) sync(); });
// Klik na ikonu = otevřít nastavení (synchronizace a přihlášení jsou tam)
chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());
chrome.storage.onChanged.addListener((_, area) => { if (area === 'sync') { schedule(); sync(); } });
