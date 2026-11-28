import { router } from "expo-router";
import { useState } from "react";
import { Image, Pressable } from "react-native";
import { ZoomViewer } from "@/components/tabs/ZoomViewer";
import { ShotSticker } from "@/design/psst";
import type { ActScenario } from "@/lib/act/types";

export function SourceThumb({ source, size }: { source: ActScenario["source"]; size: number }) {
  const [zoom, setZoom] = useState(false);
  // A bundled image is a number on iPhone and an object with a uri on the web; only a string uri goes to the zoom.
  const raw: unknown = typeof source.image === "number" ? Image.resolveAssetSource(source.image)?.uri : source.image;
  const uri = typeof raw === "string" ? raw : raw && typeof raw === "object" && typeof (raw as { uri?: unknown }).uri === "string" ? (raw as { uri: string }).uri : undefined;
  // Sample screenshots are "15-utility-bill" here and "demo-15" to the screenshot page (docs/QA-3.md #2).
  const shotPath = source.shotId ? `/shot/${source.shotId.replace(/^(\d{2})-[a-z0-9-]+$/, "demo-$1")}` : null;
  const sticker = <ShotSticker uri={source.image} title={source.title} size={size} />;
  if (!source.shotId && !uri) return sticker;
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open your screenshot: ${source.title}`}
        hitSlop={8}
        onPress={() => (shotPath ? router.push(shotPath as never) : setZoom(true))}
      >
        {sticker}
      </Pressable>
      {uri ? <ZoomViewer uri={uri} visible={zoom} onClose={() => setZoom(false)} /> : null}
    </>
  );
}
