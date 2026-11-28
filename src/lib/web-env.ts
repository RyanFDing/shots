// What kind of browser the web app is running in. Only web code imports this.

export const isIPhoneLike = () =>
  typeof navigator !== "undefined" &&
  (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

// Opened from the Home Screen (installed), rather than in a browser tab.
export const isStandalone = () =>
  typeof window !== "undefined" &&
  ((navigator as Navigator & { standalone?: boolean }).standalone === true || window.matchMedia?.("(display-mode: standalone)").matches === true);

// A fine pointer and no touch: drag-and-drop and paste make sense.
export const isDesktop = () => typeof window !== "undefined" && window.matchMedia?.("(pointer: fine)").matches === true && !isIPhoneLike();
