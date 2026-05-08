import { create } from "zustand";

export type Theme = "dark" | "light" | "sepia";

interface ThemeState {
  theme: Theme;
  setTheme: (t: Theme) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: (localStorage.getItem("notebook-theme") as Theme) || "dark",
  setTheme: (t) => {
    localStorage.setItem("notebook-theme", t);
    set({ theme: t });
  },
}));

export const themeColors: Record<Theme, { bg: string; sidebar: string; header: string; text: string; border: string }> = {
  dark: {
    bg: "bg-gray-900",
    sidebar: "bg-gray-800/50",
    header: "bg-gray-800",
    text: "text-gray-100",
    border: "border-gray-700",
  },
  light: {
    bg: "bg-white",
    sidebar: "bg-gray-100",
    header: "bg-white",
    text: "text-gray-900",
    border: "border-gray-200",
  },
  sepia: {
    bg: "bg-amber-50",
    sidebar: "bg-amber-100/50",
    header: "bg-amber-100",
    text: "text-amber-950",
    border: "border-amber-200",
  },
};
