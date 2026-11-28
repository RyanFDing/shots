// app.json plus what depends on the build environment.
// EXPO_BASE_URL: the path the web build is served under ("/shots" on GitHub Pages, set by .github/workflows/web.yml).
// Unset means "/", which is what Vercel and local builds use.
module.exports = ({ config }) => {
  const raw = (process.env.EXPO_BASE_URL ?? "").trim().replace(/\/+$/, "");
  const baseUrl = raw === "" || raw === "/" ? "" : raw.startsWith("/") ? raw : `/${raw}`;
  return {
    ...config,
    // A fully static single-page site, so GitHub Pages or Vercel can serve it as plain files. The app has no API routes.
    web: { ...config.web, output: "single", name: "Shots", shortName: "Shots", themeColor: "#FBFAF7", backgroundColor: "#FBFAF7", description: "Shots reads your screenshots and brings back the few that matter today." },
    experiments: { ...config.experiments, ...(baseUrl ? { baseUrl } : {}) },
  };
};
