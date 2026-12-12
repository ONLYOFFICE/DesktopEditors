#!/usr/bin/env python3
"""Apply this fork's customizations on top of the upstream ONLYOFFICE sources.

Usage: python3 custom/apply.py <WORK dir that holds desktop-apps, web-apps, ...>

Every change is an exact text edit that fails loudly if upstream code moved,
so a broken customization shows up as a clear build error, not a silent no-op.
"""
import plistlib
import sys
from pathlib import Path

WORK = Path(sys.argv[1]).resolve()
MAC = WORK / "desktop-apps" / "macos" / "ONLYOFFICE"
CUSTOM = Path(__file__).resolve().parent

APP_NAME = "FortyOffice"
BUNDLE_ID = "com.fortycloud.fortyoffice"


def edit(path, anchor, new, count=1):
    text = path.read_text(encoding="utf-8")
    if new in text:
        print(f"  already applied: {path.name}")
        return
    found = text.count(anchor)
    if found != count:
        sys.exit(f"ERROR: anchor found {found}x (expected {count}) in {path}:\n{anchor}")
    path.write_text(text.replace(anchor, new), encoding="utf-8")
    print(f"  edited: {path.relative_to(WORK)}")


# 1) Info.plist: claim Office files and switch off ONLYOFFICE's own update feed
def patch_info_plists():
    for plist_path in sorted(MAC.glob("Resources/ONLYOFFICE-*/Info.plist")):
        with open(plist_path, "rb") as f:
            info = plistlib.load(f)
        for doc_type in info.get("CFBundleDocumentTypes", []):
            # "Owner" = this app is the primary editor, so macOS offers it first
            doc_type["LSHandlerRank"] = "Owner"
        # our builds are not ONLYOFFICE's: never auto-update to the upstream app
        info["SUEnableAutomaticChecks"] = False
        info["SUAutomaticallyUpdate"] = False
        info.pop("SUFeedURL", None)
        # own name and identity, so it installs next to the official ONLYOFFICE
        info["CFBundleName"] = APP_NAME
        info["CFBundleDisplayName"] = APP_NAME
        info["CFBundleIdentifier"] = BUNDLE_ID
        with open(plist_path, "wb") as f:
            plistlib.dump(info, f, sort_keys=False)
        print(f"  plist: {plist_path.relative_to(WORK)} "
              f"({len(info.get('CFBundleDocumentTypes', []))} file types set to Owner)")


# 2) AppDelegate: on first launch, offer to become the default app for every Office type
DEFAULT_APP_CODE = r'''
#pragma mark - Default app for Office files (fortycloud)

static NSString * const kFCAskedDefaultApp = @"FCAskedToBecomeDefaultApp";

static NSArray<NSString *> * FCDocumentContentTypes(void) {
    NSMutableOrderedSet<NSString *> * types = [NSMutableOrderedSet orderedSet];
    for (NSDictionary * docType in [[NSBundle mainBundle] objectForInfoDictionaryKey:@"CFBundleDocumentTypes"]) {
        for (NSString * uti in docType[@"LSItemContentTypes"] ?: @[]) {
            [types addObject:uti];
        }
    }
    return types.array;
}

static void FCMakeDefaultAppForOfficeFiles(void) {
    NSString * bundleId = [[NSBundle mainBundle] bundleIdentifier];
    for (NSString * uti in FCDocumentContentTypes()) {
#pragma clang diagnostic push
#pragma clang diagnostic ignored "-Wdeprecated-declarations"
        LSSetDefaultRoleHandlerForContentType((__bridge CFStringRef)uti, kLSRolesAll, (__bridge CFStringRef)bundleId);
#pragma clang diagnostic pop
    }
}

static BOOL FCIsDefaultAppForOfficeFiles(void) {
    NSString * bundleId = [[[NSBundle mainBundle] bundleIdentifier] lowercaseString];
    for (NSString * uti in @[@"org.openxmlformats.wordprocessingml.document",
                             @"org.openxmlformats.spreadsheetml.sheet",
                             @"org.openxmlformats.presentationml.presentation"]) {
#pragma clang diagnostic push
#pragma clang diagnostic ignored "-Wdeprecated-declarations"
        NSString * handler = CFBridgingRelease(LSCopyDefaultRoleHandlerForContentType((__bridge CFStringRef)uti, kLSRolesAll));
#pragma clang diagnostic pop
        if (![[handler lowercaseString] isEqualToString:bundleId]) {
            return NO;
        }
    }
    return YES;
}

static void FCOfferToBecomeDefaultApp(void) {
    NSUserDefaults * defaults = [NSUserDefaults standardUserDefaults];
    if ([defaults boolForKey:kFCAskedDefaultApp] || FCIsDefaultAppForOfficeFiles()) {
        return;
    }
    [defaults setBool:YES forKey:kFCAskedDefaultApp];

    NSString * appName = [[NSBundle mainBundle] objectForInfoDictionaryKey:@"CFBundleName"] ?: @"ONLYOFFICE";
    NSAlert * alert = [NSAlert new];
    alert.messageText = [NSString stringWithFormat:NSLocalizedString(@"Open all office files with %@?", nil), appName];
    alert.informativeText = NSLocalizedString(@"Word, Excel, PowerPoint, PDF and OpenDocument files will open in this app when you double-click them. You can change this later in Finder > Get Info > Open with.", nil);
    [alert addButtonWithTitle:NSLocalizedString(@"Make Default", nil)];
    [alert addButtonWithTitle:NSLocalizedString(@"Not Now", nil)];
    if ([alert runModal] == NSAlertFirstButtonReturn) {
        FCMakeDefaultAppForOfficeFiles();
    }
}
'''


