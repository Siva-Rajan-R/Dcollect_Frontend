import { createContext, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from "react"
import { Monitor, Moon, Sun } from "lucide-react"

type Theme = "system" | "light" | "dark"

const themeKey = "theme"
const systemThemeQuery = "(prefers-color-scheme: dark)"

function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(themeKey)
    return saved === "light" || saved === "dark" ? saved : "system"
  } catch {
    return "system"
  }
}

const ThemeContext = createContext<{
  isDark: boolean
  preference: Theme
  changeTheme: (theme: Theme) => void
} | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState(readTheme)
  const [systemDark, setSystemDark] = useState(() => window.matchMedia(systemThemeQuery).matches)
  const isDark = preference === "system" ? systemDark : preference === "dark"

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", isDark)
    document.getElementById("dcollect-favicon")?.setAttribute(
      "href",
      isDark ? "/dcollect-icon-dark.png" : "/dcollect-icon.png",
    )
  }, [isDark])

  useEffect(() => {
    const systemTheme = window.matchMedia(systemThemeQuery)
    const syncSystem = () => setSystemDark(systemTheme.matches)
    const syncPreference = (event: StorageEvent) => {
      if (event.storageArea === localStorage && (event.key === themeKey || event.key === null)) {
        setPreference(readTheme())
      }
    }

    systemTheme.addEventListener("change", syncSystem)
    window.addEventListener("storage", syncPreference)
    return () => {
      systemTheme.removeEventListener("change", syncSystem)
      window.removeEventListener("storage", syncPreference)
    }
  }, [])

  function changeTheme(next: Theme) {
    setPreference(next)
    try {
      if (next === "system") localStorage.removeItem(themeKey)
      else localStorage.setItem(themeKey, next)
    } catch {
      // The current tab can still change themes when storage is unavailable.
    }
  }

  return <ThemeContext.Provider value={{ isDark, preference, changeTheme }}>{children}</ThemeContext.Provider>
}

export function ThemeToggle({ className }: { className?: string }) {
  const theme = useContext(ThemeContext)
  if (!theme) throw new Error("ThemeToggle requires a ThemeProvider")
  const { isDark, changeTheme } = theme
  const label = isDark ? "Switch to Light Mode" : "Switch to Dark Mode"

  return (
    <button
      type="button"
      onClick={() => changeTheme(isDark ? "light" : "dark")}
      title={label}
      aria-label={label}
      className={`cursor-pointer rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring ${className ?? ""}`}
    >
      {isDark ? <Sun aria-hidden="true" className="size-5 text-yellow-400" /> : <Moon aria-hidden="true" className="size-5" />}
    </button>
  )
}

const themeChoices = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
] as const

export function ThemeOptions() {
  const theme = useContext(ThemeContext)
  if (!theme) throw new Error("ThemeOptions requires a ThemeProvider")
  const { preference, changeTheme } = theme

  return (
    <fieldset className="grid gap-3 sm:grid-cols-3">
      <legend className="sr-only">Color theme</legend>
      {themeChoices.map(({ value, label, icon: Icon }) => (
        <label key={value} className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-4 text-sm font-medium hover:bg-muted has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-2 has-focus-visible:ring-ring">
          <input type="radio" name="color-theme" value={value} checked={preference === value} onChange={() => changeTheme(value)} className="sr-only" />
          <Icon aria-hidden="true" className="size-4 text-muted-foreground" />{label}
        </label>
      ))}
    </fieldset>
  )
}
