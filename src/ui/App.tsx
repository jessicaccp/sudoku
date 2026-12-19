import { LocaleProvider, useLocale } from "./i18n/context";
import { ThemeProvider } from "./theme-context";

function Placeholder() {
  const { t } = useLocale();
  return (
    <main>
      <h1>{t("app.title")}</h1>
    </main>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <Placeholder />
      </LocaleProvider>
    </ThemeProvider>
  );
}
