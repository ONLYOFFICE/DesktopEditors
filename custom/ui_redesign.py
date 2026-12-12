"""FortyOffice UI redesign (phase 4), applied at build time on top of upstream sources.

Approach: recolor and reshape ONLYOFFICE's own modern themes ("White" = default light,
"Night" = default dark) instead of adding new theme ids, so every part that already
follows those themes (native tabs, start page, all editors) switches together and
nothing needs new plumbing. Called from custom/apply.py.
"""
import json
import shutil
from pathlib import Path

UI = Path(__file__).resolve().parent / "ui"
MARK = "FortyOffice palette (appended by custom/ui_redesign.py)"


def _append_once(path, extra):
    text = path.read_text(encoding="utf-8")
    if MARK in text:
        print(f"  already applied: {path.name}")
        return
    path.write_text(text.rstrip("\n") + "\n" + extra, encoding="utf-8")
    print(f"  appended: {path.name}")


# 1) Editors (Word, Excel, PowerPoint, PDF): palette, radii and font for White/Night
def patch_editor_themes(work):
    less = work / "web-apps" / "apps" / "common" / "main" / "resources" / "less"
    _append_once(less / "colors-table-white.less", (UI / "web-apps" / "fortyoffice-white.less").read_text(encoding="utf-8"))
    _append_once(less / "colors-table-night.less", (UI / "web-apps" / "fortyoffice-night.less").read_text(encoding="utf-8"))


# 2) Native macOS window chrome (tabs, menus, download panel) for White/Night
NATIVE = {
    "theme-white": {
        "brand-word": "#E9EBF0", "brand-slide": "#E9EBF0", "brand-cell": "#E9EBF0",
        "brand-pdf": "#E9EBF0", "brand-draw": "#E9EBF0",
        "window-background": "#E9EBF0", "window-border": "#DCDFE6",
        "border-control-focus": "#4338CA", "text-normal": "#1B1D24",
        "tool-button-background": "#E9EBF0", "tool-button-hover-background": "#DCDFE6",
        "tool-button-pressed-background": "#CDD1DA", "tool-button-active-background": "#FFFFFF",
        "download-ghost-button-text": "#4338CA", "download-progressbar-chunk": "#4338CA",
        "menu-item-hover-background": "#EEF0F4", "menu-text": "#1B1D24", "menu-text-item-hover": "#1B1D24",
        "tab-active-background": "#FFFFFF", "tab-simple-active-background": "#FFFFFF",
        "tab-simple-active-text": "#1B1D24", "tab-default-active-background": "#FFFFFF",
        "tab-default-active-text": "#1B1D24", "tab-divider": "#DCDFE6",
    },
    "theme-night": {
        "brand-word": "#121318", "brand-slide": "#121318", "brand-cell": "#121318",
        "brand-pdf": "#121318", "brand-draw": "#121318",
        "window-background": "#121318", "window-border": "#2A2C35",
        "border-control-focus": "#A5B4FC", "text-normal": "#E6E7EC",
        "tool-button-background": "#121318", "tool-button-hover-background": "#262831",
        "tool-button-pressed-background": "#2B2D52", "tool-button-active-background": "#1C1D24",
        "download-ghost-button-text": "#A5B4FC", "download-progressbar-chunk": "#6366F1",
        "menu-item-hover-background": "#2A2C35", "menu-text": "#E6E7EC", "menu-text-item-hover": "#E6E7EC",
        "tab-active-background": "#1C1D24", "tab-simple-active-background": "#1C1D24",
        "tab-simple-active-text": "#E6E7EC", "tab-default-active-background": "#1C1D24",
        "tab-default-active-text": "#E6E7EC", "tab-divider": "#2A2C35",
    },
}


