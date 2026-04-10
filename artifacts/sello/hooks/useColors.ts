import colors from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";

export type ColorPalette = typeof colors.light & { radius: number; isDark: boolean };

export function useColors(): ColorPalette {
  const { isDark } = useTheme();
  const palette = isDark ? colors.dark : colors.light;
  return { ...palette, radius: colors.radius, isDark };
}
