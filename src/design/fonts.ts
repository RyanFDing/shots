import {
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
  useFonts,
} from "@expo-google-fonts/nunito";
import { PatrickHand_400Regular } from "@expo-google-fonts/patrick-hand";

const STICKER_FONTS = { Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black, PatrickHand_400Regular };

// load: false skips the download (the web build never shows the screens that use these).
export function useStickerFonts(load = true) {
  const [loaded] = useFonts(load ? STICKER_FONTS : {});
  return loaded;
}