def patch_native_themes(work):
    styles = work / "desktop-apps" / "macos" / "ONLYOFFICE" / "Resources" / "styles"
    for theme_id, values in NATIVE.items():
        path = styles / f"{theme_id}.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        # only recolor keys upstream still uses, so a renamed key is visible in the log
        known = data.setdefault("values", {})
        missing = [k for k in values if k not in known]
        known.update({k: v for k, v in values.items() if k in known})
        data["name"] = "FortyOffice Light" if data.get("type") == "light" else "FortyOffice Dark"
        path.write_text(json.dumps(data, indent=4, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"  native theme: {path.name} ({len(values) - len(missing)} colors"
              + (f", not in upstream: {', '.join(missing)}" if missing else "") + ")")


# 3) Start page: FortyOffice palette, compact "new file" cards, and the "Ask Claude" box
def patch_start_page(work, edit):
    src = work / "desktop-apps" / "common" / "loginpage" / "src"
    shutil.copy(UI / "loginpage" / "fortyoffice.css", src / "styles" / "fortyoffice.css")
    comps = src / "routes" / "home" / "components"
    for name in ("AskClaude.jsx", "AskClaude.styles.css"):
        shutil.copy(UI / "loginpage" / name, comps / name)
    print("  copied: fortyoffice.css, AskClaude.jsx, AskClaude.styles.css")

    # loaded last, so it overrides the stock theme colors
    edit(src / "app.jsx",
         'import "./styles/layout.css";\n',
         'import "./styles/layout.css";\nimport "./styles/fortyoffice.css";\nimport "./styles/fortyoffice-font.css";\n')

    home = src / "routes" / "home" / "index.jsx"
    edit(home,
         'import { FileDropZone } from "./components/FileDropZone.jsx";\n',
         'import { FileDropZone } from "./components/FileDropZone.jsx";\n'
         'import { AskClaude } from "./components/AskClaude.jsx";\n'
         'import { appliedUseAi } from "@/services/settings-sync";\n')
    edit(home,
         '    <div class="home-page">\n      <div class="cnt-title">',
         '    <div class="home-page">\n      <Show when={appliedUseAi()}>\n        <AskClaude />\n      </Show>\n'
         '      <div class="cnt-title">')


# 4) Google's Almarai as the UI font everywhere (bundled, works offline).
#    Embedded as woff2 data URIs: the editors' CSS and the single-file start page
#    then need no extra files in the app bundle. License: custom/ui/fonts/Almarai-OFL.txt
FONT_STACK = '"Almarai", -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Arabic", "Geeza Pro", "Segoe UI", sans-serif'
FONT_MARK = "Almarai UI font (custom/ui_redesign.py)"


def _font_faces():
    import base64
    css = [f"/* {FONT_MARK} */"]
    for weight, name in ((300, "Light"), (400, "Regular"), (700, "Bold"), (800, "ExtraBold")):
        data = base64.b64encode((UI / "fonts" / f"Almarai-{name}.woff2").read_bytes()).decode()
        css.append('@font-face { font-family: "Almarai"; font-style: normal; font-display: swap; '
                   f'font-weight: {weight}; src: url("data:font/woff2;base64,{data}") format("woff2"); }}')
    return "\n".join(css) + "\n"


def patch_ui_font(work):
    # editors: every theme, and over the Arabic/Urdu system-font override in web-apps
    rule = (f"body, .rtl-font.rtl-font[applang] {{ --font-family-base-custom: {FONT_STACK}; }}\n")
    less = work / "web-apps" / "apps" / "common" / "main" / "resources" / "less" / "colors-table.less"
    text = less.read_text(encoding="utf-8")
    if FONT_MARK in text:
        print("  already applied: colors-table.less (font)")
    else:
        less.write_text(text.rstrip("\n") + "\n\n" + _font_faces() + rule, encoding="utf-8")
        print("  font: Almarai embedded in web-apps colors-table.less")
    # start page
    css = work / "desktop-apps" / "common" / "loginpage" / "src" / "styles" / "fortyoffice-font.css"
    css.write_text(_font_faces() + f"body {{ --font-family-base-custom: {FONT_STACK}; }}\n", encoding="utf-8")
    print("  font: Almarai embedded in start page")


# 5) Native window (tabs, title): register Almarai in-process at launch and use it
NATIVE_FONT_CODE = r'''
#pragma mark - Almarai UI font (fortycloud)

#import <CoreText/CoreText.h>

static NSString * const kFCAlmaraiFonts[] = { @"%REGULAR%", @"%BOLD%" };

__attribute__((constructor)) static void FCRegisterAlmaraiFonts(void) {
    @autoreleasepool {
        for (NSUInteger i = 0; i < sizeof(kFCAlmaraiFonts) / sizeof(kFCAlmaraiFonts[0]); ++i) {
            NSData * data = [[NSData alloc] initWithBase64EncodedString:kFCAlmaraiFonts[i] options:0];
            if (!data) continue;
            CGDataProviderRef provider = CGDataProviderCreateWithCFData((__bridge CFDataRef)data);
            CGFontRef font = CGFontCreateWithDataProvider(provider);
            if (font) {
                CTFontManagerRegisterGraphicsFont(font, NULL);
                CGFontRelease(font);
            }
            CGDataProviderRelease(provider);
        }
    }
}
'''


def patch_native_font(work, edit):
    import base64
    mac = work / "desktop-apps" / "macos" / "ONLYOFFICE"
    b64 = lambda n: base64.b64encode((UI / "fonts" / f"Almarai-{n}.ttf").read_bytes()).decode()
    code = NATIVE_FONT_CODE.replace("%REGULAR%", b64("Regular")).replace("%BOLD%", b64("Bold"))
    edit(mac / "AppDelegate.mm", "@implementation AppDelegate\n", code + "\n@implementation AppDelegate\n")
    edit(mac / "Code" / "Controls" / "ASCTabs" / "ASCTabViewCell.m",
         "[NSFont systemFontOfSize:11]",
         "([NSFont fontWithName:@\"Almarai\" size:12] ?: [NSFont systemFontOfSize:11])", count=2)
    edit(mac / "Code" / "Controllers" / "EditorWindow" / "ASCEditorWindowController.mm",
         "[NSFont systemFontOfSize:13.0 weight:NSFontWeightRegular]",
         "([NSFont fontWithName:@\"Almarai\" size:13.0] ?: [NSFont systemFontOfSize:13.0 weight:NSFontWeightRegular])")


def apply(work, edit):
    patch_editor_themes(work)
    patch_native_themes(work)
    patch_start_page(work, edit)
    patch_ui_font(work)
    patch_native_font(work, edit)
