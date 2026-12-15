#!/usr/bin/env python3
"""Finishes the iPhone project that `npx cap add ios` generates on the build Mac.

Usage: python3 ci/ios_setup.py BUNDLE_ID APP_VERSION BUILD_NUMBER

- app ID, version and build number, iPhone only, portrait
- Info.plist: home-screen name, background audio (keeps playing when the screen locks),
  light status bar, no export-compliance question
- AppDelegate: audio session set to "playback", so sound plays with the ring switch on silent
  and keeps going in the background
- app icon from assets/icon-only.png, launch screen from assets/splash.png
"""
import json, pathlib, plistlib, re, shutil, subprocess, sys

BUNDLE, VERSION, BUILD = sys.argv[1], sys.argv[2], sys.argv[3]
ROOT = pathlib.Path(__file__).resolve().parent.parent
APP = ROOT / "ios/App/App"
PBX = ROOT / "ios/App/App.xcodeproj/project.pbxproj"

# --- Xcode project: the App target's Debug and Release settings
s = PBX.read_text()
blocks = [b for b in re.findall(r"buildSettings = \{[^{}]*\}", s) if "INFOPLIST_FILE = App/Info.plist;" in b]
assert len(blocks) == 2, f"expected the App target's 2 build configurations, found {len(blocks)}"
for b in blocks:
    nb = b
    for key, val in [("PRODUCT_BUNDLE_IDENTIFIER", BUNDLE), ("MARKETING_VERSION", VERSION),
                     ("CURRENT_PROJECT_VERSION", BUILD), ("TARGETED_DEVICE_FAMILY", "1")]:
        if re.search(rf"\b{key} = ", nb):
            nb = re.sub(rf"\b{key} = [^;]*;", f"{key} = {val};", nb)
        else:
            nb = nb.replace("buildSettings = {", f"buildSettings = {{\n\t\t\t\t{key} = {val};", 1)
    s = s.replace(b, nb)
PBX.write_text(s)

# --- Info.plist
plist_path = APP / "Info.plist"
with open(plist_path, "rb") as f:
    p = plistlib.load(f)
p["CFBundleDisplayName"] = "TwinTone"
p["CFBundleShortVersionString"] = "$(MARKETING_VERSION)"
p["CFBundleVersion"] = "$(CURRENT_PROJECT_VERSION)"
p["ITSAppUsesNonExemptEncryption"] = False
p["UIBackgroundModes"] = ["audio"]
p["UISupportedInterfaceOrientations"] = ["UIInterfaceOrientationPortrait"]
p["UIStatusBarStyle"] = "UIStatusBarStyleLightContent"
p["UIViewControllerBasedStatusBarAppearance"] = False
p["LSApplicationCategoryType"] = "public.app-category.music"
with open(plist_path, "wb") as f:
    plistlib.dump(p, f)

# --- AppDelegate: playback audio session
ad = APP / "AppDelegate.swift"
src = ad.read_text()
if "AVAudioSession" not in src:
    if "import AVFoundation" not in src:
        src = src.replace("import UIKit", "import UIKit\nimport AVFoundation", 1)
    hook = "didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {"
    assert hook in src, "AppDelegate launch method not found"
    src = src.replace(hook, hook + "\n        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [])\n        try? AVAudioSession.sharedInstance().setActive(true)", 1)
    ad.write_text(src)
    print("AppDelegate: playback audio session set")


# --- icon and launch screen (macOS `sips` resizes when a slot isn't the source size)
def fill(set_dir: pathlib.Path, src: pathlib.Path):
    meta = json.loads((set_dir / "Contents.json").read_text())
    n = 0
    for img in meta.get("images", []):
        name = img.get("filename")
        if not name:
            continue
        out = set_dir / name
        shutil.copyfile(src, out)
        size = img.get("size")
        if size and "x" in size and size != "1024x1024":
            px = round(float(size.split("x")[0]) * float(img.get("scale", "1x").rstrip("x")))
            subprocess.run(["sips", "-z", str(px), str(px), str(out)], check=True, capture_output=True)
        n += 1
    assert n, f"no image slots in {set_dir}"
    print(f"{set_dir.name}: {n} image(s) from {src.name}")


fill(APP / "Assets.xcassets/AppIcon.appiconset", ROOT / "assets/icon-only.png")
fill(APP / "Assets.xcassets/Splash.imageset", ROOT / "assets/splash.png")
print(f"iOS project ready: {BUNDLE} version {VERSION} ({BUILD})")
