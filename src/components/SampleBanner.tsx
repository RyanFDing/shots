import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import { Asset } from "expo-asset";
import { DEMO_ROWS } from "@/components/rooms/demo";
import { FLIGHT_LATE_IMAGE, MOM_PIZZA_IMAGE } from "@/lib/act/scenarios/images";
import { fonts, text, usePalette } from "@/design/psst";
import { leaveSampleMode, NO_BACKEND, SAMPLE_MODE } from "@/lib/sample-mode";

// One thin line above every screen in web sample mode, so nobody mistakes the fictional screenshots for theirs.
// It also names the sample's own day: the readings are fixed on Sun, Nov 15, so "due Friday" means Nov 20.
// Once the sample is on screen and the browser is idle, fetch the sample screenshots in the background: the service
// worker keeps them (public/sw.js), so the whole sample opens offline, not only the ones already looked at (QA-6).
// Only for people who chose the sample, so a first visit doesn't pay for them.
function usePrefetchSampleImages() {
  useEffect(() => {
    if (!SAMPLE_MODE || typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    let cancelled = false;
    const run = () => {
      if (cancelled) return;
      // The 24 sample screenshots, plus the two only the act flows show (Mom's text, the late flight).
      const urls = [...DEMO_ROWS.map((r) => r.imageUrl), ...[MOM_PIZZA_IMAGE, FLIGHT_LATE_IMAGE].map((m) => Asset.fromModule(m).uri)];
      for (const url of urls) if (url) fetch(url).catch(() => undefined);
    };
    // Only once the worker controls this page: a fetch before that goes straight to the network and isn't kept.
    const sw = navigator.serviceWorker;
    if (sw.controller) setTimeout(run, 3000);
    else sw.addEventListener("controllerchange", () => setTimeout(run, 1000), { once: true });
    return () => {
      cancelled = true;
    };
  }, []);
}

export function SampleBanner() {
  const p = usePalette();
  usePrefetchSampleImages();
  if (!SAMPLE_MODE) return null;
  return (
    <View
      role="region"
      aria-label="Sample screenshots, not yours"
      style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: p.fill }}
    >
      <Text style={[text.caption, { color: p.ink }]}>Sample screenshots · it&apos;s Sun, Nov 15 in here</Text>
      {NO_BACKEND ? null : (
        <Pressable accessibilityRole="button" onPress={leaveSampleMode} hitSlop={10}>
          <Text style={[text.caption, { fontFamily: fonts.uiBold, color: p.ink, textDecorationLine: "underline" }]}>Use your own</Text>
        </Pressable>
      )}
    </View>
  );
}
