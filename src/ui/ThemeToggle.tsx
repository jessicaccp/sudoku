import { Moon, Sun } from "lucide-react";
import { IconButton } from "./IconButton";
import { useLocale } from "./i18n/context";
import { ICON_PROPS } from "./icon-props";
import { useTheme } from "./theme-context";

export function ThemeToggle() {
  const { resolved, setPreference } = useTheme();
  const { t } = useLocale();
  const next = resolved === "dark" ? "light" : "dark";

  return (
    <IconButton
      label={t(next === "dark" ? "theme.toDark" : "theme.toLight")}
      onClick={() => setPreference(next)}
    >
      {resolved === "dark" ? <Moon {...ICON_PROPS} /> : <Sun {...ICON_PROPS} />}
    </IconButton>
  );
}
