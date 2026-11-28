import type { ReactNode } from "react";

// What "expo-symbols" resolves to in the web build (metro.config.js). SF Symbols don't exist on the web, so a
// symbol draws its fallback, as the real package does there, without downloading the Material Symbols font.
export function SymbolView({ fallback }: { fallback?: ReactNode; [prop: string]: unknown }) {
  return <>{fallback ?? null}</>;
}
