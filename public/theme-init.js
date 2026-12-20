(() => {
  let theme = "light";
  let language = "";
  try {
    const raw = localStorage.getItem("sudoku.settings.v1");
    if (raw) {
      const settings = JSON.parse(raw);
      if (settings && (settings.theme === "light" || settings.theme === "dark")) {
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
  document.documentElement.dataset.theme = theme;
  document.documentElement.lang = language;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) {
    themeColor.setAttribute("content", theme === "dark" ? "#101214" : "#fcfcf9");
  }
})();
