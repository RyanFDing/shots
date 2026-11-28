// Expo's default Metro config, plus one web-only swap.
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
const upstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === "web" && webStandIns[moduleName]) return { type: "sourceFile", filePath: webStandIns[moduleName] };
  return upstream ? upstream(context, moduleName, platform) : context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
