import { Moon, Sun } from 'lucide-react'

import { useTheme } from '@/lib/theme'

/** Compact light/dark toggle — sits in the sidebar's account row next to Sign out. */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className="group shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground active:scale-95"
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      {isDark ? (
        <Sun className="h-4 w-4 transition-transform duration-150 ease-out group-hover:rotate-45" />
      ) : (
        <Moon className="h-4 w-4 transition-transform duration-150 ease-out group-hover:-rotate-12" />
      )}
    </button>
  )
}
