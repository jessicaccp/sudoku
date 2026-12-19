(() => {
  let theme = "system";
  let language = "";
  try {
    const raw = localStorage.getItem("sudoku.settings.v1");
    if (raw) {
      const settings = JSON.parse(raw);
      if (
        settings &&
        (settings.theme === "light" || settings.theme === "dark" || settings.theme === "system")
      ) {
        theme = settings.theme;
      }
      if (settings && (settings.language === "en" || settings.language === "pt-BR")) {
        language = settings.language;
      }
    }
  } catch {
    // Storage can be unavailable or hold invalid JSON; defaults resolve below.
  }
  if (!language) {
    const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const candidate of languages) {
      const tag = String(candidate || "").toLowerCase();
      if (tag === "pt" || tag.startsWith("pt-")) {
        language = "pt-BR";
        break;
      }
      if (tag === "en" || tag.startsWith("en-")) {
        language = "en";
        break;
      }
    }
    language = language || "en";
  }
  const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
  const resolved = theme === "system" ? (prefersDark ? "dark" : "light") : theme;
  document.documentElement.dataset.theme = resolved;
  document.documentElement.lang = language;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) {
    themeColor.setAttribute("content", resolved === "dark" ? "#101214" : "#fcfcf9");
  }
})();
