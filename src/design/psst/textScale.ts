// How much the browser's text-size setting asks to scale the type: its root font size over the 16px default, up only,
// at most 2x (fonts.ts). Pure, so it is tested without loading fonts.
export const webTextScale = (rootPx: number | null | undefined) => (rootPx && rootPx > 16 ? Math.min(2, rootPx / 16) : 1);