def patch_app_delegate():
    path = MAC / "AppDelegate.mm"
    edit(path, "@implementation AppDelegate\n", DEFAULT_APP_CODE + "\n@implementation AppDelegate\n")
    edit(path,
         "    [self loadDocumentFormats];\n    [self updateAppAppearance];\n",
         "    [self loadDocumentFormats];\n    [self updateAppAppearance];\n"
         "    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(1.5 * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{\n"
         "        FCOfferToBecomeDefaultApp();\n"
         "    });\n")


# 3) App icon: every size in AppIcon.appiconset from custom/branding/icon-1024.png
def patch_app_icon():
    from PIL import Image
    src = Image.open(CUSTOM / "branding" / "icon-1024.png").convert("RGBA")
    iconset = MAC / "Images.xcassets" / "AppIcon.appiconset"
    for png in sorted(iconset.glob("*.png")):
        with Image.open(png) as old:
            size = old.size
        src.resize(size, Image.LANCZOS).save(png)
        print(f"  icon: {png.name} {size[0]}x{size[1]}")


# 4) UI redesign (phase 4): see custom/ui_redesign.py
def patch_ui_redesign():
    import ui_redesign
    ui_redesign.apply(WORK, edit)


# 5) PDF tools: bundled "PDF Tools" plugin (toolbar tab in the PDF editor), see custom/plugins/pdftools
def patch_pdf_tools():
    import shutil
    dst = WORK / "desktop-sdk" / "ChromiumBasedEditors" / "plugins" / "fortyoffice-pdftools"
    if dst.exists():
        shutil.rmtree(dst)
    shutil.copytree(CUSTOM / "plugins" / "pdftools", dst)
    print(f"  copied plugin: {dst.relative_to(WORK)}")
    # build_tools deploys desktop-sdk plugins one by one; add ours next to "sendto"
    sendto = ('    base.copy_sdkjs_plugin(git_dir + "/desktop-sdk/ChromiumBasedEditors/plugins", '
              'root_dir + "/editors/sdkjs-plugins", "sendto", True)\n')
    deploy = WORK / "build_tools" / "scripts" / "deploy_desktop.py"
    if '"fortyoffice-pdftools"' not in deploy.read_text(encoding="utf-8"):
        edit(deploy, sendto, sendto + sendto.replace('"sendto"', '"fortyoffice-pdftools"'))


# 6) Excel Pro Tools: bundled "Pro Tools" plugin (toolbar tab in the spreadsheet editor), see custom/plugins/sheet-tools
def patch_sheet_tools():
    import shutil
    name = "fortyoffice-sheet-tools"
    dst = WORK / "desktop-sdk" / "ChromiumBasedEditors" / "plugins" / name
    if dst.exists():
        shutil.rmtree(dst)
    shutil.copytree(CUSTOM / "plugins" / "sheet-tools", dst)
    print(f"  copied plugin: {dst.relative_to(WORK)}")
    # build_tools deploys desktop-sdk plugins one by one; add ours next to "sendto".
    # The last True (desktop_local) points the plugin at the bundled plugins.js, so it works offline.
    sendto = ('    base.copy_sdkjs_plugin(git_dir + "/desktop-sdk/ChromiumBasedEditors/plugins", '
              'root_dir + "/editors/sdkjs-plugins", "sendto", True)\n')
    ours = sendto.replace('"sendto", True)', f'"{name}", True, True)')
    deploy = WORK / "build_tools" / "scripts" / "deploy_desktop.py"
    if f'"{name}"' not in deploy.read_text(encoding="utf-8"):
        edit(deploy, sendto, sendto + ours)


if __name__ == "__main__":
    print(f"Applying customizations in {WORK}")
    patch_info_plists()
    patch_app_delegate()
    patch_app_icon()
    patch_ui_redesign()
    patch_pdf_tools()
    patch_sheet_tools()
    print("Done.")
