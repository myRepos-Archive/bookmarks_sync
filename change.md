# Změny - 7. 12. 2026 (jen ikona)
- **Cíl:** Položka s `iconOnly` se v oblíbených zobrazí jen jako ikona.
- **Soubory:**
  - background.js: `filterTree()` – při `iconOnly` prázdný název záložky / složky

# Změny - 7. 12. 2026 (profil z DB)
- **Cíl:** Profil se vybírá ze seznamu načteného z DB, ne zadává textem.
- **Soubory:**
  - options.html: `<select id="profile">` místo pole s datalistem
  - options.js: `loadProfiles()` naplní výběr z `?action=list` (+ „žádný“; uložený profil, který v DB chybí, zůstane označený), chyba načtení v nápovědě, nové načtení po změně URL API a po „Synchronizovat teď“

# Změny - 7. 12. 2026 (klik na ikonu)
- **Cíl:** Klik na ikonu otevře nastavení místo synchronizace.
- **Soubory:**
  - background.js: `action.onClicked` → `openOptionsPage()`, zpráva `{type:'sync'}` z nastavení spustí sync
  - options.html, options.js: tlačítko „Synchronizovat teď“, odkaz „Přihlásit se“ při chybě přihlášení
  - manifest.json: popisek ikony

# Změny - 7. 12. 2026
- **Cíl:** Rozšíření z `linky-oblibene.zip` napojené na bookmarks.ferbar.net (přihlášení cookie z gatekeeperu místo tokenu).
- **Soubory:**
  - manifest.json: název, `host_permissions` jen `https://*.ferbar.net/*`
  - background.js: výchozí endpoint, `credentials: 'include'` + `Accept: application/json`, 401/403 → odznak „!“, klik při nepřihlášení otevře web k přihlášení
  - options.html, options.js: bez tokenu, nabídka profilů ze serveru (`?action=list`)
