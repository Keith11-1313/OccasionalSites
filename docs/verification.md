# Verification

## Build check

Run from the repository root:

```powershell
npm run build
```

A build generates static assets in `dist/`; run `npx netlify dev` to test Netlify Functions and Blobs locally.

## Manual acceptance

Use isolated local or preview data for writable checks. Production checkboxes are shared with all visitors; restore any intentional production test changes.

| Area | Action and expected result |
|---|---|
| Landing | Open `/`; both site cards, counts and footer links load. Each card opens its own site. |
| MCU loading | Open `/mcuarchive/`; Marvel Studios hero lockup, sections, posters, dual ratings and Next Up/Featured hero appear. |
| MCU filters & theme | Toggle universe/series filters, hide/unhide a title, switch light/dark theme, and reload to confirm `localStorage` persistence. |
| Shared progress | Toggle a movie and an episode; refresh/reopen and confirm persistence. Verify the phase and overall counts. |
| Series | Expand a season; episode changes update its watched count and completion. |
| Restrictions | Upcoming titles and future episodes are disabled; direct invalid API writes are rejected. |
| Failure | Make the API unavailable; static catalog remains visible with editing disabled and progress unavailable. A failed save restores the prior state. |
| Isolation | Change preview progress and confirm production is unaffected. Preview deployments share their preview store. |
| TextFix selection | Transform a selection and confirm surrounding text is preserved; undo and redo. |
| TextFix tools | Exercise parameter dialogs, recipe order/options, search, favorites and find/replace. |
| TextFix storage | Enable a draft and reload; disable saving and confirm it is removed. Verify saved recipe restoration. |
| TextFix files | Import a small text file, undo, export, and verify oversized import rejection. |
| Mobile/keyboard | Check both sites at narrow widths, keyboard focus, dialogs and TextFix editor/tool switching. |
| Legacy route | Verify `/mcu-watch-log` redirects to `/mcuarchive/` after deployment. |

## Audit boundary

Updated 21 December 2026 to reflect the current `scripts/build-sites.js`-only build setup and expanded MCU Archive catalog and UI. Production deployment, cross-browser acceptance and external-source freshness are not established by this documentation pass.
