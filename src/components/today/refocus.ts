// Web only: when a Today card goes away (Not now, Already done, Delete), keyboard focus would fall to <body>.
// Remember the card that was acted on; once it leaves the page, focus the next card's title, or the Today h1.
let watching: MutationObserver | null = null;

export function rememberCard() {
  if (process.env.EXPO_OS !== "web" || watching || typeof document === "undefined") return;
  const rows = Array.from(document.querySelectorAll("[data-card-row]"));
  const card = (document.activeElement as Element | null)?.closest("[data-card-row]") ?? null;
  const index = card ? rows.indexOf(card) : -1;
  const gone = card ?? document.querySelector("h1,[aria-level='1']");
  if (!gone) return;
  const done = () => {
    watching?.disconnect();
    watching = null;
    clearTimeout(timer);
  };
  const path = location.pathname;
  const timer = setTimeout(done, 3000);
  watching = new MutationObserver(() => {
    if (gone.isConnected) return;
    done();
    // Another screen opened meanwhile: route-focus has already moved focus there, so leave it.
    if (location.pathname !== path) return;
    requestAnimationFrame(() => {
      const titles = document.querySelectorAll<HTMLElement>("[data-card-title]");
      const next = index >= 0 ? titles[index] : undefined;
      const target = next ?? document.querySelector<HTMLElement>("h1,[aria-level='1']");
      if (!target || location.pathname !== path || target.offsetParent === null || target.getClientRects().length === 0) return;
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus();
    });
  });
  watching.observe(document.body, { childList: true, subtree: true });
}
