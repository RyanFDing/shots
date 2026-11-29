import { useWindowDimensions } from "react-native";
import { textScale } from "@/design/psst";

// One switch for accessibility text sizes (iOS AX1 and up, 28/17 is about 1.65). Below it the default layouts hold.
export const BIG_TEXT_SCALE = 1.6;

export function useBigText(): boolean {
  return useWindowDimensions().fontScale >= BIG_TEXT_SCALE;
}

// For layouts that give big text more room (Rooms stacks its tiles, Ask and the shot page simplify): the browser's text
// setting on the web, where 1.4x is already crowded at phone width; the system text size at the same switch as above
// on iPhone and Android (docs/lanes/S5.md).
export function useBigLayout(): boolean {
  const { fontScale } = useWindowDimensions();
  return process.env.EXPO_OS === "web" ? textScale > 1.4 : fontScale >= BIG_TEXT_SCALE;
}
