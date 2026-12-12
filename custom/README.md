# FortyOffice customizations

The upstream ONLYOFFICE code lives in other repositories (desktop-apps, web-apps, sdkjs, core...).
Instead of forking each of them, our changes are applied on top of the upstream code at build time by
`custom/apply.py`, which `.github/workflows/build-macos.yml` runs right after cloning.

| Change | Where |
| --- | --- |
| App name `FortyOffice`, bundle id `com.fortycloud.fortyoffice` | Info.plist |
| Registered as the primary editor (`LSHandlerRank = Owner`) for all ~50 office file types | Info.plist |
| First launch asks once to become the default app for all office files | AppDelegate.mm |
| ONLYOFFICE auto-update switched off (it would replace FortyOffice with the official app) | Info.plist |
| App icon from `custom/branding/icon-1024.png` | AppIcon.appiconset |
| New look (phase 4): FortyOffice palette, rounder controls and system font for the default light (White) and dark (Night) themes in every editor | `custom/ui/web-apps/*.less`, appended to web-apps colors tables |
| Same palette for the native window tabs and menus | macOS `Resources/styles/theme-white.json`, `theme-night.json` |
| Google's Almarai as the UI font (editors, start page, window tabs), bundled so it works offline; license in `custom/ui/fonts/Almarai-OFL.txt` | web-apps `colors-table.less`, start page CSS, `AppDelegate.mm` + tab/title fonts |
| Start page: "Ask Claude" box on top, compact new-file cards, FortyOffice colors | `custom/ui/loginpage/*`, copied into desktop-apps/common/loginpage |
| PDF Tools tab in the PDF editor: organize pages (rotate, delete, insert blank, reorder, reverse, duplicate), merge PDFs and images, split / extract to PDF or ZIP, text and image watermarks, headers, footers, page numbers and Bates numbering, smart redaction (emails, phones, national IDs, cards, IBAN, own words, regex), highlight all, OCR (Arabic + English, searchable layer or editable text), extract text, annotation list / CSV export / delete, clean up. English and Arabic UI | `custom/plugins/pdftools` (a bundled background plugin), copied into desktop-sdk plugins and added to build_tools `deploy_desktop.py` |
| Excel "Pro Tools" tab in the spreadsheet editor (Arabic + English, Almarai font, light/dark): data cleanup (trim, Arabic normalize, digits, text→numbers/dates incl. EGP and Arabic dates, duplicates, blanks, split/merge, extract email/phone), analysis (stats, column profile, highlight duplicates/outliers, correlation, histogram), one-click dashboard and pivot summaries with live formulas and charts, formula builder + error audit, Arabic custom functions (TAFQEET, HIJRI, SPELLNUMBER, ARNORMALIZE...), and Claude (ask about the data, write formulas, fill a column with AI) with the user's own API key | `custom/plugins/sheet-tools` (a bundled background plugin), copied into desktop-sdk plugins and added to build_tools `deploy_desktop.py` |

Each edit checks that the upstream code it changes still looks as expected and fails the build otherwise.
