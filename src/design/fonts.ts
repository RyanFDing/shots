import { Nunito_600SemiBold } from "@expo-google-fonts/nunito/600SemiBold";
import { Nunito_700Bold } from "@expo-google-fonts/nunito/700Bold";
import { Nunito_800ExtraBold } from "@expo-google-fonts/nunito/800ExtraBold";
import { Nunito_900Black } from "@expo-google-fonts/nunito/900Black";
import { PatrickHand_400Regular } from "@expo-google-fonts/patrick-hand/400Regular";
import { useFonts } from "expo-font";

const STICKER_FONTS = { Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black, PatrickHand_400Regular };

// load: false skips the download (the web build never shows the screens that use these).
export function useStickerFonts(load = true) {
  const [loaded] = useFonts(load ? STICKER_FONTS : {});
  return loaded;
}
