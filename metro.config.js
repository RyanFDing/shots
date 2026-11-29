// Expo's default Metro config, plus web-only swaps.
const fs = require("fs");
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// On the web, expo-symbols downloads a 1 MB Material Symbols font the first time any SymbolView mounts, even
// when it only draws the fallback (SF Symbols do not exist there). The web gets a stand-in that draws the fallback.
// Same for expo-notifications: the web has no local notifications, and importing the package logs two warnings
// on every load.
const webStandIns = {
  "expo-symbols": path.resolve(__dirname, "src/lib/expo-symbols-web.tsx"),
  "expo-notifications": path.resolve(__dirname, "src/lib/expo-notifications-web.ts"),
};

// Smaller files for the same pixels and glyphs on the web (docs/lanes/S4.md; made by scripts/web-assets.py):
// a demo screenshot gets its WebP copy (lossless, or quality 90 for a few photo-like ones) and each web font its
// WOFF2. The iPhone build keeps the PNGs and TTFs. A file with no web copy is used as it is.
const DEMO_PNG = path.resolve(__dirname, "demo-screenshots/png") + path.sep;
const WEB_FONTS = path.resolve(__dirname, "assets/fonts/web");
const webCopy = (file) => {
  if (file.startsWith(DEMO_PNG) && file.endsWith(".png")) {
    const webp = path.resolve(__dirname, "demo-screenshots/webp", path.basename(file, ".png") + ".webp");
    return fs.existsSync(webp) ? webp : null;
  }
  if (file.endsWith(".ttf")) {
    const woff2 = path.join(WEB_FONTS, path.basename(file, ".ttf") + ".woff2");
    return fs.existsSync(woff2) ? woff2 : null;
  }
  return null;
};

const upstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === "web" && webStandIns[moduleName]) return { type: "sourceFile", filePath: webStandIns[moduleName] };
  const resolved = upstream ? upstream(context, moduleName, platform) : context.resolveRequest(context, moduleName, platform);
  if (platform === "web" && resolved.type === "assetFiles" && resolved.filePaths.length > 0) {
    const swap = webCopy(resolved.filePaths[0]);
    if (swap) return { type: "assetFiles", filePaths: [swap] };
  }
  return resolved;
};

module.exports = config;
