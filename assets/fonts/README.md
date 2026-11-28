# Fonts

`ShantellSans_500Medium-latin.ttf` (web only; the iPhone app ships the full font, see `src/design/psst/shantell.ts`) is Shantell Sans Medium (SIL Open Font License 1.1, from `@expo-google-fonts/shantell-sans`) subset to Latin, Latin Extended, general punctuation, currency signs, arrows, math symbols and ✓ ✕ ✦, with every layout feature kept (the bounce comes from contextual alternates). It is the keepers' voice and shows on every first screen, so the subset saves about 80 KB gzipped on first load.

To rebuild it (needs `pip install fonttools`):

```bash
python3 -m fontTools.subset node_modules/@expo-google-fonts/shantell-sans/500Medium/ShantellSans_500Medium.ttf \
  --unicodes="U+0000-024F,U+0259,U+02B0-02FF,U+0300-036F,U+1E00-1EFF,U+2000-206F,U+20A0-20CF,U+2100-214F,U+2190-21FF,U+2200-22FF,U+2713-2715,U+2726,U+FEFF,U+FFFD" \
  --layout-features='*' --output-file=assets/fonts/ShantellSans_500Medium-latin.ttf
```
