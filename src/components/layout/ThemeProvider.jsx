import * as React from "react";
import { useConfig } from "@/hooks/useConfig";

const ThemeContext = React.createContext(null);

/**
 * Mapa entre las claves que guarda el módulo Configuración y las
 * variables CSS que ya consume tailwind.config.js. Cambiar de marca
 * nunca implica recompilar: solo se reescriben estas variables.
 */
function applyBrandToDocument(brand) {
  const root = document.documentElement;
  if (brand?.colors) {
    Object.entries(brand.colors).forEach(([key, value]) => {
      root.style.setProperty(`--${key}`, value);
    });
  }
  if (brand?.fontFamily) {
    root.style.setProperty("--font-brand", brand.fontFamily);
  }
}

function applyColorScheme(scheme) {
  const root = document.documentElement;
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = scheme === "dark" || (scheme === "system" && prefersDark);
  root.classList.toggle("dark", isDark);
}

export function ThemeProvider({ children }) {
  const { data: config } = useConfig();
  const [colorScheme, setColorScheme] = React.useState(
    () => localStorage.getItem("crud-color-scheme") || "system"
  );

  React.useEffect(() => {
    if (config?.colors || config?.fontFamily) {
      applyBrandToDocument(config);
    }
  }, [config]);

  React.useEffect(() => {
    applyColorScheme(colorScheme);
    localStorage.setItem("crud-color-scheme", colorScheme);
  }, [colorScheme]);

  const value = React.useMemo(
    () => ({ companyName: config?.companyName, logoUrl: config?.logoUrl, colorScheme, setColorScheme }),
    [config, colorScheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = React.useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme debe usarse dentro de ThemeProvider");
  return ctx;
}
