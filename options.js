const $ = id => document.getElementById(id);
const DEFAULTS = { endpoint: 'https://bookmarks.ferbar.net/api.php?action=tree', profile: '', interval: 15 };

async function showStatus() {
  const { lastRun, lastError, authError } = await chrome.storage.local.get(['lastRun', 'lastError', 'authError']);
  $('last').textContent = lastRun ? 'Poslední synchronizace: ' + new Date(lastRun).toLocaleString('cs-CZ') : '';
  $('err').textContent = lastError ? 'Chyba: ' + lastError : '';
  $('loginBox').hidden = !authError;
  // Přihlášení na webu, ze kterého se stahuje (gatekeeper přesměruje na login a vrátí zpět)
  try { $('login').href = new URL($('endpoint').value || DEFAULTS.endpoint).origin + '/'; } catch { /* vadná URL */ }
}

$('syncNow').onclick = async () => {
  $('syncNow').disabled = true;
  $('status').textContent = 'Synchronizuji…';
  try { await chrome.runtime.sendMessage({ type: 'sync' }); } catch { /* service worker se probouzí */ }
  $('syncNow').disabled = false;
  $('status').textContent = '';
  showStatus();
  loadProfiles($('endpoint').value || DEFAULTS.endpoint);
};

let savedProfile = '';

function option(value, text) {
  const o = document.createElement('option');
  o.value = value;
  o.textContent = text;
  return o;
}

// Výběr profilu z DB (?action=list). Uložený profil, který v DB není, zůstane v nabídce označený.
async function loadProfiles(endpoint) {
  const sel = $('profile');
  const cur = sel.value || savedProfile;
  let profiles = null, err = '';
  try {
    const url = new URL(endpoint);
    url.searchParams.set('action', 'list');
    const res = await fetch(url, { credentials: 'include', cache: 'no-store', headers: { Accept: 'application/json' } });
    if (res.status === 401) err = 'Nepřihlášen – profily nejde načíst.';
    else if (!res.ok) err = `Profily nejde načíst (HTTP ${res.status}).`;
    else profiles = (await res.json()).profiles || [];
  } catch {
    err = 'Profily nejde načíst (offline nebo vadná URL).';
  }

  const opts = [option('', '— žádný (jen odkazy bez omezení) —')];
  for (const p of profiles || []) opts.push(option(p.code, `${p.name} (${p.code})`));
  if (cur && !(profiles || []).some(p => p.code === cur)) {
    opts.push(option(cur, profiles ? `${cur} – v DB už není` : cur));
  }
  sel.replaceChildren(...opts);
  sel.value = cur;
  $('profHint').textContent = err || 'Odkazy omezené na profil se ukážou jen v něm, ostatní všude.';
  $('profHint').style.color = err ? '#c0392b' : '';
}

(async () => {
  const s = { ...DEFAULTS, ...(await chrome.storage.sync.get(null)) };
  savedProfile = s.profile;
  $('endpoint').value = s.endpoint;
  $('interval').value = s.interval;
  showStatus();
  loadProfiles(s.endpoint);
})();

// Jiná URL API → načíst profily z ní
$('endpoint').addEventListener('change', () => loadProfiles($('endpoint').value.trim() || DEFAULTS.endpoint));

chrome.storage.onChanged.addListener((_, area) => { if (area === 'local') showStatus(); });

$('save').onclick = async () => {
  await chrome.storage.sync.set({
    endpoint: $('endpoint').value.trim() || DEFAULTS.endpoint,
    profile: $('profile').value,
    interval: Math.max(1, +$('interval').value || 15)
  });
  $('status').textContent = 'Uloženo ✓';
  setTimeout(() => $('status').textContent = '', 2000);
};
