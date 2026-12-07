# bookmarks_sync – architektura

*Vytvořeno ručně 7. 12. 2026.*

## Účel
Rozšíření Edge/Chrome (MV3, vanilla JS, bez buildu). Stahuje strom odkazů z `bookmarks.ferbar.net` (`public_html/bookmarks/`) a vytváří z něj složky a odkazy na liště oblíbených. Každý prohlížeč má v nastavení svůj profil (`prace`, `doma`…) a vidí jen položky bez omezení + položky svého profilu.

## Soubory
| Soubor | Obsah |
|---|---|
| `manifest.json` | oprávnění `bookmarks`, `alarms`, `storage`; host `https://*.ferbar.net/*` |
| `background.js` | `sync()`: fetch s cookie → `filterTree()` podle profilu → porovná hash s `lastHash`; při změně smaže spravované položky (`managed` v `storage.local`) a vytvoří znovu na stejném místě lišty. Alarm podle intervalu; klik na ikonu otevře nastavení; zpráva `{type:'sync'}` spustí sync. |
| `options.*` | endpoint, profil (výběr z DB přes `?action=list`, kód profilu se ukládá), interval → `storage.sync` (změna spustí sync); tlačítko „Synchronizovat teď“, při 401 odkaz na přihlášení |

## Pasti
- Přihlášení = cookie `ferbar_session` (SameSite=Lax); funguje díky `host_permissions`. Bez přihlášení na *.ferbar.net v daném prohlížeči sync hlásí „!“.
- Ručně přidané odkazy do spravovaných složek se při další změně dat smažou.
- Instalace: `edge://extensions` → Režim vývojáře → Načíst rozbalené → tato složka.
