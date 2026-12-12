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

Each edit checks that the upstream code it changes still looks as expected and fails the build otherwise.
