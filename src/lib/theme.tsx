import { useEffect, useState } from 'react'
import { BookOpen, Moon, Sun } from 'lucide-react'

export const THEMES = [
  { id: 'light', label: 'Sáng', dark: false },
  { id: 'dark', label: 'Tối', dark: true },
  { id: 'sepia', label: 'Sepia', dark: false },
] as const
export type ThemeId = (typeof THEMES)[number]['id']

export function useTheme() {
  const [theme, setTheme] = useState<ThemeId>(() => {
    const saved = localStorage.getItem('theme') as ThemeId | null
    return THEMES.some((t) => t.id === saved)
      ? saved!
      : matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
  })
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])
  return { theme, setTheme, isDark: THEMES.find((t) => t.id === theme)!.dark }
}

const ICONS = { light: Sun, dark: Moon, sepia: BookOpen }

export function ThemeSelect({ theme, setTheme }: { theme: ThemeId; setTheme: (t: ThemeId) => void }) {
  return (
    <div className="seg" role="radiogroup" aria-label="Giao diện">
      {THEMES.map((t) => {
        const Icon = ICONS[t.id]
        return (
          <button
            key={t.id}
            role="radio"
            aria-checked={theme === t.id}
            className={theme === t.id ? 'on' : ''}
            title={t.label}
            aria-label={t.label}
            onClick={() => setTheme(t.id)}
          >
            <Icon size={15} />
          </button>
        )
      })}
    </div>
  )
}
